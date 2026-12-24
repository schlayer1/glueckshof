from __future__ import annotations

import argparse
import asyncio
import json
from pathlib import Path
from typing import Any

import edge_tts


def collect_entries(data: dict[str, Any], sections: set[str] | None = None) -> list[dict[str, str]]:
    """Sammelt alle vertonbaren Clips aus story.json (v2.x)."""
    entries: list[dict[str, str]] = []

    def want(section: str) -> bool:
        return sections is None or section in sections

    def add(clip_id: str, section: str, speaker: str, text: str | None, audio: str | None) -> None:
        if text and audio:
            entries.append({
                "id": clip_id,
                "section": section,
                "speaker": speaker or "bibo",
                "text": text.strip(),
                "audio": audio.strip(),
            })

    # 1. Hauptkapitel (Text + Hinweis-Button)
    if want("chapters"):
        for chapter in data.get("chapters", []):
            for quest in chapter.get("quests", []):
                qid = quest["id"]
                spk = quest.get("speaker", "bibo")
                add(qid, "chapters", spk, quest.get("text"), quest.get("audio"))
                if quest.get("hint_text"):
                    hint_audio = quest.get("hint_audio") or quest["audio"].replace(".mp3", "_hint.mp3")
                    add(f"{qid}_hint", "chapters", spk, quest["hint_text"], hint_audio)

    # 2. Nebenquests (Start + Tipp + Abschluss)
    if want("side_quests"):
        for sq in data.get("side_quests", []):
            sid = sq["id"]
            spk = sq.get("giver", "bibo")
            add(f"{sid}_start", "side_quests", spk, sq.get("start_text"), sq.get("audio"))
            if sq.get("hint_text"):
                hint_audio = sq.get("hint_audio") or sq["audio"].replace("_start.mp3", "_hint.mp3")
                add(f"{sid}_hint", "side_quests", spk, sq["hint_text"], hint_audio)
            if sq.get("complete_text"):
                add(f"{sid}_done", "side_quests", spk, sq["complete_text"], sq.get("complete_audio"))

    # 3. Crafting-Rezept-Ansagen (Vorlesefunktion beim Antippen eines Rezepts)
    if want("recipes"):
        for station_id, station in data.get("crafting_stations", {}).items():
            spk = station.get("speaker", "bibo")
            for recipe in station.get("recipes", []):
                rid = recipe["id"]
                add(f"rec_{rid}", "recipes", spk, recipe.get("voice_text"), recipe.get("audio"))

    # 4. Orts-Intros
    if want("locations"):
        for loc in data.get("location_intros", []):
            add(loc["id"], "locations", loc.get("speaker", "bibo"), loc.get("text"), loc.get("audio"))

    # 5. Ambient- & Reaktionszeilen
    if want("ambient"):
        for amb in data.get("ambient_lines", []):
            add(amb["id"], "ambient", amb.get("speaker", "bibo"), amb.get("text"), amb.get("audio"))

    return entries


def validate_story(data: dict[str, Any], entries: list[dict[str, str]]) -> list[str]:
    """Prüft Referenzen, doppelte IDs und doppelte Dateipfade."""
    warnings: list[str] = []
    characters = data.get("characters", {})
    seen_ids: set[str] = set()
    seen_paths: set[str] = set()

    for entry in entries:
        if entry["id"] in seen_ids:
            warnings.append(f"Doppelte Clip-ID: {entry['id']}")
        seen_ids.add(entry["id"])

        if entry["audio"] in seen_paths:
            warnings.append(f"Doppelter Audio-Pfad: {entry['audio']}")
        seen_paths.add(entry["audio"])

        char_cfg = characters.get(entry["speaker"])
        if not char_cfg:
            warnings.append(f"Unbekannter Sprecher '{entry['speaker']}' in '{entry['id']}' (nutzt Default-Stimme).")
        elif not char_cfg.get("has_voice", True):
            warnings.append(f"Sprecher '{entry['speaker']}' ist stumm markiert, wird in '{entry['id']}' übersprungen.")

    return warnings


