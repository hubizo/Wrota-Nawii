#!/usr/bin/env python3
"""
Generator i mastering 12 unikalnych utworów muzycznych dla gry
„WROTA NAWII: Pieśń Popiołu i Bursztynu” (I wiek n.e., kultura przeworska).

Wykorzystuje:
- własny czysto-pythonowy eksporter SMF Type 1 MIDI
- FluidSynth + darmowy SoundFont GeneralUser-GS.sf2
- numpy/scipy: konwolucyjny pogłos stereo, ciepłe EQ, normalizacja RMS,
  miękki limiter tanh, bezszwowa pętla (equal-power crossfade)
- ffmpeg: kodowanie do kompaktowych plików MP3 (32 kHz stereo, 64 kbps)
"""

from __future__ import annotations

import math
import os
import random
import shutil
import struct
import subprocess
import sys
import wave
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parents[2]
SF2_PATH = ROOT / "tools" / "audio" / "soundfonts" / "GeneralUser-GS.sf2"
DLS_FALLBACK = Path("/System/Library/Components/CoreAudio.component/Contents/Resources/gs_instruments.dls")
BUILD_DIR = ROOT / "tools" / "audio" / "build"
OUT_DIR = ROOT / "src" / "assets" / "audio"

SR = 44100
PPQ = 480


# =====================================================================
# Czysty Python: eksporter SMF Type 1 MIDI
# =====================================================================

def vlq(value: int) -> bytes:
    value = max(0, int(value))
    out = [value & 0x7F]
    value >>= 7
    while value:
        out.append((value & 0x7F) | 0x80)
        value >>= 7
    out.reverse()
    return bytes(out)


class MidiBuilder:
    def __init__(self, bpm: float, ppq: int = PPQ, num: int = 4, den: int = 4):
        self.bpm = bpm
        self.ppq = ppq
        self.num = num
        self.den = den
        # channel -> list of (abs_tick, sort_order, bytes)
        self.tracks: Dict[int, List[Tuple[int, int, bytes]]] = {}
        self.meta: List[Tuple[int, int, bytes]] = []
        tempo = int(round(60_000_000 / bpm))
        self.meta.append((0, 0, b"\xFF\x51\x03" + tempo.to_bytes(3, "big")))
        den_pow = int(round(math.log2(den)))
        self.meta.append((0, 1, bytes([0xFF, 0x58, 0x04, num, den_pow, 24, 8])))

    def _tr(self, ch: int) -> List[Tuple[int, int, bytes]]:
        if ch not in self.tracks:
            self.tracks[ch] = []
        return self.tracks[ch]

    def set_program(self, ch: int, program: int, volume: int = 100, pan: int = 64, reverb: int = 55, chorus: int = 12) -> None:
        tr = self._tr(ch)
        if ch != 9:
            tr.append((0, 2, bytes([0xC0 | ch, program & 0x7F])))
        tr.append((0, 3, bytes([0xB0 | ch, 7, max(0, min(127, volume))])))
        tr.append((0, 4, bytes([0xB0 | ch, 10, max(0, min(127, pan))])))
        tr.append((0, 5, bytes([0xB0 | ch, 91, max(0, min(127, reverb))])))
        tr.append((0, 6, bytes([0xB0 | ch, 93, max(0, min(127, chorus))])))
        tr.append((0, 7, bytes([0xB0 | ch, 11, 112])))

    def expr(self, ch: int, beat: float, val: int) -> None:
        tick = max(0, int(round(beat * self.ppq)))
        self._tr(ch).append((tick, 8, bytes([0xB0 | ch, 11, max(1, min(127, val))])))

    def note(self, ch: int, pitch: int, start_beat: float, dur_beat: float, vel: int = 80, rng: Optional[random.Random] = None, humanize: float = 0.014) -> None:
        if pitch < 12 or pitch > 116 or dur_beat <= 0.01:
            return
        jitter = 0.0
        v_jit = 0
        if rng is not None and humanize > 0:
            jitter = rng.uniform(-humanize, humanize)
            v_jit = rng.randint(-6, 6)
        s_tick = max(0, int(round((start_beat + jitter) * self.ppq)))
        e_tick = max(s_tick + 12, int(round((start_beat + jitter + dur_beat) * self.ppq)))
        v = max(1, min(127, int(vel + v_jit)))
        tr = self._tr(ch)
        tr.append((s_tick, 20, bytes([0x90 | ch, pitch & 0x7F, v])))
        tr.append((e_tick, 10, bytes([0x80 | ch, pitch & 0x7F, 0])))

    def swell_chord(self, ch: int, pitches: List[int], start_beat: float, dur_beat: float, vel: int, rng: random.Random) -> None:
        steps = 8
        for i in range(steps + 1):
            frac = i / steps
            val = int(58 + 56 * math.sin(frac * math.pi))
            self.expr(ch, start_beat + dur_beat * frac, val)
        for p in pitches:
            self.note(ch, p, start_beat, dur_beat, vel, rng, humanize=0.008)

    def write(self, path: Path) -> None:
        def encode_track(events: List[Tuple[int, int, bytes]]) -> bytes:
            ev_sorted = sorted(events, key=lambda x: (x[0], x[1]))
            buf = bytearray()
            prev = 0
            for tick, _ord, payload in ev_sorted:
                buf.extend(vlq(tick - prev))
                buf.extend(payload)
                prev = tick
            buf.extend(b"\x00\xFF\x2F\x00")
            return b"MTrk" + struct.pack(">I", len(buf)) + bytes(buf)

        all_tracks = [self.meta] + [self.tracks[ch] for ch in sorted(self.tracks.keys())]
        header = b"MThd" + struct.pack(">IHHH", 6, 1, len(all_tracks), self.ppq)
        data = header + b"".join(encode_track(t) for t in all_tracks)
        path.write_bytes(data)


# =====================================================================
# Pomocniki harmoniczne
# =====================================================================

def scale_note(root: int, intervals: List[int], degree: int) -> int:
    n = len(intervals)
    oct_shift = degree // n
    idx = degree % n
    return root + 12 * oct_shift + intervals[idx]


def chord_from_degree(root: int, intervals: List[int], deg: int, voices: List[int] = [0, 2, 4]) -> List[int]:
    return [scale_note(root, intervals, deg + v) for v in voices]


# =====================================================================
# 12 kompozycji słowiańskich (relaksujące, niepokojące, bojowe)
# =====================================================================

