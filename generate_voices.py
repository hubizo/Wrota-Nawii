#!/usr/bin/env python3
"""
Automatyczny system generowania naturalnych głosów (TTS) dla NPC-ów i narratora
na macOS Apple Silicon (arm64).

Silniki:
- EN (lokalnie, Apple Silicon MLX): `mlx-audio` + `mlx-community/Kokoro-82M-bf16`
- PL (naturalny neuronowy TTS): `edge-tts` (pl-PL-MarekNeural / pl-PL-ZofiaNeural)
- Opcjonalny fallback offline: `piper-tts` (jeśli skonfigurowano model `.onnx` w voices_config.json)

Funkcje:
- Konfiguracja głosów, tempa, wysokości tonu (pitch) i EQ w `voices_config.json`
- Wczytywanie dialogów z `dialogues.json` (`id`, `character`, `language`, `text`)
- Cache MD5 w `Assets/Audio/Voices/.tts_cache.json` (pomija niezmienione kwestie)
- Normalizacja głośności EBU R128, korekcja wysokości tonu, EQ, fade-in/out oraz
  przycinanie ciszy na początku i końcu przy pomocy `ffmpeg`
- Zapis do `Assets/Audio/Voices/<Nazwa_Postaci>/<id>.wav` (lub `.ogg`)
"""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

# Ustaw bibliotekę espeak-ng dla phonemizera/misaki (Kokoro) przed importami MLX
ESPEAK_LIB = Path("/opt/homebrew/lib/libespeak-ng.dylib")
if ESPEAK_LIB.exists() and not os.environ.get("PHONEMIZER_ESPEAK_LIBRARY"):
    os.environ["PHONEMIZER_ESPEAK_LIBRARY"] = str(ESPEAK_LIB)
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")

ROOT = Path(__file__).resolve().parent


def sanitize_name(name: str) -> str:
    cleaned = re.sub(r"[^\w\-]+", "_", name.strip(), flags=re.UNICODE).strip("_")
    return cleaned or "Unknown"


def compute_md5(payload: dict) -> str:
    blob = json.dumps(payload, sort_keys=True, ensure_ascii=False).encode("utf-8")
    return hashlib.md5(blob).hexdigest()


