#!/usr/bin/env python3
"""
Głos Narratora — Wrota Nawii (100% Offline)
Syntezuje 9 narracji gawędziarskim, głębokim polskim głosem (pl-PL-MarekNeural)
z ciepłym masteringiem kominkowym (ffmpeg) do `src/assets/voice/voice_narrator.mp3`
oraz generuje `src/assets/voice/narratorManifest.ts`.
"""

from __future__ import annotations

import asyncio
import subprocess
import wave
from pathlib import Path
from typing import Dict, List, Tuple

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
TMP_DIR = ROOT / "tools" / "audio" / "voice_tmp" / "narrator"
OUT_DIR = ROOT / "src" / "assets" / "voice"

SAMPLE_RATE = 24000
GAP_SECONDS = 0.22

VOICE = "pl-PL-MarekNeural"
RATE = "-10%"
PITCH = "-9Hz"

TRACKS: List[Tuple[str, str]] = [
    (
        "prolog",
        "Prolog. Popiół nad Wisłą. "
        "Na południu, za górami i wielką rzeką Dunajem, rosną kamienne warownie Rzymu. "
        "Przez puszcze i brody ciągną wozy kupców ze srebrnymi denarami, szukając złota północy — bursztynu znad Słonego Morza. "
        "W sercu tych ziem leży Gród Wiszno. Od trzech nowiów prastary Znicz Swarożyca na środku placu słabnie i błękitnieje, choć dębowe polana są suche jak kość. "
        "W noce bez wiatru z północnych kurhanów niesie się szept dawno spalonych rodów. "
        "Ty, wędrowcze, stoisz pod dębową palisadą pod opieką dawnych bogów. "
        "Podejdź do żercy Wszebora przy słabnącym Zniczu — bo ta zima może nie odejść przez trzy lata.",
    ),
    (
        "akt1",
        "Akt pierwszy. Znak Pękniętego Dębu. "
        "Wszebor potwierdził twoje najgorsze przeczucia. Znicz w Grodzie Wiszno gaśnie, ponieważ w jednej porze roku naruszono równowagę trzech świętych miejsc nad Wisłą: "
        "w Gaju Peruna na zachodzie obudził się rozeźlony Leszy, nad Brodem na wschodzie płacze Rusałka Marzanna, a ze Szlaku Bursztynowego na południu zniknął dębowy Idol Gromowładnego. "
        "Każdy z tych znaków prowadzi ku większej prawdzie. Rozejrzyj się po grodzie, zbierz towarzyszy i przywróć głos puszczy oraz rzece.",
    ),
    (
        "akt2",
        "Akt drugi. Bursztyn i Zdrada. "
        "Nie była to ślepa złość duchów ani przypadek. Na Szlaku Bursztynowym ślady kradzieży, zuchwałej bandy Gniewka i tajemnego handlu rzymskiego kupca Lucjusza splatają się w jedną sieć. "
        "Ktoś z północy — człowiek w czarnym płaszczu, którego boją się nawet rabusie — wykupuje i łamie pieczęcie starego świata, by osłabić święty ogień Wiszna. "
        "Czas zdobyć dowody i ruszyć po święte żelazo na Polanę Dymarek.",
    ),
    (
        "akt3",
        "Akt trzeci. Ogień Dymarek i Imię Popiołu. "
        "Piece dymarkowe Mścisława znów oddychają czystym, złocistym żarem Swarożyca, a w twoich dłoniach spoczywa Kamień Zniczowy. Brama do Kurhanów Przodków na północy stoi otworem. "
        "Coraz wyraźniej widać jednak, że Złowiesław nie jest zwykłym szaleńcem. Dwanaście zim temu w pożarze granicznej strażnicy przelała się krew, o której starszyzna Wiszna wolała milczeć. "
        "Jeśli zdołasz poznać prawdę u Wszebora, zanim staniesz w kamiennym kręgu, los pieśni może odmienić się raz na zawsze.",
    ),
    (
        "akt4",
        "Akt czwarty. Wrota Nawii. "
        "Przekroczyłeś próg Kurhanów Przodków. Chłodna mgła unosi się nad kopcami, w których od pokoleń spoczywają popielnice Wenedów. "
        "Przed tobą stoi kamienny krąg — i człowiek, który postanowił rozewrzeć Bramę Nawii, by już nikt nigdy nie spalił naszych grodów. "
        "Niezależnie od tego, czy sięgniesz po święte żelazo, mądrość przodków, imię z przeszłości czy mroczną pieczęć — tej nocy rozstrzygnie się przyszłość dorzecza Wisły.",
    ),
    (
        "epi_redemption",
        "Świt Przebaczenia. Powrót Sławomira. "
        "Wypowiedziane na czas dawne imię przełamało dwanaście zim żalu. "
        "Sławomir skruszył pieczęć popiołu i wrócił u twego boku do Grodu Wiszno. "
        "Pod wysokim, złotym płomieniem Znicza dawny uczeń i mistrz Wszebor milczeli przez długą chwilę — a potem zaczęli pieśń od nowa.",
    ),
    (
        "epi_harmony",
        "Pieśń Pojednania. Zwycięstwo Mądrości. "
        "Twój głos uciszył gniew Złowiesława i przywrócił spokój duszom przodków. "
        "Gdy powróciłeś do Grodu Wiszno, święty Znicz wybuchnął ciepłym, złocistym światłem widocznym aż znad Wisły.",
    ),
    (
        "epi_valor",
        "Ogień Popiołu i Żelaza. Zwycięstwo Miecza. "
        "Święte żelazo wykute w Dymarkach rozcięło klątwę Złowiesława. "
        "Bitwa w kamiennym kręgu przeszła do pieśni ślepego gęślarza Milorada, a ludność dorzecza Wisły przez wieki będzie wspominać twoją odwagę.",
    ),
    (
        "epi_shadow",
        "Cichy Władca Bramy Nawii. "
        "Przyjąłeś pieczęć Nawii i zostałeś cichym strażnikiem granicy między żywymi a zmarłymi. "
        "Żaden najeźdźca nie śmie przekroczyć borów Wenedów, lecz mieszkańcy Wiszna szeptem wspominają twoje imię po zmroku.",
    ),
]