def build_title(rng: random.Random) -> Tuple[MidiBuilder, float, str]:
    """Pieśń Popiołu i Bursztynu — nostalgiczna, wyciszająca, D dorycka."""
    bpm = 72
    m = MidiBuilder(bpm)
    D_DOR = [0, 2, 3, 5, 7, 9, 10]
    m.set_program(0, 46, volume=92, pan=46, reverb=88)   # Harfa
    m.set_program(1, 24, volume=78, pan=84, reverb=70)   # Gitara nylonowa
    m.set_program(2, 73, volume=86, pan=58, reverb=92)   # Flet
    m.set_program(3, 75, volume=72, pan=74, reverb=95)   # Fletnia Pana
    m.set_program(4, 48, volume=68, pan=64, reverb=98)   # Smyczki
    m.set_program(5, 42, volume=80, pan=42, reverb=86)   # Wiolonczela
    m.set_program(6, 52, volume=48, pan=64, reverb=110)  # Chór Aahs

    # 12 taktów 4/4 = 48 beatów = 40.0s pętli (+ 1 takt ogona)
    prog = [0, 5, 3, 4, 0, 2, 3, 0, 5, 3, 1, 4]
    mel_a = [
        (0, 4, 1.5, 82), (1.5, 5, 0.5, 74), (2.0, 4, 1.5, 78), (3.5, 2, 0.5, 68),
        (0, 3, 2.0, 76), (2.0, 2, 1.0, 72), (3.0, 1, 1.0, 68),
        (0, 2, 1.5, 80), (1.5, 3, 0.5, 72), (2.0, 4, 2.0, 84),
        (0, 5, 1.5, 82), (1.5, 4, 0.5, 74), (2.0, 3, 2.0, 76),
    ]
    mel_b = [
        (0, 7, 1.5, 86), (1.5, 6, 0.5, 76), (2.0, 5, 1.5, 80), (3.5, 4, 0.5, 72),
        (0, 4, 2.0, 78), (2.0, 5, 1.0, 74), (3.0, 6, 1.0, 78),
        (0, 5, 1.5, 82), (1.5, 4, 0.5, 74), (2.0, 2, 1.5, 76), (3.5, 1, 0.5, 68),
        (0, 0, 3.5, 76),
    ]

    for bar in range(13):
        b0 = bar * 4.0
        deg = prog[bar % len(prog)]
        ch = chord_from_degree(50, D_DOR, deg, [0, 2, 4, 7])
        bass = scale_note(38, D_DOR, deg)

        # Smyczki i chór
        m.swell_chord(4, [n + 12 for n in ch[:3]], b0, 4.0, 56 if bar < 4 else 66, rng)
        if bar >= 4:
            m.swell_chord(6, [n + 12 for n in [ch[0], ch[2]]], b0, 4.0, 44, rng)

        # Wiolonczela
        m.note(5, bass, b0, 3.6, 68, rng, 0.01)
        m.note(5, bass + 7, b0 + 2.0, 1.8, 52, rng, 0.012)

        # Harfa falujące arpeggia
        arp = [0, 1, 2, 3, 2, 1, 2, 0]
        for i, idx in enumerate(arp):
            m.note(0, ch[idx], b0 + i * 0.5, 1.4, 58 + (10 if i == 0 else 0), rng, 0.016)

        # Gitara klasyczna subtelny puls
        if bar % 2 == 0 or bar >= 4:
            m.note(1, ch[0] + 12, b0 + 0.5, 1.5, 48, rng, 0.018)
            m.note(1, ch[1] + 12, b0 + 1.5, 1.2, 44, rng, 0.018)
            m.note(1, ch[2] + 12, b0 + 2.5, 1.5, 50, rng, 0.018)

        # Melodia Fletu (takty 1–4 i 9–12) oraz Fletni Pana (takty 5–8)
        phrase_bar = bar % 4
        if bar < 4 or bar >= 8:
            src = mel_a if bar < 4 or bar >= 8 else mel_b
            # Wybierz takt z frazy 4-taktowej
            idx = 0
            # Grupujemy ręcznie po taktach
            bar_groups = [
                [(0, 4, 1.5, 82), (1.5, 5, 0.5, 74), (2.0, 4, 1.5, 78), (3.5, 2, 0.5, 68)],
                [(0, 3, 2.0, 76), (2.0, 2, 1.0, 72), (3.0, 1, 1.0, 68)],
                [(0, 2, 1.5, 80), (1.5, 3, 0.5, 72), (2.0, 4, 2.0, 84)],
                [(0, 5, 1.5, 82), (1.5, 4, 0.5, 74), (2.0, 3, 2.0, 76)],
            ]
            del src, idx
            for off, d, dur, v in bar_groups[phrase_bar]:
                m.note(2, scale_note(62, D_DOR, d), b0 + off, dur, v, rng, 0.016)
        else:
            bar_groups_b = [
                [(0, 7, 1.5, 80), (1.5, 6, 0.5, 72), (2.0, 5, 1.5, 76), (3.5, 4, 0.5, 68)],
                [(0, 4, 2.0, 74), (2.0, 5, 1.0, 70), (3.0, 6, 1.0, 74)],
                [(0, 5, 1.5, 78), (1.5, 4, 0.5, 70), (2.0, 2, 1.5, 72), (3.5, 1, 0.5, 66)],
                [(0, 0, 3.6, 72)],
            ]
            for off, d, dur, v in bar_groups_b[phrase_bar]:
                m.note(3, scale_note(62, D_DOR, d), b0 + off, dur, v, rng, 0.016)

    return m, (12 * 4 * 60.0 / bpm), "hall"


def build_osada(rng: random.Random) -> Tuple[MidiBuilder, float, str]:
    """Gród Wiszno — ciepła, spokojna, swojska muzyka osady, G dorycka/durowa."""
    bpm = 78
    m = MidiBuilder(bpm)
    G_MAJ = [0, 2, 4, 5, 7, 9, 10]  # miksolidyjska — ciepły słowiański klimat
    m.set_program(0, 46, volume=90, pan=44, reverb=62)   # Harfa/gęśle
    m.set_program(1, 15, volume=74, pan=84, reverb=58)   # Dulcimer / cymbały
    m.set_program(2, 24, volume=82, pan=70, reverb=50)   # Gitara nylonowa
    m.set_program(3, 74, volume=84, pan=52, reverb=74)   # Flet prosty
    m.set_program(4, 45, volume=66, pan=36, reverb=56)   # Pizzicato
    m.set_program(5, 42, volume=60, pan=64, reverb=68)   # Wiolonczela
    m.set_program(9, 0, volume=56, pan=64, reverb=45)    # Bęben ramowy

    prog = [0, 4, 3, 0, 5, 3, 4, 0, 0, 6, 3, 0]
    flute_bars = [
        [(0, 4, 1.0, 82), (1, 5, 0.5, 72), (1.5, 4, 0.5, 70), (2, 2, 1.5, 78), (3.5, 3, 0.5, 70)],
        [(0, 4, 1.5, 84), (1.5, 2, 0.5, 72), (2, 1, 2.0, 74)],
        [(0, 3, 1.0, 76), (1, 4, 1.0, 78), (2, 5, 1.0, 80), (3, 4, 1.0, 74)],
        [(0, 2, 1.5, 78), (1.5, 1, 0.5, 70), (2, 0, 2.0, 74)],
        [(0, 5, 1.5, 82), (1.5, 4, 0.5, 74), (2, 3, 1.0, 76), (3, 2, 1.0, 72)],
        [(0, 3, 1.0, 74), (1, 5, 1.0, 80), (2, 6, 1.5, 82), (3.5, 5, 0.5, 72)],
        [(0, 4, 2.0, 80), (2, 2, 1.0, 74), (3, 1, 1.0, 70)],
        [(0, 0, 3.5, 76)],
    ]

    for bar in range(13):
        b0 = bar * 4.0
        deg = prog[bar % len(prog)]
        ch = chord_from_degree(55, G_MAJ, deg, [0, 2, 4, 7])
        bass = scale_note(43, G_MAJ, deg)

        # Wiolonczela ciepły burdon
        m.note(5, bass, b0, 3.7, 56, rng, 0.01)
        # Pizzicato
        m.note(4, bass + 12, b0, 0.45, 62, rng, 0.012)
        m.note(4, ch[2], b0 + 2.0, 0.45, 52, rng, 0.012)

        # Harfa + gitara
        pat = [0, 2, 1, 3, 2, 1, 2, 0]
        for i, idx in enumerate(pat):
            m.note(0, ch[idx], b0 + i * 0.5, 1.15, 58 + (10 if i % 4 == 0 else 0), rng, 0.015)
        m.note(2, ch[0], b0, 1.9, 64, rng, 0.01)
        m.note(2, ch[1], b0 + 1.0, 0.9, 52, rng, 0.012)
        m.note(2, ch[2], b0 + 2.0, 1.9, 60, rng, 0.01)
        m.note(2, ch[1], b0 + 3.0, 0.9, 50, rng, 0.012)

        # Cymbały delikatne akcenty
        if bar % 2 == 1 or bar >= 8:
            m.note(1, ch[2] + 12, b0 + 0.5, 0.8, 52, rng, 0.015)
            m.note(1, ch[3], b0 + 1.5, 0.8, 48, rng, 0.015)
            m.note(1, ch[2] + 12, b0 + 2.5, 0.8, 50, rng, 0.015)
            m.note(1, ch[1] + 12, b0 + 3.5, 0.8, 46, rng, 0.015)

        # Lekki bęben ramowy
        m.note(9, 43, b0, 0.4, 52, rng, 0.012)
        m.note(9, 69, b0 + 1.5, 0.2, 34, rng, 0.012)
        m.note(9, 45, b0 + 2.0, 0.3, 44, rng, 0.012)
        m.note(9, 69, b0 + 3.5, 0.2, 30, rng, 0.012)

        # Melodia fletu prostego (pauzy na oddech)
        if bar % 12 not in (3, 7):
            fb = flute_bars[bar % len(flute_bars)]
            for off, d, dur, v in fb:
                m.note(3, scale_note(67, G_MAJ, d), b0 + off, dur, v, rng, 0.016)

    return m, (12 * 4 * 60.0 / bpm), "warm"


