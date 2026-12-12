"""Build Mori's character audio catalog from the official CNS11643 archives.

Usage: python3 scripts/import-pronunciation.py Voice.zip Properties.zip MapingTables.zip
The first argument can also be the unchanged female.zip inside Voice.zip. Requires FFmpeg.
"""

import argparse
from concurrent.futures import ThreadPoolExecutor
import io
import json
from pathlib import Path
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public/pronunciation/cns-20250113"


def tsv(archive, file):
    return [line.split("\t") for line in archive.read(file).decode("utf-8-sig").splitlines() if line]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("voice", type=Path)
    parser.add_argument("properties", type=Path)
    parser.add_argument("mappings", type=Path)
    args = parser.parse_args()

    with zipfile.ZipFile(args.voice) as archive:
        female = io.BytesIO(archive.read("female.zip")) if "female.zip" in archive.namelist() else args.voice
    with zipfile.ZipFile(args.properties) as archive:
        readings = tsv(archive, "CNS_phonetic.txt")
        pinyin = {row[0]: row[1] for row in tsv(archive, "CNS_pinyin_1.txt") if row[1]}
    with zipfile.ZipFile(args.mappings) as archive:
        # Plane 1 covers the character set used for the pilot. Derive Unicode from the same source.
        characters = {
            code: chr(int(unicode, 16)) for code, unicode, *_ in tsv(archive, "Unicode/CNS2UNICODE_Unicode BMP.txt")
            if code.startswith("1-") and 0x4E00 <= int(unicode, 16) <= 0x9FFF
        }

    OUTPUT.mkdir(parents=True, exist_ok=True)
    catalog = {}
    clips = {}
    with zipfile.ZipFile(female) as archive:
        files = set(archive.namelist())
        for code, zhuyin, *_ in readings:
            if code not in characters or zhuyin not in pinyin:
                continue
            reading = pinyin[zhuyin].replace("ü", "v")
            source = reading.removesuffix("1")
            file = next((f"F_{source}.{ext}" for ext in ("mp3", "wav") if f"F_{source}.{ext}" in files), None)
            if not file:
                continue
            key = reading if reading[-1].isdigit() else reading + "1"
            choices = catalog.setdefault(characters[code], [])
            if key not in choices:
                choices.append(key)
            clips[key] = file

        def encode(item):
            key, file = item
            subprocess.run(
                ["ffmpeg", "-v", "error", "-y", "-i", "pipe:0", "-map_metadata", "-1",
                 "-ac", "1", "-ar", "22050", "-b:a", "32k", str(OUTPUT / f"{key}.mp3")],
                input=archive.read(file), check=True,
            )

        with ThreadPoolExecutor(max_workers=4) as pool:
            list(pool.map(encode, clips.items()))

    (ROOT / "src/data/pronunciation.json").write_text(
        json.dumps(catalog, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n", encoding="utf-8"
    )
    print(f"{len(catalog)} characters, {sum(map(len, catalog.values()))} readings, {len(clips)} audio clips")


if __name__ == "__main__":
    main()