def load_cache(cache_path: Path) -> Dict[str, str]:
    if not cache_path.exists():
        return {}
    try:
        data = json.loads(cache_path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def save_cache(cache_path: Path, cache: Dict[str, str]) -> None:
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(json.dumps(cache, indent=2, ensure_ascii=False, sort_keys=True), encoding="utf-8")


class KokoroRunner:
    """Leniwie ładowany lokalny silnik Kokoro-82M (mlx-audio na Apple Silicon)."""

    def __init__(self, model_id: str):
        self.model_id = model_id
        self._model: Any = None
        self._sr: int = 24000

    def _ensure_loaded(self) -> Any:
        if self._model is not None:
            return self._model
        # Zgodność torch 2.16+ ze spacy-curated-transformers (usunięty dekorator torch.jit.script)
        try:
            import torch

            if not hasattr(torch.jit, "script"):
                torch.jit.script = lambda fn=None, *a, **kw: fn if fn is not None else (lambda f: f)
        except Exception:
            pass
        print(f"  [MLX] Ładuję lokalny model {self.model_id}...")
        from mlx_audio.tts.utils import load_model

        self._model = load_model(self.model_id)
        self._sr = int(getattr(self._model, "sample_rate", 24000) or 24000)
        return self._model

    def synthesize(self, text: str, preset: dict, out_wav: Path) -> None:
        import numpy as np
        import soundfile as sf

        model = self._ensure_loaded()
        voice = str(preset.get("voice", "af_heart"))
        lang_code = str(preset.get("lang_code", "a"))
        speed = float(preset.get("speed", 1.0))

        chunks: List[np.ndarray] = []
        sr = self._sr
        for result in model.generate(text=text, voice=voice, speed=speed, lang_code=lang_code):
            audio = getattr(result, "audio", result)
            if hasattr(result, "sample_rate") and result.sample_rate:
                sr = int(result.sample_rate)
            arr = np.asarray(audio, dtype=np.float32).squeeze()
            if arr.ndim > 1:
                arr = arr.mean(axis=-1)
            if arr.size > 0:
                chunks.append(arr)

        if not chunks:
            raise RuntimeError(f"Kokoro nie zwrócił próbek audio dla tekstu: {text[:40]!r}")

        wav = np.concatenate(chunks)
        sf.write(str(out_wav), wav, sr, subtype="PCM_16")


async def _edge_save(text: str, voice: str, rate: str, pitch: str, out_mp3: Path) -> None:
    import edge_tts

    comm = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
    await comm.save(str(out_mp3))


def synthesize_edge(text: str, preset: dict, out_mp3: Path) -> None:
    voice = str(preset.get("voice", "pl-PL-MarekNeural"))
    rate = str(preset.get("rate", "+0%"))
    pitch = str(preset.get("pitch", "+0Hz"))
    asyncio.run(_edge_save(text, voice, rate, pitch, out_mp3))


def synthesize_piper(text: str, piper_cfg: dict, out_wav: Path) -> None:
    model_path = piper_cfg.get("model")
    if not model_path or not Path(model_path).exists():
        raise RuntimeError(f"Brak pliku modelu Piper ONNX: {model_path}")
    piper_bin = shutil.which("piper") or str(Path(sys.executable).parent / "piper")
    cmd = [piper_bin, "--model", str(model_path), "--output_file", str(out_wav)]
    if piper_cfg.get("speaker") is not None:
        cmd.extend(["--speaker", str(piper_cfg["speaker"])])
    if piper_cfg.get("length_scale") is not None:
        cmd.extend(["--length_scale", str(piper_cfg["length_scale"])])
    subprocess.run(cmd, input=text, text=True, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def _atempo_chain(factor: float) -> List[str]:
    """Buduje łańcuch filtrów atempo (każdy etap w bezpiecznym zakresie 0.5..2.0)."""
    filters: List[str] = []
    f = float(factor)
    while f < 0.5:
        filters.append("atempo=0.5")
        f /= 0.5
    while f > 2.0:
        filters.append("atempo=2.0")
        f /= 2.0
    if abs(f - 1.0) > 1e-3:
        filters.append(f"atempo={f:.5f}")
    return filters


def probe_sample_rate(src: Path) -> int:
    try:
        res = subprocess.run(
            [
                "ffprobe", "-v", "error",
                "-select_streams", "a:0",
                "-show_entries", "stream=sample_rate",
                "-of", "default=noprint_wrappers=1:nokey=1",
                str(src),
            ],
            check=True,
            capture_output=True,
            text=True,
        )
        return int(res.stdout.strip())
    except Exception:
        return 24000


def process_with_ffmpeg(
    src_path: Path,
    dst_path: Path,
    preset: dict,
    audio_cfg: dict,
    out_format: str,
) -> None:
    target_sr = int(audio_cfg.get("sample_rate", 44100))
    channels = int(audio_cfg.get("channels", 1))
    target_lufs = float(audio_cfg.get("target_lufs", -16))
    true_peak = float(audio_cfg.get("true_peak_db", -1.5))
    lra = float(audio_cfg.get("lra", 11))
    sil_db = float(audio_cfg.get("silence_threshold_db", -45))
    sil_pad = float(audio_cfg.get("silence_pad_s", 0.04))
    fade_s = float(audio_cfg.get("fade_ms", 15)) / 1000.0
    pitch_st = float(preset.get("pitch_semitones", 0.0))
    eq_str = str(preset.get("ffmpeg_eq", "")).strip()

    filters: List[str] = []

    # 1. Delikatna korekcja wysokości tonu (zachowująca tempo)
    if abs(pitch_st) > 1e-3:
        in_sr = probe_sample_rate(src_path)
        ratio = 2.0 ** (pitch_st / 12.0)
        filters.append(f"asetrate={int(round(in_sr * ratio))}")
        filters.append(f"aresample={target_sr}")
        filters.extend(_atempo_chain(1.0 / ratio))
    else:
        filters.append(f"aresample={target_sr}")

    # 2. Charakter barwy głosu (EQ / echo)
    if eq_str:
        filters.append(eq_str)

    # 3. Przycięcie ciszy z początku i końca
    sil = f"silenceremove=start_periods=1:start_silence={sil_pad:.3f}:start_threshold={sil_db:.1f}dB"
    filters.extend([sil, "areverse", sil, "areverse"])

    # 4. Delikatny fade-in i normalizacja EBU R128
    if fade_s > 0:
        filters.append(f"afade=t=in:st=0:d={fade_s:.3f}")
    filters.append(f"loudnorm=I={target_lufs:.1f}:TP={true_peak:.1f}:LRA={lra:.1f}")

    af_chain = ",".join(filters)
    dst_path.parent.mkdir(parents=True, exist_ok=True)

    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src_path), "-af", af_chain, "-ac", str(channels), "-ar", str(target_sr)]
    if out_format == "ogg":
        cmd.extend(["-c:a", "libvorbis", "-q:a", "5"])
    else:
        cmd.extend(["-c:a", "pcm_s16le"])
    cmd.append(str(dst_path))

    subprocess.run(cmd, check=True)