def build_gaj(rng: random.Random) -> Tuple[MidiBuilder, float, str]:
    """Święty Gaj Peruna — głęboko relaksująca, eteryczna muzyka lasu, A eolska."""
    bpm = 64
    m = MidiBuilder(bpm)
    A_MIN = [0, 2, 3, 5, 7, 8, 10]
    m.set_program(0, 46, volume=86, pan=42, reverb=104)  # Harfa
    m.set_program(1, 77, volume=78, pan=68, reverb=108)  # Shakuhachi (oddechowa fujara)
    m.set_program(2, 75, volume=68, pan=48, reverb=105)  # Fletnia Pana
    m.set_program(3, 89, volume=62, pan=64, reverb=112)  # Warm Pad
    m.set_program(4, 94, volume=48, pan=74, reverb=118)  # Halo Pad
    m.set_program(5, 11, volume=52, pan=86, reverb=110)  # Vibraphone (krople rosy)
    m.set_program(6, 42, volume=66, pan=52, reverb=96)   # Wiolonczela

    prog = [0, 5, 3, 6, 0, 5, 4, 0, 2, 5, 3, 0]
    flute_phrases = [
        [(0.5, 4, 2.5, 70), (3.0, 2, 1.0, 62)],
        [(0.0, 3, 2.0, 66), (2.5, 4, 1.5, 68)],
        [(0.5, 5, 2.0, 72), (2.5, 4, 1.5, 64)],
        [(0.0, 2, 3.4, 62)],
    ]

    for bar in range(12):
        b0 = bar * 4.0
        deg = prog[bar % len(prog)]
        ch = chord_from_degree(57, A_MIN, deg, [0, 2, 4, 6])
        bass = scale_note(45, A_MIN, deg)

        m.swell_chord(3, [ch[0] - 12, ch[1], ch[2]], b0, 4.0, 54, rng)
        m.swell_chord(4, [ch[1], ch[2], ch[3]], b0, 4.0, 40, rng)
        m.note(6, bass, b0, 3.8, 56, rng, 0.01)

        # Powolna, medytacyjna harfa
        for i, idx in enumerate([0, 2, 1, 3, 2, 0]):
            m.note(0, ch[idx], b0 + i * 0.66, 2.2, 50 + (8 if i == 0 else 0), rng, 0.02)

        # Krystaliczne dzwonki rosy
        if bar % 2 == 0:
            m.note(5, ch[2] + 12, b0 + 1.2, 2.6, 44, rng, 0.02)
            m.note(5, ch[0] + 24, b0 + 3.0, 2.2, 38, rng, 0.02)

        # Fletnia i shakuhachi na zmianę
        if bar < 8:
            for off, d, dur, v in flute_phrases[bar % 4]:
                ch_mel = 1 if bar < 4 else 2
                m.note(ch_mel, scale_note(69, A_MIN, d), b0 + off, dur, v, rng, 0.02)
        else:
            if bar == 8:
                m.note(1, scale_note(69, A_MIN, 7), b0 + 0.5, 2.6, 68, rng, 0.02)
            elif bar == 9:
                m.note(1, scale_note(69, A_MIN, 5), b0, 2.2, 66, rng, 0.02)
                m.note(1, scale_note(69, A_MIN, 4), b0 + 2.4, 1.5, 60, rng, 0.02)
            elif bar == 10:
                m.note(2, scale_note(69, A_MIN, 2), b0 + 0.5, 3.2, 60, rng, 0.02)

    return m, (11 * 4 * 60.0 / bpm), "forest"


def build_brod(rng: random.Random) -> Tuple[MidiBuilder, float, str]:
    """Bród na Wiśle — kołysząca, relaksująca pieśń rzeki w 6/8, E dorycka."""
    bpm = 68  # 6/8 czucie: 6 ósemek = 3 ćwierćnuty na takt
    m = MidiBuilder(bpm, num=6, den=8)
    E_DOR = [0, 2, 3, 5, 7, 9, 10]
    m.set_program(0, 46, volume=88, pan=40, reverb=96)   # Harfa
    m.set_program(1, 15, volume=64, pan=84, reverb=88)   # Cymbały
    m.set_program(2, 73, volume=80, pan=56, reverb=96)   # Flet
    m.set_program(3, 42, volume=76, pan=68, reverb=90)   # Wiolonczela
    m.set_program(4, 53, volume=50, pan=64, reverb=110)  # Voice Oohs
    m.set_program(5, 48, volume=54, pan=64, reverb=102)  # Smyczki

    prog = [0, 2, 3, 0, 5, 3, 4, 0, 0, 2, 3, 0, 5, 4, 0, 0]
    for bar in range(16):
        b0 = bar * 3.0
        deg = prog[bar % len(prog)]
        ch = chord_from_degree(52, E_DOR, deg, [0, 2, 4, 7])
        bass = scale_note(40, E_DOR, deg)

        m.swell_chord(5, [ch[0], ch[1], ch[2]], b0, 3.0, 50, rng)
        if bar % 2 == 0:
            m.swell_chord(4, [ch[0] + 12, ch[2] + 12], b0, 6.0, 42, rng)

        # Falujące arpeggio 6 ósemek = nurt rzeki
        wave_pat = [0, 1, 2, 3, 2, 1]
        for i, idx in enumerate(wave_pat):
            m.note(0, ch[idx], b0 + i * 0.5, 1.35, 52 + (10 if i in (0, 3) else 0), rng, 0.015)

        if bar >= 4:
            m.note(1, ch[2] + 12, b0 + 0.5, 0.85, 42, rng, 0.015)
            m.note(1, ch[3], b0 + 2.0, 0.85, 40, rng, 0.015)

        # Wiolonczela śpiewa w pierwszej połowie, flet odpowiada
        if bar % 8 < 4:
            mel = [(0, 0), (1.5, 2), (0, 4), (1.5, 3), (0, 2), (1.5, 1), (0, 0)]
            d1, d2 = mel[(bar % 4) * 2 % len(mel)], mel[((bar % 4) * 2 + 1) % len(mel)]
            m.note(3, scale_note(52, E_DOR, d1[1]), b0, 1.5, 72, rng, 0.015)
            m.note(3, scale_note(52, E_DOR, d2[1]), b0 + 1.5, 1.45, 68, rng, 0.015)
        else:
            f_notes = [
                [(0, 4, 1.5), (1.5, 5, 1.0), (2.5, 4, 0.5)],
                [(0, 2, 2.0), (2.0, 1, 1.0)],
                [(0, 3, 1.5), (1.5, 4, 1.5)],
                [(0, 2, 2.8)],
            ]
            for off, d, dur in f_notes[bar % 4]:
                m.note(2, scale_note(64, E_DOR, d), b0 + off, dur, 74, rng, 0.016)

    return m, (15 * 3 * 60.0 / bpm), "forest"


def build_szlak(rng: random.Random) -> Tuple[MidiBuilder, float, str]:
    """Szlak Bursztynowy — pogodna, spokojna pieśń wędrowna, C miksolidyjska."""
    bpm = 86
    m = MidiBuilder(bpm)
    C_MIX = [0, 2, 4, 5, 7, 9, 10]
    m.set_program(0, 25, volume=80, pan=42, reverb=54)   # Gitara stalowa
    m.set_program(1, 24, volume=78, pan=80, reverb=58)   # Gitara nylonowa
    m.set_program(2, 15, volume=72, pan=72, reverb=62)   # Cymbały
    m.set_program(3, 74, volume=84, pan=54, reverb=72)   # Flet prosty
    m.set_program(4, 46, volume=70, pan=36, reverb=68)   # Harfa
    m.set_program(5, 43, volume=68, pan=64, reverb=55)   # Kontrabas
    m.set_program(9, 0, volume=58, pan=64, reverb=42)    # Lekki bęben podróżny + tamburyn

    prog = [0, 6, 3, 0, 4, 3, 6, 0, 0, 5, 3, 4, 0]
    for bar in range(13):
        b0 = bar * 4.0
        deg = prog[bar % len(prog)]
        ch = chord_from_degree(48, C_MIX, deg, [0, 2, 4, 7])
        bass = scale_note(36, C_MIX, deg)

        m.note(5, bass, b0, 1.8, 66, rng, 0.01)
        m.note(5, bass + 7, b0 + 2.0, 1.8, 56, rng, 0.012)

        # Wędrowny akompaniament gitarowy
        strum = [0, 0.5, 1.5, 2.0, 2.5, 3.5]
        for i, off in enumerate(strum):
            vel = 56 if i in (0, 3) else 42
            for j, n in enumerate(ch[:3]):
                m.note(0, n + 12, b0 + off + j * 0.018, 0.65, vel, rng, 0.01)

        # Fingerpicking nylon + harfa
        for i, idx in enumerate([0, 2, 1, 3, 2, 1, 3, 2]):
            m.note(1 if i % 2 == 0 else 4, ch[idx] + 12, b0 + i * 0.5, 0.9, 50, rng, 0.014)

        # Cymbały
        if bar >= 2:
            m.note(2, ch[2] + 12, b0 + 1.0, 0.7, 50, rng, 0.014)
            m.note(2, ch[3] + 12, b0 + 3.0, 0.7, 48, rng, 0.014)

        # Miękki bęben + tamburyn
        m.note(9, 43, b0, 0.3, 52, rng, 0.01)
        m.note(9, 54, b0 + 1.0, 0.15, 34, rng, 0.01)
        m.note(9, 45, b0 + 2.0, 0.3, 46, rng, 0.01)
        m.note(9, 54, b0 + 3.0, 0.15, 34, rng, 0.01)

        # Melodia wędrowna fletu
        mel = [
            [(0, 4, 1.0), (1, 5, 0.5), (1.5, 6, 0.5), (2, 7, 1.5), (3.5, 6, 0.5)],
            [(0, 5, 1.0), (1, 4, 1.0), (2, 2, 1.5), (3.5, 3, 0.5)],
            [(0, 4, 1.0), (1, 2, 0.5), (1.5, 3, 0.5), (2, 4, 2.0)],
            [(0, 3, 1.0), (1, 2, 1.0), (2, 0, 1.8)],
        ]
        if bar % 12 not in (7,):
            for off, d, dur in mel[bar % 4]:
                m.note(3, scale_note(60, C_MIX, d), b0 + off, dur, 76, rng, 0.015)

    return m, (12 * 4 * 60.0 / bpm), "warm"


