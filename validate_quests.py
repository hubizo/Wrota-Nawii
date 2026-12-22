#!/usr/bin/env python3
"""
Automatyczna kontrola jakości (Critic Loop, „Anti-AI-Slop”) dla quests_database.json
oraz eksport kwestii dialogowych do formatu dialogues.json (kompatybilnego z generate_voices.py).

Użycie:
  python3 validate_quests.py --export-tts dialogues.json
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Dict, List, Set, Tuple

ROOT = Path(__file__).resolve().parent

# Zakazane klisze i zwroty „AI slop” (małe litery)
FORBIDDEN_PHRASES = [
    "cienie nadchodzą",
    "starożytne zło",
    "przeznaczenie wzywa",
    "mroczny sekret",
    "zapomniana przepowiednia",
    "wyrusz w nieznane",
    "serce ciemności",
    "szept wiatru",
    "klucz do wszystkiego",
    "wybraniec",
    "mroczne siły",
    "niezbadane ścieżki",
    "ostatnia nadzieja",
    "kraina cieni",
    "odwieczna walka",
    "moc starożytnych",
]

# Wykrywa questy typu „przynieś/zabij/zbierz 5+ czegoś”
FETCH_KILL_RE = re.compile(
    r"\b(przynieś|zbierz|zabij|zdobądź|pokonaj)\s+([5-9]|\d{2,}|pięć|sześć|siedem|osiem|dziewięć|dziesięć|dwanaście)\b",
    re.IGNORECASE,
)

MAX_LINE_LEN = 180
MIN_LINE_LEN = 8


def collect_strings(obj, path: str = "") -> List[Tuple[str, str]]:
    out: List[Tuple[str, str]] = []
    if isinstance(obj, str):
        out.append((path, obj))
    elif isinstance(obj, list):
        for i, item in enumerate(obj):
            out.extend(collect_strings(item, f"{path}[{i}]"))
    elif isinstance(obj, dict):
        for k, v in obj.items():
            out.extend(collect_strings(v, f"{path}.{k}" if path else k))
    return out


def count_sentences(text: str) -> int:
    # Usuń wielokropki, aby nie zliczać ich jako 3 zdań
    cleaned = text.replace("...", "…")
    parts = [p.strip() for p in re.split(r"[.!?…]+", cleaned) if p.strip()]
    return len(parts)


def validate(db: dict, voices_cfg: dict) -> Tuple[List[str], List[str]]:
    errors: List[str] = []
    warnings: List[str] = []

    characters: Dict[str, dict] = db.get("characters", {})
    quests: List[dict] = db.get("quests", [])
    voice_profiles: Set[str] = set(voices_cfg.get("voices", {}).keys())

    if not characters:
        errors.append("Brak sekcji 'characters' w quests_database.json.")
    if not quests:
        errors.append("Brak sekcji 'quests' w quests_database.json.")

    # 1. Walidacja mapowania postaci na profile TTS
    for cid, cdata in characters.items():
        vp = cdata.get("voice_profile")
        if not vp:
            errors.append(f"Postać '{cid}' nie ma pola 'voice_profile'.")
        elif vp not in voice_profiles:
            errors.append(f"Postać '{cid}' wskazuje nieistniejący voice_profile '{vp}' (brak w voices_config.json).")

    quest_ids: Set[str] = set()
    for q in quests:
        qid = q.get("id", "")
        if not qid:
            errors.append("Wykryto quest bez pola 'id'.")
        elif qid in quest_ids:
            errors.append(f"Zduplikowane ID questa: '{qid}'.")
        quest_ids.add(qid)

    seen_dialogue_ids: Set[str] = set()
    seen_patterns: Dict[str, str] = {}
    seen_branch_sets: Dict[Tuple[str, ...], str] = {}

    for q in quests:
        qid = q.get("id", "<brak>")
        title = str(q.get("title", "")).strip()
        if not title or len(title) > 48:
            errors.append(f"[{qid}] Nieprawidłowy tytuł (pusty lub > 48 znaków): {title!r}")

        # Wymagane pola
        for req in ("quest_giver", "hook", "twist", "objectives", "branches", "rewards", "dialogues"):
            if not q.get(req):
                errors.append(f"[{qid}] Brak wymaganego pola '{req}'.")

        qg = q.get("quest_giver", {})
        if isinstance(qg, dict):
            for k in ("name", "role", "motive"):
                if not str(qg.get(k, "")).strip():
                    errors.append(f"[{qid}] quest_giver nie ma pola '{k}'.")
            qg_cid = qg.get("character_id")
            if qg_cid and qg_cid not in characters:
                errors.append(f"[{qid}] quest_giver.character_id='{qg_cid}' nie istnieje w 'characters'.")

        # Spójność powiązanych questów
        for rq in q.get("related_quests", []):
            if rq not in quest_ids:
                errors.append(f"[{qid}] related_quests wskazuje nieistniejący quest '{rq}'.")
            if rq == qid:
                errors.append(f"[{qid}] quest wskazuje na samego siebie w related_quests.")

        # Różnorodność schematów zadań
        pat = str(q.get("pattern", "")).strip()
        if pat:
            if pat in seen_patterns:
                errors.append(f"[{qid}] Powtórzony schemat zadania '{pat}' (taki sam jak w '{seen_patterns[pat]}').")
            seen_patterns[pat] = qid

        objectives = q.get("objectives", [])
        if len(objectives) < 2:
            errors.append(f"[{qid}] Wymagane minimum 2 etapy w 'objectives'.")

        branches = q.get("branches", [])
        if len(branches) < 2:
            errors.append(f"[{qid}] Wymagane minimum 2 ścieżki ukończenia w 'branches'.")
        b_ids: Set[str] = set()
        approaches: List[str] = []
        for b in branches:
            bid = b.get("id", "")
            if not bid or bid in b_ids:
                errors.append(f"[{qid}] Brak lub duplikat branch.id: {bid!r}.")
            b_ids.add(bid)
            for k in ("approach", "summary", "consequences"):
                if not str(b.get(k, "")).strip():
                    errors.append(f"[{qid}.{bid}] Brak pola '{k}' w branch.")
            if b.get("approach"):
                approaches.append(str(b["approach"]))

        app_key = tuple(sorted(approaches))
        if app_key and app_key in seen_branch_sets:
            warnings.append(f"[{qid}] Zestaw podejść {app_key} powtarza się z '{seen_branch_sets[app_key]}'.")
        elif app_key:
            seen_branch_sets[app_key] = qid

        # Nagrody: nie samo złoto / bursztyny
        rewards = q.get("rewards", [])
        non_currency = [r for r in rewards if isinstance(r, dict) and r.get("type") not in ("gold", "currency", "amber")]
        if not non_currency:
            errors.append(f"[{qid}] Nagrody nie mogą być wyłącznie walutą (dodaj przedmiot, dostęp lub reputację).")

        # Kontrola dialogów pod TTS
        for d in q.get("dialogues", []):
            did = str(d.get("id", "")).strip()
            char_id = str(d.get("character", "")).strip()
            emotion = str(d.get("emotion", "")).strip()
            text = str(d.get("text", "")).strip()

            if not did:
                errors.append(f"[{qid}] Kwestia dialogowa bez pola 'id'.")
            elif did in seen_dialogue_ids:
                errors.append(f"[{qid}] Zduplikowane ID kwestii dialogowej: '{did}'.")
            seen_dialogue_ids.add(did)

            if char_id not in characters:
                errors.append(f"[{qid}.{did}] Postać '{char_id}' nie istnieje w rejestrze 'characters'.")
            if not emotion:
                errors.append(f"[{qid}.{did}] Brak pola 'emotion'.")
            if len(text) < MIN_LINE_LEN:
                errors.append(f"[{qid}.{did}] Kwestia zbyt krótka ({len(text)} zn.): {text!r}")
            if len(text) > MAX_LINE_LEN:
                errors.append(f"[{qid}.{did}] Kwestia za długa dla TTS ({len(text)} > {MAX_LINE_LEN} zn.): {text!r}")
            if text and text[-1] not in ".!?…":
                warnings.append(f"[{qid}.{did}] Brak interpunkcji końcowej.")
            n_sent = count_sentences(text)
            if n_sent > 2:
                warnings.append(f"[{qid}.{did}] Kwestia ma {n_sent} zdania (zalecane maks. 1–2 dla TTS).")

        # Anti-AI-Slop scan na wszystkich polach tekstowych questa
        for fpath, text in collect_strings(q, qid):
            low = text.lower()
            for phrase in FORBIDDEN_PHRASES:
                if phrase in low:
                    errors.append(f"[{fpath}] Zakazana klisza AI-slop: \"{phrase}\"")
            m = FETCH_KILL_RE.search(text)
            if m:
                errors.append(f"[{fpath}] Schemat 'przynieś/zabij N rzeczy': \"{m.group(0)}\"")

    return errors, warnings


def export_to_tts(db: dict, out_path: Path) -> int:
    characters = db.get("characters", {})
    exported: List[dict] = []
    for q in db.get("quests", []):
        qid = q["id"]
        for d in q.get("dialogues", []):
            char_id = d["character"]
            cinfo = characters[char_id]
            exported.append({
                "id": d["id"],
                "character": cinfo["voice_profile"],
                "language": d.get("language", "pl"),
                "text": d["text"],
                "speaker": cinfo["name"],
                "emotion": d["emotion"],
                "quest_id": qid,
            })
    out_path.write_text(json.dumps(exported, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return len(exported)


def main() -> None:
    p = argparse.ArgumentParser(description="Walidator Anti-AI-Slop i eksporter questów do TTS")
    p.add_argument("--quests", default=str(ROOT / "quests_database.json"), help="Ścieżka do quests_database.json")
    p.add_argument("--voices", default=str(ROOT / "voices_config.json"), help="Ścieżka do voices_config.json")
    p.add_argument("--export-tts", default=None, help="Ścieżka eksportu dialogues.json dla generate_voices.py")
    args = p.parse_args()

    q_path = Path(args.quests)
    v_path = Path(args.voices)
    if not q_path.exists():
        print(f"BŁĄD: brak pliku {q_path}", file=sys.stderr)
        sys.exit(1)
    if not v_path.exists():
        print(f"BŁĄD: brak pliku {v_path}", file=sys.stderr)
        sys.exit(1)

    db = json.loads(q_path.read_text(encoding="utf-8"))
    voices_cfg = json.loads(v_path.read_text(encoding="utf-8"))

    errors, warnings = validate(db, voices_cfg)

    print("=" * 60)
    print("RAPORT WALIDACJI QUESTÓW (ANTI-AI-SLOP CRITIC LOOP)")
    print("=" * 60)
    print(f"  Questy      : {len(db.get('quests', []))}")
    print(f"  Postacie    : {len(db.get('characters', {}))}")
    total_lines = sum(len(q.get("dialogues", [])) for q in db.get("quests", []))
    print(f"  Kwestie TTS : {total_lines}")
    print(f"  Błędy       : {len(errors)}")
    print(f"  Ostrzeżenia : {len(warnings)}")

    if warnings:
        print("\nOSTRZEŻENIA:")
        for w in warnings:
            print(f"  [WARN] {w}")
    if errors:
        print("\nBŁĘDY:")
        for e in errors:
            print(f"  [ERR]  {e}")
        print("\nEksport do TTS został zablokowany — popraw powyższe błędy i uruchom ponownie.")
        sys.exit(1)

    print("\nWYNIK: 100% CZYSTY — brak klisz AI-slop, spójne ID, dialogi gotowe pod TTS.")

    if args.export_tts:
        out_path = Path(args.export_tts)
        count = export_to_tts(db, out_path)
        print(f"Wyeksportowano {count} kwestii dialogowych do: {out_path}")


if __name__ == "__main__":
    main()
