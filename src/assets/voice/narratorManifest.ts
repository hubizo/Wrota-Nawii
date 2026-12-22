// Plik generowany automatycznie przez tools/audio/generate_narrator.py
// Głos Narratora (Prolog, Akty I–IV, 4 Epilogi) — 100% offline

import voiceNarrator from './voice_narrator.mp3';

export type NarratorTrackId =
  | 'prolog'
  | 'akt1'
  | 'akt2'
  | 'akt3'
  | 'akt4'
  | 'epi_redemption'
  | 'epi_harmony'
  | 'epi_valor'
  | 'epi_shadow';

export const NARRATOR_SHEET_URL = voiceNarrator;

export const NARRATOR_CLIPS: Record<NarratorTrackId, { start: number; duration: number }> = {
  prolog: { start: 0.0, duration: 38.523 },
  akt1: { start: 38.743, duration: 28.586 },
  akt2: { start: 67.549, duration: 26.423 },
  akt3: { start: 94.192, duration: 30.933 },
  akt4: { start: 125.345, duration: 27.042 },
  epi_redemption: { start: 152.607, duration: 18.17 },
  epi_harmony: { start: 170.997, duration: 13.904 },
  epi_valor: { start: 185.121, duration: 14.944 },
  epi_shadow: { start: 200.285, duration: 13.233 },
};