def build_karczma(rng: random.Random) -> Tuple[MidiBuilder, float, str]:
    """Chata Biesiadna — ciepła, żywa biesiada przy kominku, D miksolidyjska."""
    bpm = 96
    m = MidiBuilder(bpm)
    D_MIX = [0, 2, 4, 5, 7, 9, 10]
    m.set_program(0, 110, volume=84, pan=48, reverb=54)  # Fiddle / skrzypki ludowe
    m.set_program(1, 24, volume=80, pan=82, reverb=46)   # Gitara / lutnia
    m.set_program(2, 15, volume=74, pan=70, reverb=50)   # Cymbały
    m.set_program(3, 74, volume=80, pan=38, reverb=58)   # Flet prosty
    m.set_program(4, 45, volume=70, pan=64, reverb=46)   # Pizzicato bass
    m.set_program(9, 0, volume=68, pan=64, reverb=42)    # Bęben biesiadny + tamburyn

    prog = [0, 6, 3, 0, 4, 3, 6, 0, 0, 4, 3, 6, 0, 0]
    fiddle_bars = [
        [(0, 0, 0.5), (0.5, 2, 0.5), (1.0, 4, 0.5), (1.5, 5, 0.5), (2.0, 4, 1.0), (3.0, 2, 0.5), (3.5, 3, 0.5)],
        [(0, 4, 0.5), (0.5, 6, 0.5), (1.0, 5, 0.5), (1.5, 4, 0.5), (2.0, 2, 1.0), (3.0, 1, 1.0)],
        [(0, 3, 0.5), (0.5, 4, 0.5), (1.0, 5, 1.0), (2.0, 4, 0.5), (2.5, 3, 0.5), (3.0, 2, 1.0)],
        [(0, 4, 0.5), (0.5, 2, 0.5), (1.0, 0, 1.0), (2.0, 2, 0.5), (2.5, 1, 0.5), (3.0, 0, 1.0)],
    ]

    for bar in range(14):
        b0 = bar * 4.0
        deg = prog[bar % len(prog)]
        ch = chord_from_degree(50, D_MIX, deg, [0, 2, 4, 7])
        bass = scale_note(38, D_MIX, deg)

        m.note(4, bass, b0, 0.4, 76, rng, 0.01)
        m.note(4, bass + 7, b0 + 2.0, 0.4, 68, rng, 0.01)

        # Lutnia i cymbały — skoczny puls
        for beat in range(4):
            if beat % 2 == 0:
                for n in ch[:3]:
                    m.note(1, n, b0 + beat, 0.45, 58, rng, 0.01)
            else:
                for n in ch[1:4]:
                    m.note(1, n, b0 + beat, 0.38, 48, rng, 0.01)
                m.note(2, ch[2] + 12, b0 + beat + 0.5, 0.35, 52, rng, 0.012)

        # Rytm biesiadny
        m.note(9, 43, b0, 0.25, 68, rng, 0.01)
        m.note(9, 54, b0 + 1.0, 0.15, 48, rng, 0.01)
        m.note(9, 45, b0 + 2.0, 0.25, 62, rng, 0.01)
        m.note(9, 54, b0 + 3.0, 0.15, 50, rng, 0.01)
        m.note(9, 69, b0 + 3.5, 0.15, 40, rng, 0.01)

        # Melodia Fiddle + Flet (na zmianę i razem w refrenie)
        fb = fiddle_bars[bar % 4]
        for off, d, dur in fb:
            if bar < 8:
                m.note(0, scale_note(62, D_MIX, d), b0 + off, dur, 78, rng, 0.012)
            else:
                m.note(3, scale_note(62, D_MIX, d), b0 + off, dur, 74, rng, 0.014)
                if bar >= 10:
                    m.note(0, scale_note(62, D_MIX, d + 2), b0 + off, dur, 56, rng, 0.012)

    return m, (13 * 4 * 60.0 / bpm), "warm"


def build_baltyk(rng: random.Random) -> Tuple[MidiBuilder, float, str]:
    """Słone Morze (Bałtyk) — szeroka, kontemplacyjna, kojąca muzyka morska."""
    bpm = 66
    m = MidiBuilder(bpm)
    E_LYD = [0, 2, 4, 6, 7, 9, 11]  # jasna, bezkresna przestrzeń
    m.set_program(0, 49, volume=72, pan=64, reverb=116)  # Slow Strings
    m.set_program(1, 46, volume=86, pan=38, reverb=108)  # Harfa
    m.set_program(2, 73, volume=78, pan=68, reverb=108)  # Flet
    m.set_program(3, 60, volume=56, pan=44, reverb=114)  # Miękki róg mgłowy
    m.set_program(4, 91, volume=54, pan=64, reverb=120)  # Choir Pad
    m.set_program(5, 42, volume=68, pan=56, reverb=98)   # Wiolonczela

    prog = [0, 4, 5, 3, 0, 1, 4, 0, 2, 5, 3, 0]
    for bar in range(12):
        b0 = bar * 4.0
        deg = prog[bar % len(prog)]
        ch = chord_from_degree(52, E_LYD, deg, [0, 2, 4, 7])
        bass = scale_note(40, E_LYD, deg)

        m.swell_chord(0, [ch[0] - 12, ch[1], ch[2]], b0, 4.0, 58, rng)
        m.swell_chord(4, [ch[0], ch[2], ch[3]], b0, 4.0, 46, rng)
        m.note(5, bass, b0, 3.85, 62, rng, 0.01)

        # Harfa jak długie fale Bałtyku
        for i, idx in enumerate([0, 2, 3, 2, 1, 2, 3, 1]):
            m.note(1, ch[idx], b0 + i * 0.5, 2.0, 48 + (10 if i in (0, 4) else 0), rng, 0.018)

        # Miękki róg w dali
        if bar % 4 == 0:
            m.expr(3, b0, 45)
            m.expr(3, b0 + 1.8, 92)
            m.expr(3, b0 + 3.8, 35)
            m.note(3, bass + 12, b0, 3.8, 60, rng, 0.01)

        # Flet nad horyzontem
        f_seq = [
            [(0.5, 4, 2.0), (2.5, 3, 1.5)],
            [(0.0, 2, 2.5), (2.5, 4, 1.5)],
            [(0.5, 5, 2.0), (2.5, 4, 1.5)],
            [(0.0, 3, 3.5)],
        ]
        if bar % 4 != 3 or bar >= 4:
            for off, d, dur in f_seq[bar % 4]:
                m.note(2, scale_note(64, E_LYD, d), b0 + off, dur, 70, rng, 0.018)

    return m, (11 * 4 * 60.0 / bpm), "sea"


