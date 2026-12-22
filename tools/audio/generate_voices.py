#!/usr/bin/env python3
"""
Neural Voice Studio 3.0 — Wrota Nawii
Generuje 6 zmasterowanych arkuszy głosowych MP3 (100% offline w dist/index.html)
oraz manifest TypeScript `src/assets/voice/voiceManifest.ts` przy użyciu darmowych
polskich głosów neuronowych edge-tts (pl-PL-MarekNeural & pl-PL-ZofiaNeural).
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import os
import subprocess
import sys
import wave
from pathlib import Path
from typing import Dict, List, Tuple

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
TMP_DIR = ROOT / "tools" / "audio" / "voice_tmp"
RAW_DIR = TMP_DIR / "raw"
WAV_DIR = TMP_DIR / "wav"
OUT_DIR = ROOT / "src" / "assets" / "voice"

SAMPLE_RATE = 24000
GAP_SECONDS = 0.12
TEST_LINE = "Ogień Znicza trzaska zdrowo, gęśle nastrojone — można ruszać na trakt!"

FEMALE_NPC_KEYS = {
    "jagna",
    "radomila",
    "boleslawa",
    "rusalka_npc",
    "gniewka",
    "zoja",
    "mila",
}
SPIRIT_NPC_KEYS = {"leszy_spirit", "rusalka_npc", "spirit"}


def load_hero_lines_json() -> dict:
    """Ładuje dokładne obiekty z src/data/heroLines.ts poprzez esbuild + node."""
    script = (
        "const esbuild = require('esbuild');"
        "const built = esbuild.buildSync({"
        "  entryPoints: ['src/data/heroLines.ts'],"
        "  bundle: true, format: 'cjs', platform: 'node', write: false"
        "});"
        "const mod = { exports: {} };"
        "new Function('exports', 'require', 'module', built.outputFiles[0].text)(mod.exports, require, mod);"
        "process.stdout.write(JSON.stringify({"
        "  HERO_LINES: mod.exports.HERO_LINES,"
        "  CLASS_LINES: mod.exports.CLASS_LINES,"
        "  DEITY_LINES: mod.exports.DEITY_LINES,"
        "  ZONE_ENTER_LINES: mod.exports.ZONE_ENTER_LINES,"
        "  WEATHER_LINES: mod.exports.WEATHER_LINES,"
        "  COMPANION_LINES: mod.exports.COMPANION_LINES,"
        "  NPC_VOICE_GREETINGS: mod.exports.NPC_VOICE_GREETINGS,"
        "  NPC_ROLE_GREETINGS: mod.exports.NPC_ROLE_GREETINGS,"
        "}));"
    )
    proc = subprocess.run(
        ["node", "-e", script],
        cwd=str(ROOT),
        check=True,
        capture_output=True,
        text=True,
    )
    return json.loads(proc.stdout)


def dedup(items: List[str]) -> List[str]:
    seen = set()
    out = []
    for s in items:
        if s and s not in seen:
            seen.add(s)
            out.append(s)
    return out


def collect_hero_pool(data: dict, max_per_event: int = 4, max_per_zone: int = 2) -> List[str]:
    pool: List[str] = [TEST_LINE]
    for ev, lines in data["HERO_LINES"].items():
        limit = 5 if ev in ("select", "move", "attack") else max_per_event
        pool.extend(lines[:limit])
    for arch_events in data["CLASS_LINES"].values():
        for lines in arch_events.values():
            pool.extend(lines[:1])
    for deity_events in data["DEITY_LINES"].values():
        for lines in deity_events.values():
            pool.extend(lines[:1])
    for lines in data["ZONE_ENTER_LINES"].values():
        pool.extend(lines[:max_per_zone])
    for lines in data["WEATHER_LINES"].values():
        pool.extend(lines[:2])
    return dedup(pool)


def build_jobs(data: dict) -> Dict[str, List[dict]]:
    """Buduje listę klipów dla każdego z 6 arkuszy głosowych."""
    hero_pool = collect_hero_pool(data)

    jobs: Dict[str, List[dict]] = {
        "hero_m": [
            {
                "text": t,
                "voice": "pl-PL-MarekNeural",
                "rate": "-2%",
                "pitch": "-2Hz",
                "fx": "hero_m",
            }
            for t in hero_pool
        ],
        "hero_f": [
            {
                "text": t,
                "voice": "pl-PL-ZofiaNeural",
                "rate": "-2%",
                "pitch": "-2Hz",
                "fx": "hero_f",
            }
            for t in hero_pool
        ],
        "boruta": [
            {
                "text": t,
                "voice": "pl-PL-MarekNeural",
                "rate": "-7%",
                "pitch": "-10Hz",
                "fx": "boruta",
            }
            for t in dedup([l for arr in data["COMPANION_LINES"]["boruta"].values() for l in arr])
        ],
        "dobroslawa": [
            {
                "text": t,
                "voice": "pl-PL-ZofiaNeural",
                "rate": "-7%",
                "pitch": "-4Hz",
                "fx": "dobroslawa",
            }
            for t in dedup([l for arr in data["COMPANION_LINES"]["dobroslawa"].values() for l in arr])
        ],
        "radosz": [
            {
                "text": t,
                "voice": "pl-PL-MarekNeural",
                "rate": "+5%",
                "pitch": "+5Hz",
                "fx": "radosz",
            }
            for t in dedup([l for arr in data["COMPANION_LINES"]["radosz"].values() for l in arr])
        ],
        "npcs": [],
    }

    npc_seen = set()
    # Specyficzne powitania NPC
    for npc_id, lines in data["NPC_VOICE_GREETINGS"].items():
        is_female = npc_id in FEMALE_NPC_KEYS
        is_spirit = npc_id in SPIRIT_NPC_KEYS
        voice = "pl-PL-ZofiaNeural" if is_female else "pl-PL-MarekNeural"
        if is_spirit:
            rate, pitch, fx = "-12%", "-14Hz" if not is_female else "-6Hz", "spirit"
        elif npc_id in ("wszebor", "milorad", "szymon_gawedziarz", "ziemowit"):
            rate, pitch, fx = "-9%", "-8Hz", "elder"
        elif npc_id in ("bogumil", "mscislaw", "gniewko"):
            rate, pitch, fx = "-4%", "-9Hz", "boruta"
        elif is_female:
            rate, pitch, fx = "-2%", "-1Hz", "hero_f"
        else:
            rate, pitch, fx = "+1%", "+2Hz", "hero_m"
        for t in lines:
            if t not in npc_seen:
                npc_seen.add(t)
                jobs["npcs"].append({"text": t, "voice": voice, "rate": rate, "pitch": pitch, "fx": fx})

    # Powitania dla ról NPC
    for role, lines in data["NPC_ROLE_GREETINGS"].items():
        is_spirit = role == "spirit"
        voice = "pl-PL-ZofiaNeural" if role in ("villager", "spirit") else "pl-PL-MarekNeural"
        rate = "-10%" if is_spirit else "-2%"
        pitch = "-5Hz" if is_spirit else ("-4Hz" if role in ("guard", "smelter") else "+0Hz")
        fx = "spirit" if is_spirit else ("hero_f" if voice == "pl-PL-ZofiaNeural" else "hero_m")
        for t in lines:
            if t not in npc_seen:
                npc_seen.add(t)
                jobs["npcs"].append({"text": t, "voice": voice, "rate": rate, "pitch": pitch, "fx": fx})

    return jobs


def fx_filter(fx: str) -> str:
    base = "silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_duration=0.18:stop_threshold=-48dB,highpass=f=85,lowpass=f=9500"
    if fx == "boruta":
        eq = "equalizer=f=160:width_type=o:width=1.5:g=3.5,equalizer=f=3200:width_type=o:width=1.5:g=1.5"
    elif fx == "dobroslawa":
        eq = "equalizer=f=300:width_type=o:width=1.2:g=1.5,aecho=0.8:0.75:38:0.14"
    elif fx == "radosz":
        eq = "equalizer=f=2400:width_type=o:width=1.4:g=2.5,equalizer=f=180:width_type=o:width=1.2:g=-1.5"
    elif fx == "elder":
        eq = "equalizer=f=190:width_type=o:width=1.5:g=2.8,equalizer=f=2800:width_type=o:width=1.5:g=-1.0"
    elif fx == "spirit":
        eq = "equalizer=f=200:width_type=o:width=1.5:g=2.0,aecho=0.8:0.82:55|95:0.28|0.18"
    elif fx == "hero_f":
        eq = "equalizer=f=350:width_type=o:width=1.3:g=1.5,equalizer=f=3200:width_type=o:width=1.5:g=1.5"
    else:
        eq = "equalizer=f=220:width_type=o:width=1.5:g=2.0,equalizer=f=3000:width_type=o:width=1.5:g=1.2"
    return f"{base},{eq},acompressor=threshold=-20dB:ratio=3:attack=8:release=120,dynaudnorm=f=150:g=11:p=0.92,apad=pad_dur=0.03"


def clip_cache_key(job: dict) -> str:
    raw = f"{job['voice']}|{job['rate']}|{job['pitch']}|{job['text']}"
    return hashlib.sha1(raw.encode("utf-8")).hexdigest()[:16]


async def synth_one(sem: asyncio.Semaphore, job: dict, mp3_path: Path) -> None:
    if mp3_path.exists() and mp3_path.stat().st_size > 800:
        return
    async with sem:
        for attempt in range(4):
            try:
                comm = edge_tts.Communicate(
                    text=job["text"],
                    voice=job["voice"],
                    rate=job["rate"],
                    pitch=job["pitch"],
                )
                await comm.save(str(mp3_path))
                if mp3_path.exists() and mp3_path.stat().st_size > 500:
                    return
            except Exception as exc:
                if attempt == 3:
                    raise RuntimeError(f"Failed TTS for '{job['text'][:40]}': {exc}") from exc
                await asyncio.sleep(1.0 + attempt * 1.2)


def master_to_wav(mp3_path: Path, wav_path: Path, fx: str) -> None:
    if wav_path.exists() and wav_path.stat().st_size > 1000:
        return
    cmd = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(mp3_path),
        "-af",
        fx_filter(fx),
        "-ar",
        str(SAMPLE_RATE),
        "-ac",
        "1",
        "-sample_fmt",
        "s16",
        str(wav_path),
    ]
    subprocess.run(cmd, check=True)


def stitch_sheet(sheet_id: str, job_wavs: List[Tuple[str, Path]], bitrate: str = "24k", ar: int = SAMPLE_RATE) -> Tuple[Path, Dict[str, dict]]:
    gap_frames = int(SAMPLE_RATE * GAP_SECONDS)
    silence = b"\x00\x00" * gap_frames
    stitched_wav = TMP_DIR / f"sheet_{sheet_id}.wav"
    meta: Dict[str, dict] = {}
    offset_frames = 0

    with wave.open(str(stitched_wav), "wb") as out_w:
        out_w.setnchannels(1)
        out_w.setsampwidth(2)
        out_w.setframerate(SAMPLE_RATE)
        for text, wav_path in job_wavs:
            with wave.open(str(wav_path), "rb") as in_w:
                frames = in_w.readframes(in_w.getnframes())
                nframes = in_w.getnframes()
            start_s = round(offset_frames / SAMPLE_RATE, 3)
            dur_s = round(nframes / SAMPLE_RATE, 3)
            meta[f"{sheet_id}|{text}"] = {
                "sheet": sheet_id,
                "start": start_s,
                "duration": dur_s,
            }
            out_w.writeframes(frames)
            out_w.writeframes(silence)
            offset_frames += nframes + gap_frames

    out_mp3 = OUT_DIR / f"voice_{sheet_id}.mp3"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(stitched_wav),
            "-codec:a",
            "libmp3lame",
            "-b:a",
            bitrate,
            "-ar",
            str(ar),
            "-ac",
            "1",
            "-write_xing",
            "0",
            str(out_mp3),
        ],
        check=True,
    )
    return out_mp3, meta


def write_manifest(clips: Dict[str, dict]) -> None:
    manifest_path = OUT_DIR / "voiceManifest.ts"
    lines = [
        "// Plik generowany automatycznie przez tools/audio/generate_voices.py",
        "// Neural Voice Studio 3.0 — 6 arkuszy MP3 wbudowanych 100% offline",
        "",
        "import voiceHeroM from './voice_hero_m.mp3';",
        "import voiceHeroF from './voice_hero_f.mp3';",
        "import voiceBoruta from './voice_boruta.mp3';",
        "import voiceDobroslawa from './voice_dobroslawa.mp3';",
        "import voiceRadosz from './voice_radosz.mp3';",
        "import voiceNpcs from './voice_npcs.mp3';",
        "",
        "export type VoiceSheetId = 'hero_m' | 'hero_f' | 'boruta' | 'dobroslawa' | 'radosz' | 'npcs';",
        "",
        "export interface VoiceClipMeta {",
        "  sheet: VoiceSheetId;",
        "  start: number;",
        "  duration: number;",
        "}",
        "",
        "export const VOICE_SHEETS: Record<VoiceSheetId, string> = {",
        "  hero_m: voiceHeroM,",
        "  hero_f: voiceHeroF,",
        "  boruta: voiceBoruta,",
        "  dobroslawa: voiceDobroslawa,",
        "  radosz: voiceRadosz,",
        "  npcs: voiceNpcs,",
        "};",
        "",
        "export const VOICE_CLIPS: Record<string, VoiceClipMeta> = {",
    ]
    for key, val in clips.items():
        esc = key.replace("\\", "\\\\").replace("'", "\\'")
        lines.append(f"  '{esc}': {{ sheet: '{val['sheet']}', start: {val['start']}, duration: {val['duration']} }},")
    lines.append("};")
    lines.append("")
    manifest_path.write_text("\n".join(lines), encoding="utf-8")


async def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    WAV_DIR.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    data = load_hero_lines_json()
    jobs = build_jobs(data)
    total_clips = sum(len(v) for v in jobs.values())
    print(f"Synthesizing {total_clips} clips across {len(jobs)} voice sheets...")
    for sid, items in jobs.items():
        print(f"  - {sid}: {len(items)} clips")

    sem = asyncio.Semaphore(8)
    tasks = []
    job_paths: Dict[str, List[Tuple[str, Path, str]]] = {}
    for sid, items in jobs.items():
        job_paths[sid] = []
        for job in items:
            key = clip_cache_key(job)
            mp3_p = RAW_DIR / f"{key}.mp3"
            wav_p = WAV_DIR / f"{sid}_{key}.wav"
            tasks.append(synth_one(sem, job, mp3_p))
            job_paths[sid].append((job["text"], mp3_p, str(wav_p) + "||" + job["fx"]))

    await asyncio.gather(*tasks)
    print("TTS synthesis complete. Mastering clips with ffmpeg...")

    all_clips: Dict[str, dict] = {}
    sheet_wavs: Dict[str, List[Tuple[str, Path]]] = {}
    for sid, entries in job_paths.items():
        sheet_wavs[sid] = []
        for text, mp3_p, packed in entries:
            wav_str, fx = packed.split("||", 1)
            wav_p = Path(wav_str)
            master_to_wav(mp3_p, wav_p, fx)
            sheet_wavs[sid].append((text, wav_p))

    def build_all(bitrate: str, ar: int) -> Tuple[int, Dict[str, dict]]:
        clips: Dict[str, dict] = {}
        total_b = 0
        for sid, pairs in sheet_wavs.items():
            out_mp3, meta = stitch_sheet(sid, pairs, bitrate=bitrate, ar=ar)
            sz = out_mp3.stat().st_size
            total_b += sz
            print(f"  [MP3 {bitrate}/{ar}] {out_mp3.name}: {sz / 1024:.1f} KB ({len(meta)} clips)")
            clips.update(meta)
        return total_b, clips

    total_bytes, all_clips = build_all("24k", 24000)
    if total_bytes > 2_800_000:
        print(f"Total {total_bytes/1024/1024:.2f} MB > 2.8 MB, re-encoding at 20k/22050...")
        total_bytes, all_clips = build_all("20k", 22050)

    write_manifest(all_clips)
    print(f"DONE! Total voice sheets: {total_bytes / 1024 / 1024:.2f} MB, total clips: {len(all_clips)}")


if __name__ == "__main__":
    asyncio.run(main())