def prepare_tts_text(text: str) -> str:
    """Glättet Satzzeichen nur für edge-tts, damit die Sprachmelodie flüssiger klingt."""
    import re
    cleaned = text.strip()
    cleaned = cleaned.replace(" – ", ", ").replace("–", ", ").replace(" — ", ", ").replace("—", ", ")
    cleaned = cleaned.replace("…", ", ").replace("...", ", ")
    # Kurze doppelte Ausrufe-Pausen weicher verbinden (natürlicheres Deutsch)
    cleaned = re.sub(r"!\s+(?=[a-zäöüß])", ", ", cleaned)
    cleaned = re.sub(r",\s*,+", ",", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned


async def synthesize_one(
    entry: dict[str, str],
    characters: dict[str, Any],
    default_voice: str,
    out_root: Path,
    semaphore: asyncio.Semaphore,
    force: bool = False,
    retries: int = 2,
) -> tuple[str, str, str | None]:
    char_cfg = characters.get(entry["speaker"], {})
    if char_cfg and not char_cfg.get("has_voice", True):
        return entry["id"], "übersprungen (Figur ohne Sprache)", None

    out_path = out_root / entry["audio"]
    if out_path.exists() and out_path.stat().st_size > 0 and not force:
        return entry["id"], "übersprungen (existiert)", char_cfg.get("voice", default_voice)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    voice = char_cfg.get("voice") or default_voice
    rate = char_cfg.get("rate", "+0%")
    pitch = char_cfg.get("pitch", "+0Hz")
    spoken = prepare_tts_text(entry["text"])

    async with semaphore:
        last_err: Exception | None = None
        for attempt in range(retries + 1):
            use_prosody = attempt < retries
            try:
                kwargs: dict[str, str] = {"text": spoken, "voice": voice}
                if use_prosody:
                    kwargs["rate"] = rate
                    kwargs["pitch"] = pitch
                communicate = edge_tts.Communicate(**kwargs)
                await communicate.save(str(out_path))
                suffix = f" ({voice})" if use_prosody else f" ({voice}, ohne pitch/rate-Fallback)"
                return entry["id"], f"ok -> {entry['audio']}{suffix}", voice
            except Exception as exc:
                last_err = exc
                await asyncio.sleep(1.5 * (attempt + 1))

        raise RuntimeError(f"Clip '{entry['id']}' fehlgeschlagen: {last_err}")


def write_manifest(data: dict[str, Any], all_entries: list[dict[str, str]], out_root: Path) -> Path:
    manifest_rel = data.get("meta", {}).get("audio_manifest", "assets/audio/audio_manifest.json")
    manifest_path = out_root / manifest_rel
    manifest_path.parent.mkdir(parents=True, exist_ok=True)

    characters = data.get("characters", {})
    default_voice = data.get("meta", {}).get("default_voice", "de-DE-SeraphinaMultilingualNeural")

    clips = {}
    for entry in all_entries:
        char_cfg = characters.get(entry["speaker"], {})
        if char_cfg and not char_cfg.get("has_voice", True):
            continue
        clips[entry["id"]] = {
            "section": entry["section"],
            "speaker": entry["speaker"],
            "voice": char_cfg.get("voice") or default_voice,
            "audio": entry["audio"],
            "text": entry["text"],
        }

    manifest_data = {
        "title": data.get("meta", {}).get("title"),
        "version": data.get("meta", {}).get("version"),
        "total_clips": len(clips),
        "clips": clips,
    }
    manifest_path.write_text(json.dumps(manifest_data, ensure_ascii=False, indent=2), encoding="utf-8")
    return manifest_path


async def list_german_voices() -> None:
    voices = await edge_tts.list_voices()
    de_voices = [v for v in voices if v.get("Locale", "").startswith("de-")]
    for v in de_voices:
        print(f"{v['ShortName']} | {v['Gender']} | {v['Locale']}")


async def main() -> None:
    parser = argparse.ArgumentParser(description="Batch-Vertonung für story.json v2.x via edge-tts.")
    parser.add_argument("--story", default="story.json", help="Pfad zur story.json")
    parser.add_argument("--out-root", default=".", help="Basisordner für assets/audio")
    parser.add_argument("--force", action="store_true", help="Vorhandene MP3s überschreiben")
    parser.add_argument(
        "--section",
        action="append",
        choices=["chapters", "side_quests", "recipes", "locations", "ambient"],
        help="Nur bestimmte Bereiche erzeugen (mehrfach angebbar)",
    )
    parser.add_argument("--concurrency", type=int, default=3, help="Parallele Anfragen (Standard: 3)")
    parser.add_argument("--validate-only", action="store_true", help="Nur prüfen, keine MP3s erzeugen")
    parser.add_argument("--list-voices", action="store_true", help="Verfügbare deutsche edge-tts-Stimmen anzeigen")
    args = parser.parse_args()

    if args.list_voices:
        await list_german_voices()
        return

    story_path = Path(args.story)
    if not story_path.exists():
        raise FileNotFoundError(f"Datei nicht gefunden: {story_path}")

    data = json.loads(story_path.read_text(encoding="utf-8"))
    out_root = Path(args.out_root)
    sections = set(args.section) if args.section else None

    target_entries = collect_entries(data, sections=sections)
    all_entries = collect_entries(data, sections=None)
    warnings = validate_story(data, all_entries)

    print(f"Story-Version: {data.get('meta', {}).get('version', '?')} | Ziel-Clips: {len(target_entries)} / Gesamt: {len(all_entries)}")
    for w in warnings:
        print(f"[WARNUNG] {w}")

    if args.validate_only:
        print("Prüfung abgeschlossen.")
        return

    characters = data.get("characters", {})
    default_voice = data.get("meta", {}).get("default_voice", "de-DE-SeraphinaMultilingualNeural")
    semaphore = asyncio.Semaphore(args.concurrency)

    tasks = [
        synthesize_one(entry, characters, default_voice, out_root, semaphore, force=args.force)
        for entry in target_entries
    ]

    errors = 0
    for coro in asyncio.as_completed(tasks):
        try:
            clip_id, status, _ = await coro
            print(f"[{clip_id}] {status}")
        except Exception as exc:
            errors += 1
            print(f"[FEHLER] {exc}")

    manifest_path = write_manifest(data, all_entries, out_root)
    print(f"Manifest aktualisiert: {manifest_path}")
    print(f"Fertig! Fehler: {errors}")


if __name__ == "__main__":
    asyncio.run(main())