def build_dymarki(rng: random.Random) -> Tuple[MidiBuilder, float, str]:
    """Polana Dymarek — niepokojący, duszny nastrój żaru i sabotażu, B frygijska."""
    bpm = 74
    m = MidiBuilder(bpm)
    B_PHR = [0, 1, 3, 5, 7, 8, 10]
    m.set_program(0, 43, volume=84, pan=48, reverb=82)   # Kontrabas burdon
    m.set_program(1, 42, volume=86, pan=62, reverb=86)   # Wiolonczela (niepokojąca)
    m.set_program(2, 68, volume=72, pan=74, reverb=92)   # Obój (surowy, pierwotny)
    m.set_program(3, 47, volume=76, pan=50, reverb=88)   # Timpani / kotły
    m.set_program(4, 14, volume=64, pan=84, reverb=104)  # Tubular Bells / kowadło
    m.set_program(5, 95, volume=56, pan=64, reverb=108)  # Sweep Pad (dym i niepokój)
    m.set_program(6, 44, volume=54, pan=36, reverb=94)   # Tremolo Strings

    prog = [0, 1, 0, 6, 0, 1, 3, 0, 0, 1, 5, 0]
    for bar in range(12):
        b0 = bar * 4.0
        deg = prog[bar % len(prog)]
        ch = chord_from_degree(47, B_PHR, deg, [0, 2, 4])
        bass = scale_note(35, B_PHR, deg)

        # Głęboki burdon + duszny pad
        m.note(0, bass, b0, 3.85, 78, rng, 0.01)
        m.swell_chord(5, [ch[0] + 12, ch[0] + 19], b0, 4.0, 52, rng)
        if bar >= 2:
            m.swell_chord(6, [ch[0] + 12, ch[1] + 12], b0, 4.0, 46, rng)

        # Kotły jak bicie serca / ciężki miech
        m.note(3, 35, b0, 0.8, 72, rng, 0.01)
        m.note(3, 35, b0 + 1.75, 0.5, 48, rng, 0.01)
        m.note(3, 42, b0 + 2.5, 0.7, 62, rng, 0.01)

        # Dalekie metaliczne uderzenie (kowadło / dzwon)
        if bar % 2 == 0:
            m.note(4, 71 if bar % 4 == 0 else 72, b0 + 2.0, 2.2, 54, rng, 0.01)

        # Posępna melodia wiolonczeli i oboju (frygijska sekunda mała!)
        cello_seq = [
            [(0, 0, 1.8), (2.0, 1, 1.8)],
            [(0, 0, 1.5), (1.5, 4, 1.0), (2.5, 3, 1.4)],
            [(0, 1, 2.0), (2.0, 0, 1.8)],
            [(0, -1, 1.8), (2.0, 0, 1.8)],
        ]
        for off, d, dur in cello_seq[bar % 4]:
            m.note(1, scale_note(47, B_PHR, d), b0 + off, dur, 76, rng, 0.016)
        if bar >= 4:
            if bar % 2 == 0:
                m.note(2, scale_note(59, B_PHR, 4), b0 + 0.5, 1.5, 64, rng, 0.018)
                m.note(2, scale_note(59, B_PHR, 1), b0 + 2.2, 1.7, 68, rng, 0.018)
            else:
                m.note(2, scale_note(59, B_PHR, 0), b0 + 0.5, 3.0, 62, rng, 0.018)

    return m, (11 * 4 * 60.0 / bpm), "cavern"


def build_kurhany(rng: random.Random) -> Tuple[MidiBuilder, float, str]:
    """Kurhany Przodków — głęboko niepokojący, rytualny dark ambient, D frygijska dom."""
    bpm = 56
    m = MidiBuilder(bpm)
    D_PHRD = [0, 1, 4, 5, 7, 8, 10]
    m.set_program(0, 99, volume=68, pan=64, reverb=124)  # Atmosphere
    m.set_program(1, 95, volume=62, pan=50, reverb=122)  # Sweep Pad
    m.set_program(2, 44, volume=62, pan=74, reverb=118)  # Tremolo Strings
    m.set_program(3, 52, volume=58, pan=64, reverb=125)  # Chór Nawii
    m.set_program(4, 77, volume=74, pan=44, reverb=116)  # Shakuhachi (żałobne)
    m.set_program(5, 43, volume=86, pan=64, reverb=110)  # Kontrabas
    m.set_program(6, 14, volume=66, pan=84, reverb=124)  # Tubular Bells
    m.set_program(7, 116, volume=72, pan=58, reverb=118) # Taiko drum

    prog = [0, 1, 0, 5, 0, 1, 6, 0, 0, 1, 0]
    for bar in range(11):
        b0 = bar * 4.0
        deg = prog[bar % len(prog)]
        bass = scale_note(38, D_PHRD, deg)

        # Głęboki, drżący burdon + napięcie dysonansu
        m.note(5, bass, b0, 3.9, 78, rng, 0.01)
        m.swell_chord(0, [bass + 12, bass + 19, bass + 25 if bar % 2 == 1 else bass + 24], b0, 4.0, 56, rng)
        m.swell_chord(1, [bass + 12, bass + 13 if bar % 3 == 1 else bass + 19], b0, 4.0, 48, rng)

        # Tremolo strings w niskim rejestrze
        if bar >= 2:
            m.swell_chord(2, [50, 51 if bar % 2 == 1 else 57], b0, 4.0, 52, rng)

        # Nawijny chór
        if bar >= 3:
            m.swell_chord(3, [62, 63 if bar % 2 == 1 else 69], b0, 4.0, 48, rng)

        # Taiko — wolne, groźne uderzenia rytualne
        if bar % 2 == 0:
            m.note(7, 38, b0, 1.5, 76, rng, 0.01)
            m.note(7, 38, b0 + 2.8, 1.2, 54, rng, 0.01)

        # Dzwony Nawii
        if bar in (0, 4, 8):
            m.note(6, 50, b0 + 1.0, 3.5, 62, rng, 0.01)
        elif bar in (2, 6, 9):
            m.note(6, 51, b0 + 2.0, 3.2, 52, rng, 0.01)

        # Żałobna melodia shakuhachi
        if bar % 2 == 1:
            m.note(4, scale_note(62, D_PHRD, 1 if bar % 4 == 1 else 2), b0 + 0.4, 2.2, 68, rng, 0.02)
            m.note(4, scale_note(62, D_PHRD, 0), b0 + 2.6, 1.4, 60, rng, 0.02)

    return m, (10 * 4 * 60.0 / bpm), "crypt"


def build_podziemia(rng: random.Random) -> Tuple[MidiBuilder, float, str]:
    """Głębia Kurhanu / Leże — klaustrofobiczny horror-ambient krypty, C lokrycka/frygijska."""
    bpm = 50
    m = MidiBuilder(bpm)
    m.set_program(0, 99, volume=74, pan=64, reverb=127)  # Atmosphere
    m.set_program(1, 101, volume=56, pan=36, reverb=127) # Goblins (mroczny, niespokojny)
    m.set_program(2, 43, volume=86, pan=64, reverb=118)  # Kontrabas sub-drone
    m.set_program(3, 53, volume=52, pan=74, reverb=127)  # Voice Oohs (szepty)
    m.set_program(4, 46, volume=62, pan=84, reverb=124)  # Zimna harfa (trytony!)
    m.set_program(5, 14, volume=60, pan=44, reverb=127)  # Dzwony w głębi
    m.set_program(6, 44, volume=56, pan=56, reverb=120)  # Tremolo Strings
    m.set_program(7, 116, volume=62, pan=64, reverb=124) # Odległe dudnienie

    roots = [36, 36, 37, 36, 42, 36, 37, 36, 36, 35]  # C, Db, F# (tryton!)
    for bar in range(10):
        b0 = bar * 4.0
        r = roots[bar % len(roots)]

        m.note(2, r, b0, 3.9, 76, rng, 0.01)
        m.swell_chord(0, [r + 12, r + 18], b0, 4.0, 56, rng)  # tryton!
        m.swell_chord(1, [r + 24, r + 25], b0, 4.0, 42, rng)  # sekunda mała!

        if bar >= 1:
            m.swell_chord(6, [48, 54 if bar % 2 == 1 else 49], b0, 4.0, 46, rng)
        if bar % 2 == 0:
            m.swell_chord(3, [60, 61], b0, 4.0, 40, rng)

        # Rzadkie, lodowate szarpnięcia harfy w dysonansie
        if bar % 2 == 0:
            m.note(4, 60, b0 + 0.8, 2.8, 54, rng, 0.02)
            m.note(4, 66, b0 + 2.3, 2.5, 48, rng, 0.02)  # tryton C-F#
        else:
            m.note(4, 61, b0 + 1.5, 2.8, 50, rng, 0.02)

        # Głuche uderzenia i dzwony z oddali
        if bar in (0, 3, 6, 8):
            m.note(7, 36, b0, 2.0, 68, rng, 0.01)
        if bar in (1, 5, 8):
            m.note(5, 48 if bar != 5 else 54, b0 + 2.2, 3.8, 56, rng, 0.01)

    return m, (9 * 4 * 60.0 / bpm), "crypt"