def resolve_preset(config: dict, character: str, language: str) -> dict:
    voices = config.get("voices", {})
    char_map = voices.get(character) or voices.get("default") or {}
    lang_key = language.lower().strip()
    if lang_key in char_map:
        return dict(char_map[lang_key])
    # Fallback na angielski / polski jeśli brak danego języka
    for fallback_lang in ("en", "pl"):
        if fallback_lang in char_map:
            return dict(char_map[fallback_lang])
    default_map = voices.get("default", {})
    return dict(default_map.get(lang_key) or default_map.get("en") or {"engine": "edge", "voice": "pl-PL-MarekNeural"})


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Generator naturalnych głosów NPC i narratora (macOS Apple Silicon)")
    p.add_argument("--config", default=str(ROOT / "voices_config.json"), help="Ścieżka do voices_config.json")
    p.add_argument("--dialogues", default=str(ROOT / "dialogues.json"), help="Ścieżka do dialogues.json")
    p.add_argument("--output", default=None, help="Katalog wyjściowy (nadpisuje voices_config.json)")
    p.add_argument("--format", choices=["wav", "ogg"], default=None, help="Format wyjściowy: wav lub ogg")
    p.add_argument("--force", action="store_true", help="Wymuś ponowne wygenerowanie mimo cache MD5")
    p.add_argument("--only", nargs="*", default=None, help="Wygeneruj tylko wskazane ID dialogów")
    return p.parse_args()


