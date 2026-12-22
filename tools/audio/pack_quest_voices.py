#!/usr/bin/env python3
"""
Pakuje 18 wygenerowanych klipów WAV z Assets/Audio/Voices/ (zgodnie z dialogues.json)
do jednego kompaktowego, offline'owego arkusza MP3 dla gry:
  - src/assets/voice/voice_quest_dlgs.mp3
  - src/assets/voice/questVoiceManifest.ts
"""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
import wave
from pathlib import Path
from typing import Dict, List

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
DIALOGUES_FILES = [ROOT / "dialogues.json", ROOT / "main_story_dialogues.json"]
VOICES_DIR = ROOT / "Assets" / "Audio" / "Voices"
OUT_DIR = ROOT / "src" / "assets" / "voice"
OUT_MP3 = OUT_DIR / "voice_quest_dlgs.mp3"
OUT_TS = OUT_DIR / "questVoiceManifest.ts"

TARGET_SR = 32000
GAP_S = 0.12


def read_wav_mono(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as w:
        sr = w.getframerate()
        ch = w.getnchannels()
        raw = w.readframes(w.getnframes())
    data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        data = data.reshape(-1, ch).mean(axis=1)
    if sr != TARGET_SR:
        # Prosta interpolacja liniowa wystarczy — ffmpeg dalej resampluje
        n_out = int(round(len(data) * TARGET_SR / sr))
        xs = np.linspace(0.0, len(data) - 1, n_out, dtype=np.float32)
        data = np.interp(xs, np.arange(len(data), dtype=np.float32), data).astype(np.float32)
    return data


def main() -> None:
    if not shutil.which("ffmpeg"):
        print("BŁĄD: brak ffmpeg", file=sys.stderr)
        sys.exit(1)
    entries: List[dict] = []
    for dpath in DIALOGUES_FILES:
        if not dpath.exists():
            print(f"BŁĄD: brak {dpath}", file=sys.stderr)
            sys.exit(1)
        entries.extend(json.loads(dpath.read_text(encoding="utf-8")))
    gap = np.zeros(int(TARGET_SR * GAP_S), dtype=np.float32)
    chunks: List[np.ndarray] = []
    manifest: Dict[str, dict] = {}
    cursor = 0

    for entry in entries:
        cid = str(entry["id"])
        char = str(entry["character"])
        wav_path = VOICES_DIR / char / f"{cid}.wav"
        if not wav_path.exists():
            raise FileNotFoundError(f"Brak pliku WAV dla {cid}: {wav_path}")
        samples = read_wav_mono(wav_path)
        start_s = cursor / TARGET_SR
        dur_s = len(samples) / TARGET_SR
        manifest[cid] = {"start": round(start_s, 3), "duration": round(dur_s, 3)}
        chunks.append(samples)
        chunks.append(gap)
        cursor += len(samples) + len(gap)

    full = np.concatenate(chunks)
    pcm = (np.clip(full, -0.999, 0.999) * 32767.0).astype(np.int16)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        tmp_wav = Path(tmp) / "quest_dlgs.wav"
        with wave.open(str(tmp_wav), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(TARGET_SR)
            w.writeframes(pcm.tobytes())
        subprocess.run(
            [
                "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                "-i", str(tmp_wav),
                "-ar", str(TARGET_SR), "-ac", "1", "-b:a", "36k",
                "-map_metadata", "-1",
                str(OUT_MP3),
            ],
            check=True,
        )

    lines = [
        "// Plik generowany automatycznie przez tools/audio/pack_quest_voices.py",
        "import questVoiceSheetUrl from './voice_quest_dlgs.mp3';",
        "",
        "export interface QuestVoiceClipMeta {",
        "  start: number;",
        "  duration: number;",
        "}",
        "",
        "export const QUEST_VOICE_SHEET_URL: string = questVoiceSheetUrl;",
        "",
        "export const QUEST_VOICE_CLIPS: Record<string, QuestVoiceClipMeta> = {",
    ]
    for cid, meta in manifest.items():
        lines.append(f"  '{cid}': {{ start: {meta['start']}, duration: {meta['duration']} }},")
    lines.append("};")
    OUT_TS.write_text("\n".join(lines) + "\n", encoding="utf-8")

    kb = OUT_MP3.stat().st_size / 1024.0
    print(f"Spakowano {len(manifest)} klipów -> {OUT_MP3.name} ({kb:.1f} KB) + {OUT_TS.name}")


if __name__ == "__main__":
    main()