def build_combat(rng: random.Random) -> Tuple[MidiBuilder, float, str]:
    """Bój Drużyny — energetyczna, słowiańsko-bojowa muzyka walki, D molowa/dorycka."""
    bpm = 132
    m = MidiBuilder(bpm)
    D_MIN = [0, 2, 3, 5, 7, 8, 10]
    m.set_program(0, 48, volume=92, pan=56, reverb=58)   # Smyczki ostre
    m.set_program(1, 44, volume=76, pan=78, reverb=62)   # Tremolo
    m.set_program(2, 110, volume=86, pan=44, reverb=56)  # Fiddle bojowe
    m.set_program(3, 60, volume=82, pan=68, reverb=74)   # Róg wojenny
    m.set_program(4, 47, volume=86, pan=48, reverb=66)   # Timpani
    m.set_program(5, 116, volume=92, pan=64, reverb=58)  # Taiko wojenne
    m.set_program(6, 43, volume=88, pan=64, reverb=50)   # Kontrabas ostinato

    prog = [0, 0, 5, 6, 0, 0, 3, 4]
    for bar in range(17):
        b0 = bar * 4.0
        deg = prog[bar % len(prog)]
        bass = scale_note(38, D_MIN, deg)
        ch = chord_from_degree(50, D_MIN, deg, [0, 2, 4])

        # Ostinato basu + smyczków (ósemkowe)
        for i in range(8):
            accent = 92 if i in (0, 3, 6) else 68
            m.note(6, bass, b0 + i * 0.5, 0.42, accent, rng, 0.008)
            m.note(0, ch[i % 3], b0 + i * 0.5, 0.32, accent - 8, rng, 0.008)

        # Bębny wojenne (Taiko + Timpani)
        for step, v in [(0, 104), (0.5, 64), (1.5, 90), (2.0, 96), (3.0, 100), (3.5, 76)]:
            m.note(5, 38 if step in (0, 2, 3) else 45, b0 + step, 0.3, v, rng, 0.006)
        m.note(4, bass, b0, 0.6, 90, rng, 0.008)
        m.note(4, bass, b0 + 2.0, 0.5, 80, rng, 0.008)

        # Tremolo w napięciu
        m.swell_chord(1, [n + 12 for n in ch[:2]], b0, 4.0, 62, rng)

        # Fiddle — zadziorna melodia
        mel = [
            [(0, 4, 0.5), (0.5, 4, 0.5), (1.0, 5, 0.5), (1.5, 4, 0.5), (2.0, 2, 1.0), (3.0, 3, 0.5), (3.5, 4, 0.5)],
            [(0, 7, 1.0), (1.0, 6, 0.5), (1.5, 5, 0.5), (2.0, 4, 1.0), (3.0, 2, 1.0)],
            [(0, 5, 0.5), (0.5, 5, 0.5), (1.0, 7, 1.0), (2.0, 6, 0.5), (2.5, 5, 0.5), (3.0, 4, 1.0)],
            [(0, 3, 0.5), (0.5, 2, 0.5), (1.0, 1, 1.0), (2.0, 0, 2.0)],
        ]
        for off, d, dur in mel[bar % 4]:
            m.note(2, scale_note(62, D_MIN, d), b0 + off, dur, 92, rng, 0.008)

        # Róg wojenny co 2 takty
        if bar % 2 == 0:
            m.note(3, bass + 12, b0, 1.8, 84, rng, 0.01)
            m.note(3, bass + 19, b0 + 2.0, 1.7, 78, rng, 0.01)

    return m, (16 * 4 * 60.0 / bpm), "hall"


def build_combat_boss(rng: random.Random) -> Tuple[MidiBuilder, float, str]:
    """Starcie o Przeznaczenie — epicka bitwa z bossem, D frygijska."""
    bpm = 144
    m = MidiBuilder(bpm)
    D_PHR = [0, 1, 3, 5, 7, 8, 10]
    m.set_program(0, 52, volume=92, pan=64, reverb=92)   # Epicki chór
    m.set_program(1, 48, volume=94, pan=48, reverb=66)   # Smyczki
    m.set_program(2, 60, volume=90, pan=74, reverb=78)   # Rogi
    m.set_program(3, 58, volume=84, pan=40, reverb=72)   # Tuba / puzon basowy
    m.set_program(4, 116, volume=98, pan=64, reverb=64)  # Potężne Taiko
    m.set_program(5, 47, volume=90, pan=56, reverb=74)   # Timpani
    m.set_program(6, 14, volume=76, pan=84, reverb=96)   # Dzwony grozy
    m.set_program(7, 44, volume=80, pan=64, reverb=78)   # Tremolo Strings

    prog = [0, 1, 0, 6, 0, 1, 4, 1]
    for bar in range(21):
        b0 = bar * 4.0
        deg = prog[bar % len(prog)]
        bass = scale_note(38, D_PHR, deg)
        ch = chord_from_degree(50, D_PHR, deg, [0, 2, 4])

        # Szybkie ostinato smyczków
        for i in range(8):
            m.note(1, ch[i % 3] + (12 if i % 4 == 0 else 0), b0 + i * 0.5, 0.3, 92 if i % 2 == 0 else 72, rng, 0.006)
        m.note(3, bass, b0, 1.8, 88, rng, 0.008)
        m.note(3, bass, b0 + 2.0, 1.8, 84, rng, 0.008)

        # Taiko + Timpani
        for step in (0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5):
            v = 110 if step in (0, 1.5, 3.0) else 72
            m.note(4, 38 if step in (0, 2) else 45, b0 + step, 0.25, v, rng, 0.005)
        m.note(5, bass, b0, 0.5, 96, rng, 0.006)
        m.note(5, bass + 1, b0 + 2.5, 0.5, 86, rng, 0.006)

        # Chór + Tremolo + Rogi
        m.swell_chord(0, [n + 12 for n in ch[:3]], b0, 4.0, 84, rng)
        m.swell_chord(7, [n + 12 for n in ch[:2]], b0, 4.0, 74, rng)
        if bar % 2 == 0:
            m.note(2, scale_note(50, D_PHR, 0), b0, 1.5, 92, rng, 0.008)
            m.note(2, scale_note(50, D_PHR, 1), b0 + 1.5, 1.0, 96, rng, 0.008)
            m.note(2, scale_note(50, D_PHR, 4), b0 + 2.5, 1.4, 98, rng, 0.008)
        else:
            m.note(2, scale_note(50, D_PHR, 3), b0, 1.5, 90, rng, 0.008)
            m.note(2, scale_note(50, D_PHR, 1), b0 + 1.5, 1.0, 88, rng, 0.008)
            m.note(2, scale_note(50, D_PHR, 0), b0 + 2.5, 1.4, 94, rng, 0.008)

        # Dzwony grozy co 4 takty
        if bar % 4 == 0:
            m.note(6, 50, b0, 3.0, 82, rng, 0.008)

    return m, (20 * 4 * 60.0 / bpm), "hall"


TRACKS = [
    ("title", build_title, -16.0),
    ("osada", build_osada, -16.0),
    ("gaj", build_gaj, -16.5),
    ("brod", build_brod, -16.2),
    ("szlak", build_szlak, -15.8),
    ("karczma", build_karczma, -15.2),
    ("baltyk", build_baltyk, -16.2),
    ("dymarki", build_dymarki, -16.5),
    ("kurhany", build_kurhany, -17.0),
    ("podziemia", build_podziemia, -17.2),
    ("combat", build_combat, -13.5),
    ("combat_boss", build_combat_boss, -13.0),
]


# =====================================================================
# Autorskie warstwy akustyczne w Pythonie (gęśle, burdon, bęben obręczowy)
# =====================================================================

TRACK_ACOUSTICS: Dict[str, dict] = {
    "title":       {"root": 146.83, "scale": [0, 2, 3, 5, 7, 9, 10], "bpm": 72,  "gusli": 0.14, "drone": 0.05, "drum": 0.0},
    "osada":       {"root": 196.00, "scale": [0, 2, 4, 7, 9],        "bpm": 88,  "gusli": 0.16, "drone": 0.0,  "drum": 0.05},
    "gaj":         {"root": 164.81, "scale": [0, 2, 3, 5, 7, 8, 10], "bpm": 66,  "gusli": 0.11, "drone": 0.08, "drum": 0.0},
    "brod":        {"root": 174.61, "scale": [0, 2, 4, 6, 7, 9, 11], "bpm": 76,  "gusli": 0.13, "drone": 0.04, "drum": 0.0},
    "szlak":       {"root": 146.83, "scale": [0, 2, 3, 5, 7, 9, 10], "bpm": 96,  "gusli": 0.15, "drone": 0.04, "drum": 0.08},
    "karczma":     {"root": 196.00, "scale": [0, 2, 3, 5, 7, 9, 10], "bpm": 112, "gusli": 0.18, "drone": 0.0,  "drum": 0.16},
    "baltyk":      {"root": 130.81, "scale": [0, 2, 3, 5, 7, 8, 10], "bpm": 70,  "gusli": 0.12, "drone": 0.07, "drum": 0.0},
    "dymarki":     {"root": 110.00, "scale": [0, 2, 3, 5, 7, 8, 10], "bpm": 84,  "gusli": 0.0,  "drone": 0.11, "drum": 0.18},
    "kurhany":     {"root": 110.00, "scale": [0, 1, 3, 5, 7, 8, 10], "bpm": 58,  "gusli": 0.06, "drone": 0.13, "drum": 0.04},
    "podziemia":   {"root": 98.00,  "scale": [0, 1, 3, 5, 6, 8, 10], "bpm": 54,  "gusli": 0.0,  "drone": 0.15, "drum": 0.03},
    "combat":      {"root": 146.83, "scale": [0, 2, 3, 5, 7, 8, 10], "bpm": 132, "gusli": 0.0,  "drone": 0.08, "drum": 0.24},
    "combat_boss": {"root": 146.83, "scale": [0, 1, 3, 5, 7, 8, 10], "bpm": 142, "gusli": 0.0,  "drone": 0.13, "drum": 0.28},
}