def main() -> None:
    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        print("BŁĄD: brakuje ffmpeg/ffprobe. Zainstaluj przez: brew install ffmpeg", file=sys.stderr)
        sys.exit(1)

    args = parse_args()
    config_path = Path(args.config)
    dialogues_path = Path(args.dialogues)
    if not config_path.exists():
        print(f"BŁĄD: nie znaleziono pliku konfiguracji: {config_path}", file=sys.stderr)
        sys.exit(1)
    if not dialogues_path.exists():
        print(f"BŁĄD: nie znaleziono pliku dialogów: {dialogues_path}", file=sys.stderr)
        sys.exit(1)

    config = json.loads(config_path.read_text(encoding="utf-8"))
    dialogues = json.loads(dialogues_path.read_text(encoding="utf-8"))
    audio_cfg = dict(config.get("audio", {}))
    out_format = (args.format or audio_cfg.get("format", "wav")).lower()
    output_dir = Path(args.output) if args.output else (ROOT / audio_cfg.get("output_dir", "Assets/Audio/Voices"))
    output_dir.mkdir(parents=True, exist_ok=True)
    cache_path = output_dir / ".tts_cache.json"
    cache = load_cache(cache_path)

    only_ids = set(args.only) if args.only else None
    kokoro = KokoroRunner(str(config.get("kokoro_model", "mlx-community/Kokoro-82M-bf16")))

    generated: List[Path] = []
    skipped = 0
    errors: List[Tuple[str, str]] = []
    touched_chars = set()

    total = len(dialogues)
    print(f"Start generowania TTS: {total} kwestii -> {output_dir} (format: .{out_format})")
    print(f"espeak-ng: {os.environ.get('PHONEMIZER_ESPEAK_LIBRARY', 'system default')}\n")

    with tempfile.TemporaryDirectory(prefix="tts_build_") as tmp:
        tmp_dir = Path(tmp)
        for idx, entry in enumerate(dialogues, start=1):
            dlg_id = str(entry["id"])
            if only_ids and dlg_id not in only_ids:
                continue
            character = str(entry["character"])
            language = str(entry["language"]).lower().strip()
            text = str(entry["text"]).strip()
            char_dir_name = sanitize_name(character)
            dst_path = output_dir / char_dir_name / f"{sanitize_name(dlg_id)}.{out_format}"
            preset = resolve_preset(config, character, language)
            engine = str(preset.get("engine", "kokoro" if language == "en" else "edge")).lower()

            cache_key = f"{char_dir_name}/{sanitize_name(dlg_id)}.{out_format}"
            digest = compute_md5({
                "id": dlg_id,
                "character": character,
                "language": language,
                "text": text,
                "preset": preset,
                "format": out_format,
                "sample_rate": int(audio_cfg.get("sample_rate", 44100)),
                "channels": int(audio_cfg.get("channels", 1)),
                "target_lufs": float(audio_cfg.get("target_lufs", -16)),
                "silence_threshold_db": float(audio_cfg.get("silence_threshold_db", -45)),
            })

            if not args.force and dst_path.exists() and dst_path.stat().st_size > 1024 and cache.get(cache_key) == digest:
                print(f"[{idx:2d}/{total}] POMINIĘTO (cache MD5): {cache_key}")
                skipped += 1
                touched_chars.add(char_dir_name)
                continue

            print(f"[{idx:2d}/{total}] ({engine}:{language}) {cache_key} — \"{text[:55]}{'...' if len(text) > 55 else ''}\"")
            try:
                raw_path = tmp_dir / f"{sanitize_name(dlg_id)}.{'wav' if engine in ('kokoro', 'piper') else 'mp3'}"
                if engine == "kokoro":
                    kokoro.synthesize(text, preset, raw_path)
                elif engine == "edge":
                    try:
                        synthesize_edge(text, preset, raw_path)
                    except Exception as edge_err:
                        piper_fb = preset.get("piper_fallback")
                        if piper_fb and Path(str(piper_fb.get("model", ""))).exists():
                            print(f"  [fallback] edge-tts niedostępny ({edge_err}), używam Piper...")
                            raw_path = tmp_dir / f"{sanitize_name(dlg_id)}.wav"
                            synthesize_piper(text, piper_fb, raw_path)
                        else:
                            raise
                elif engine == "piper":
                    synthesize_piper(text, preset, raw_path)
                else:
                    raise ValueError(f"Nieznany silnik TTS: {engine}")

                process_with_ffmpeg(raw_path, dst_path, preset, audio_cfg, out_format)
                cache[cache_key] = digest
                save_cache(cache_path, cache)
                generated.append(dst_path)
                touched_chars.add(char_dir_name)
            except Exception as exc:
                print(f"  BŁĄD dla {dlg_id}: {exc}", file=sys.stderr)
                errors.append((dlg_id, str(exc)))

    save_cache(cache_path, cache)

    print("\n" + "=" * 60)
    print("PODSUMOWANIE GENEROWANIA GŁOSÓW (TTS)")
    print("=" * 60)
    print(f"  Wygenerowano nowych : {len(generated)}")
    print(f"  Pominięto (cache)   : {skipped}")
    print(f"  Błędów              : {len(errors)}")
    print(f"  Folder docelowy     : {output_dir}")
    print(f"  Postacie            : {', '.join(sorted(touched_chars)) if touched_chars else 'brak'}")
    print(f"  Plik cache MD5      : {cache_path}")
    print("\nKomenda na przyszłość:")
    print(f"  .venv_tts/bin/python generate_voices.py")
    print("  (wymuszenie odświeżenia: .venv_tts/bin/python generate_voices.py --force)")

    if errors:
        sys.exit(1)


if __name__ == "__main__":
    main()