async def synth_track(track_id: str, text: str, mp3_path: Path) -> None:
    if mp3_path.exists() and mp3_path.stat().st_size > 2000:
        return
    for attempt in range(4):
        try:
            comm = edge_tts.Communicate(text=text, voice=VOICE, rate=RATE, pitch=PITCH)
            await comm.save(str(mp3_path))
            if mp3_path.exists() and mp3_path.stat().st_size > 1500:
                return
        except Exception as exc:
            if attempt == 3:
                raise RuntimeError(f"Failed narrator TTS for {track_id}: {exc}") from exc
            await asyncio.sleep(1.5 + attempt * 1.5)


def master_track(mp3_path: Path, wav_path: Path) -> None:
    af = (
        "silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_duration=0.25:stop_threshold=-48dB,"
        "highpass=f=75,lowpass=f=9200,"
        "equalizer=f=150:width_type=o:width=1.4:g=3.6,"
        "equalizer=f=2400:width_type=o:width=1.5:g=1.4,"
        "aecho=0.8:0.75:32:0.12,"
        "acompressor=threshold=-20dB:ratio=3:attack=10:release=140,"
        "dynaudnorm=f=180:g=13:p=0.92,"
        "apad=pad_dur=0.08"
    )
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(mp3_path),
            "-af",
            af,
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "1",
            "-sample_fmt",
            "s16",
            str(wav_path),
        ],
        check=True,
    )


def write_manifest(clips: Dict[str, dict]) -> None:
    manifest_path = OUT_DIR / "narratorManifest.ts"
    lines = [
        "// Plik generowany automatycznie przez tools/audio/generate_narrator.py",
        "// Głos Narratora (Prolog, Akty I–IV, 4 Epilogi) — 100% offline",
        "",
        "import voiceNarrator from './voice_narrator.mp3';",
        "",
        "export type NarratorTrackId =",
        "  | 'prolog'",
        "  | 'akt1'",
        "  | 'akt2'",
        "  | 'akt3'",
        "  | 'akt4'",
        "  | 'epi_redemption'",
        "  | 'epi_harmony'",
        "  | 'epi_valor'",
        "  | 'epi_shadow';",
        "",
        "export const NARRATOR_SHEET_URL = voiceNarrator;",
        "",
        "export const NARRATOR_CLIPS: Record<NarratorTrackId, { start: number; duration: number }> = {",
    ]
    for tid, meta in clips.items():
        lines.append(f"  {tid}: {{ start: {meta['start']}, duration: {meta['duration']} }},")
    lines.append("};")
    lines.append("")
    manifest_path.write_text("\n".join(lines), encoding="utf-8")


async def main() -> None:
    TMP_DIR.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print(f"Synthesizing {len(TRACKS)} narrator tracks...")

    wavs: List[Tuple[str, Path]] = []
    for tid, text in TRACKS:
        mp3_p = TMP_DIR / f"{tid}.mp3"
        wav_p = TMP_DIR / f"{tid}.wav"
        await synth_track(tid, text, mp3_p)
        master_track(mp3_p, wav_p)
        wavs.append((tid, wav_p))
        print(f"  ✓ {tid}")

    gap_frames = int(SAMPLE_RATE * GAP_SECONDS)
    silence = b"\x00\x00" * gap_frames
    stitched_wav = TMP_DIR / "narrator_all.wav"
    clips: Dict[str, dict] = {}
    offset_frames = 0

    with wave.open(str(stitched_wav), "wb") as out_w:
        out_w.setnchannels(1)
        out_w.setsampwidth(2)
        out_w.setframerate(SAMPLE_RATE)
        for tid, wav_p in wavs:
            with wave.open(str(wav_p), "rb") as in_w:
                frames = in_w.readframes(in_w.getnframes())
                nframes = in_w.getnframes()
            clips[tid] = {
                "start": round(offset_frames / SAMPLE_RATE, 3),
                "duration": round(nframes / SAMPLE_RATE, 3),
            }
            out_w.writeframes(frames)
            out_w.writeframes(silence)
            offset_frames += nframes + gap_frames

    out_mp3 = OUT_DIR / "voice_narrator.mp3"

    def encode(bitrate: str, ar: int) -> int:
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
        return out_mp3.stat().st_size

    sz = encode("24k", SAMPLE_RATE)
    if sz > 1_200_000:
        print(f"Narrator MP3 {sz/1024:.1f} KB > 1.2 MB, re-encoding at 20k/22050...")
        sz = encode("20k", 22050)

    write_manifest(clips)
    print(f"DONE! voice_narrator.mp3: {sz / 1024:.1f} KB ({len(clips)} tracks)")


if __name__ == "__main__":
    asyncio.run(main())