def karplus_strong_pluck(freq: float, dur_s: float, sr: int, rng: np.random.Generator, decay: float = 0.9965) -> np.ndarray:
    """Słowiańskie gęśle: synteza struny szarpanej Karplus-Strong z ciepłym pudłem."""
    n = int(dur_s * sr)
    p = max(8, int(sr / max(55.0, freq)))
    # Ciepłe szarpnięcie palcem (filtrowany szum)
    exc = rng.standard_normal(p).astype(np.float32)
    b_ex, a_ex = signal.butter(1, min(0.85, (freq * 5.2) / (sr * 0.5)), btype="low")
    buf = signal.lfilter(b_ex, a_ex, exc).astype(np.float32)
    buf /= max(1e-5, float(np.max(np.abs(buf))))

    out = np.zeros(n, dtype=np.float32)
    if n <= p:
        return buf[:n]
    out[:p] = buf
    # Szybkie wektoryzowane opóźnienie blokowe
    pos = p
    while pos < n:
        end = min(n, pos + p)
        chunk_len = end - pos
        prev = out[pos - p : pos - p + chunk_len]
        prev_roll = np.empty_like(prev)
        prev_roll[0] = out[pos - 1]
        prev_roll[1:] = prev[:-1]
        out[pos:end] = decay * (0.52 * prev + 0.48 * prev_roll)
        pos = end
    # Delikatny atak i zanik
    fade_in = min(120, n // 8)
    out[:fade_in] *= np.linspace(0.0, 1.0, fade_in, dtype=np.float32)
    out *= np.linspace(1.0, 0.0, n, dtype=np.float32) ** 0.35
    return out


def synth_slavic_layers(name: str, total_len: int, sr: int, seed: int) -> np.ndarray:
    """Generuje stereo warstwę gęśli, liry korbowej/burdonu i bębna obręczowego."""
    cfg = TRACK_ACOUSTICS.get(name)
    layer = np.zeros((total_len, 2), dtype=np.float32)
    if not cfg:
        return layer
    rng = np.random.default_rng(seed + 4242)
    root = float(cfg["root"])
    scale = cfg["scale"]
    bpm = float(cfg["bpm"])
    beat_s = 60.0 / bpm
    t_all = np.arange(total_len, dtype=np.float32) / sr

    # 1. Organiczny burdon smyczkowo-lirowy (kwinta + oktawa z oddechem)
    if cfg["drone"] > 0.001:
        f1 = root * 0.5
        f2 = root * 0.75
        breath = 0.68 + 0.32 * np.sin(2.0 * math.pi * (0.09 + 0.02 * (seed % 3)) * t_all)
        vib = 0.003 * np.sin(2.0 * math.pi * 4.4 * t_all)
        ph1 = 2.0 * math.pi * f1 * t_all + np.cumsum(vib) * 0.015
        ph2 = 2.0 * math.pi * f2 * t_all - np.cumsum(vib) * 0.012
        d_l = (np.sin(ph1) * 0.55 + np.sin(2 * ph1) * 0.18 + np.sin(ph2) * 0.32) * breath
        d_r = (np.sin(ph1 + 0.35) * 0.52 + np.sin(ph2) * 0.36 + np.sin(2 * ph2) * 0.14) * breath
        # Delikatny szum smyczka
        rosin = rng.standard_normal(total_len).astype(np.float32) * 0.035
        b_r, a_r = signal.butter(2, [280.0 / (sr * 0.5), 1450.0 / (sr * 0.5)], btype="band")
        rosin = signal.lfilter(b_r, a_r, rosin).astype(np.float32) * breath
        layer[:, 0] += (d_l + rosin) * cfg["drone"]
        layer[:, 1] += (d_r - rosin * 0.7) * cfg["drone"]

    # 2. Słowiańskie gęśle (arpeggio / motywy ludowe)
    if cfg["gusli"] > 0.001:
        step_beats = 0.5 if name in ("karczma", "osada", "szlak") else 1.0
        cur_beat = 0.0
        total_beats = total_len / sr / beat_s
        while cur_beat < total_beats - 0.5:
            if rng.random() < (0.72 if name in ("karczma", "osada") else 0.52):
                deg = int(rng.choice(scale))
                oct_mult = float(rng.choice([1.0, 2.0, 2.0]))
                freq = root * oct_mult * (2.0 ** (deg / 12.0))
                dur_s = min(3.2, beat_s * float(rng.choice([1.6, 2.4, 3.2])))
                pluck = karplus_strong_pluck(freq, dur_s, sr, rng)
                start_i = int((cur_beat + float(rng.uniform(-0.015, 0.015))) * beat_s * sr)
                if 0 <= start_i < total_len:
                    end_i = min(total_len, start_i + len(pluck))
                    pan = float(rng.uniform(0.28, 0.72))
                    amp = cfg["gusli"] * float(rng.uniform(0.55, 1.0))
                    layer[start_i:end_i, 0] += pluck[: end_i - start_i] * amp * math.cos(pan * math.pi * 0.5)
                    layer[start_i:end_i, 1] += pluck[: end_i - start_i] * amp * math.sin(pan * math.pi * 0.5)
            cur_beat += step_beats

    # 3. Rezonujący bęben obręczowy (frame drum)
    if cfg["drum"] > 0.001:
        def make_drum_hit(pitch_hz: float, dur_s: float, bright: bool) -> np.ndarray:
            n = int(dur_s * sr)
            t = np.arange(n, dtype=np.float32) / sr
            f_env = pitch_hz * (1.0 + 0.85 * np.exp(-t * 36.0))
            ph = 2.0 * math.pi * np.cumsum(f_env) / sr
            tone = np.sin(ph) * np.exp(-t * (10.0 if bright else 5.8))
            slap = rng.standard_normal(n).astype(np.float32) * np.exp(-t * (42.0 if bright else 22.0))
            b_s, a_s = signal.butter(2, (1200.0 if bright else 420.0) / (sr * 0.5), btype="low")
            slap = signal.lfilter(b_s, a_s, slap).astype(np.float32)
            return (tone * 0.78 + slap * 0.34).astype(np.float32)

        hit_low = make_drum_hit(64.0 if "combat" in name else 74.0, 0.42, False)
        hit_rim = make_drum_hit(148.0, 0.22, True)
        pattern = [1.0, 0.0, 0.55, 0.35, 0.88, 0.0, 0.6, 0.45] if "combat" in name else [1.0, 0.0, 0.0, 0.45, 0.75, 0.0, 0.5, 0.0]
        step_s = beat_s * 0.5
        n_steps = int(total_len / sr / step_s)
        for s_i in range(n_steps):
            vel = pattern[s_i % len(pattern)]
            if vel <= 0.01:
                continue
            hit = hit_low if (s_i % 4 == 0 or s_i % 8 == 4) else hit_rim
            pos = int((s_i * step_s + float(rng.uniform(-0.004, 0.004))) * sr)
            if 0 <= pos < total_len:
                end = min(total_len, pos + len(hit))
                amp = cfg["drum"] * vel
                layer[pos:end, 0] += hit[: end - pos] * amp
                layer[pos:end, 1] += hit[: end - pos] * amp * (0.94 if hit is hit_rim else 1.0)

    return layer


# =====================================================================
# Mastering: pogłos konwolucyjny stereo, 3-pasmowe EQ, Mid/Side, pętla
# =====================================================================

def biquad_peaking(freq: float, gain_db: float, q: float, sr: int) -> Tuple[np.ndarray, np.ndarray]:
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * freq / sr
    alpha = math.sin(w0) / (2.0 * q)
    cosw = math.cos(w0)
    b0 = 1.0 + alpha * A
    b1 = -2.0 * cosw
    b2 = 1.0 - alpha * A
    a0 = 1.0 + alpha / A
    a1 = -2.0 * cosw
    a2 = 1.0 - alpha / A
    return np.array([b0, b1, b2]) / a0, np.array([1.0, a1 / a0, a2 / a0])


def apply_master_eq_and_ms(audio: np.ndarray, sr: int) -> np.ndarray:
    """3-pasmowe ciepłe EQ studyjne + Mid/Side stereo enhancer (bas mono, góra szeroka)."""
    out = audio.copy()
    # 1. Ciepły dół (+1.8 dB @ 135 Hz), złagodzenie ostrego środka GM (-2.0 dB @ 3.4 kHz), powietrze (+1.5 dB @ 8.5 kHz)
    eq_bands = [(135.0, 1.8, 0.9), (3400.0, -2.0, 1.4), (8500.0, 1.5, 0.8)]
    for freq, gdb, q in eq_bands:
        b, a = biquad_peaking(freq, gdb, q, sr)
        out[:, 0] = signal.lfilter(b, a, out[:, 0]).astype(np.float32)
        out[:, 1] = signal.lfilter(b, a, out[:, 1]).astype(np.float32)

    # 2. Mid/Side: bas < 140 Hz w mono, środek i góra poszerzone o +16%
    mid = 0.5 * (out[:, 0] + out[:, 1])
    side = 0.5 * (out[:, 0] - out[:, 1])
    b_hp, a_hp = signal.butter(2, 140.0 / (sr * 0.5), btype="high")
    side = signal.lfilter(b_hp, a_hp, side).astype(np.float32) * 1.16
    out[:, 0] = mid + side
    out[:, 1] = mid - side
    return out


def make_ir(sr: int, preset: str) -> Tuple[np.ndarray, np.ndarray]:
    params = {
        "warm":   (0.85, 0.16, 3900.0),
        "hall":   (1.65, 0.24, 3300.0),
        "forest": (1.95, 0.26, 3000.0),
        "sea":    (2.25, 0.28, 2700.0),
        "cavern": (2.40, 0.31, 2200.0),
        "crypt":  (3.30, 0.38, 1750.0),
    }
    dur, wet, lpf = params.get(preset, (1.4, 0.20, 3000.0))
    n = int(sr * dur)
    t = np.linspace(0.0, dur, n, dtype=np.float32)
    env = np.exp(-t * (5.0 / dur)) * np.minimum(1.0, t / 0.018)
    rng = np.random.default_rng(1337)
    ir_l = rng.standard_normal(n).astype(np.float32) * env
    ir_r = rng.standard_normal(n).astype(np.float32) * env
    # Wczesne odbicia akustyczne (Early Reflections)
    for delay_ms, gain in ((14, 0.34), (27, 0.26), (43, 0.18), (61, 0.14)):
        di = int(delay_ms * 0.001 * sr)
        if di < n:
            ir_l[di] += gain
            ir_r[min(n - 1, di + int(0.004 * sr))] += gain * 0.92
    b, a = signal.butter(2, lpf / (sr * 0.5), btype="low")
    ir_l = signal.lfilter(b, a, ir_l).astype(np.float32)
    ir_r = signal.lfilter(b, a, ir_r).astype(np.float32)
    ir_l *= wet / max(1e-6, float(np.sqrt(np.sum(ir_l ** 2))))
    ir_r *= wet / max(1e-6, float(np.sqrt(np.sum(ir_r ** 2))))
    return ir_l, ir_r


def read_wav_stereo(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as w:
        ch = w.getnchannels()
        frames = w.getnframes()
        raw = w.readframes(frames)
    data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if ch == 1:
        data = np.stack([data, data], axis=1)
    else:
        data = data.reshape(-1, ch)[:, :2]
    return data


def write_wav_stereo(path: Path, data: np.ndarray, sr: int) -> None:
    clipped = np.clip(data, -0.999, 0.999)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())


def master_and_loop(
    raw_wav: Path,
    out_wav: Path,
    target_loop_s: float,
    target_rms_db: float,
    reverb_preset: str,
    track_name: str,
    seed: int,
) -> Tuple[float, float]:
    audio = read_wav_stereo(raw_wav)
    if len(audio) < SR * 4:
        raise RuntimeError(f"Za krótki plik WAV: {raw_wav}")

    # Domiksowanie autorskich warstw słowiańskich syntezowanych w Pythonie
    extra = synth_slavic_layers(track_name, len(audio), SR, seed)
    audio = audio * 0.94 + extra

    # Delikatny highpass 32 Hz usuwający dudnienie DC
    b_hp, a_hp = signal.butter(2, 32.0 / (SR * 0.5), btype="high")
    audio[:, 0] = signal.filtfilt(b_hp, a_hp, audio[:, 0])
    audio[:, 1] = signal.filtfilt(b_hp, a_hp, audio[:, 1])

    # Konwolucyjny pogłos stereo z wczesnymi odbiciami
    ir_l, ir_r = make_ir(SR, reverb_preset)
    wet_l = signal.fftconvolve(audio[:, 0], ir_l, mode="full")[: len(audio)]
    wet_r = signal.fftconvolve(audio[:, 1], ir_r, mode="full")[: len(audio)]
    audio[:, 0] = audio[:, 0] * 0.90 + wet_l
    audio[:, 1] = audio[:, 1] * 0.90 + wet_r

    # 3-pasmowe EQ studyjne + Mid/Side
    audio = apply_master_eq_and_ms(audio, SR)

    # Bezszwowa pętla (equal-power crossfade ogona z początkiem)
    xfade_s = 2.5
    xfade_n = int(xfade_s * SR)
    loop_n = min(int(target_loop_s * SR), len(audio) - xfade_n)
    if loop_n <= xfade_n:
        loop_n = len(audio) - xfade_n
    out = audio[:loop_n].copy()
    tail = audio[loop_n : loop_n + xfade_n]
    if len(tail) < xfade_n:
        pad = np.zeros((xfade_n - len(tail), 2), dtype=np.float32)
        tail = np.vstack([tail, pad])
    t = np.linspace(0.0, 1.0, xfade_n, dtype=np.float32)[:, None]
    fade_in = np.sin(t * (math.pi * 0.5))
    fade_out = np.cos(t * (math.pi * 0.5))
    out[:xfade_n] = out[:xfade_n] * fade_in + tail * fade_out

    # Normalizacja RMS + miękkie nasycenie taśmowe tanh
    rms = float(np.sqrt(np.mean(out ** 2))) + 1e-9
    target_rms = 10.0 ** (target_rms_db / 20.0)
    gain = min(target_rms / rms, 4.5)
    out *= gain
    out = np.tanh(out * 1.18) / np.tanh(1.18) * 0.90

    final_rms_db = 20.0 * math.log10(float(np.sqrt(np.mean(out ** 2))) + 1e-9)
    final_peak = float(np.max(np.abs(out)))
    write_wav_stereo(out_wav, out, SR)
    return final_rms_db, final_peak


def find_soundfont() -> Path:
    if SF2_PATH.exists() and SF2_PATH.stat().st_size > 1_000_000:
        return SF2_PATH
    if DLS_FALLBACK.exists():
        return DLS_FALLBACK
    raise FileNotFoundError(f"Brak SoundFontu {SF2_PATH} oraz fallbacku {DLS_FALLBACK}")


def main() -> None:
    if not shutil.which("fluidsynth"):
        print("BŁĄD: fluidsynth nie jest zainstalowany (brew install fluid-synth)", file=sys.stderr)
        sys.exit(1)
    if not shutil.which("ffmpeg"):
        print("BŁĄD: ffmpeg nie jest zainstalowany", file=sys.stderr)
        sys.exit(1)

    sf = find_soundfont()
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print(f"SoundFont: {sf}")

    for idx, (name, builder, target_db) in enumerate(TRACKS):
        seed = 2026 + idx * 97
        rng = random.Random(seed)
        midi, loop_s, preset = builder(rng)
        mid_path = BUILD_DIR / f"music_{name}.mid"
        raw_wav = BUILD_DIR / f"music_{name}_raw.wav"
        mas_wav = BUILD_DIR / f"music_{name}_master.wav"
        out_mp3 = OUT_DIR / f"music_{name}.mp3"

        midi.write(mid_path)
        print(f"[{idx+1:2d}/{len(TRACKS)}] Renderuję {name} ({preset}, ~{loop_s:.1f}s)...")
        subprocess.run(
            ["fluidsynth", "-ni", "-g", "0.75", "-r", str(SR), "-F", str(raw_wav), str(sf), str(mid_path)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        rms_db, peak = master_and_loop(raw_wav, mas_wav, loop_s, target_db, preset, name, seed)
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", str(mas_wav),
                "-ar", "32000", "-ac", "2", "-b:a", "80k",
                "-map_metadata", "-1",
                str(out_mp3),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        size_kb = out_mp3.stat().st_size / 1024.0
        print(f"    -> {out_mp3.name} ({size_kb:.0f} KB, RMS={rms_db:.1f} dB, peak={peak:.2f})")

    total_mb = sum(p.stat().st_size for p in OUT_DIR.glob("music_*.mp3")) / (1024 * 1024)
    print(f"\nGOTOWE! 12 utworów w {OUT_DIR} — łącznie {total_mb:.2f} MB.")


if __name__ == "__main__":
    main()
