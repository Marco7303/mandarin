# Pronunciation preview

The flashcard Listen button appears after reveal. The word editor offers the
same control, and Character details shows the available readings for the
selected character above stroke order. The writing session stays focused on
writing. Audio never starts automatically.

## Coverage and source selection

- Taiwan's CNS11643 dataset provides 1,257 distinct audio clips mapped to 5,393
  traditional characters and 6,948 character–reading pairs. The mapping uses
  the source's character codes, Bopomofo readings and Hanyu Pinyin tables.
  Flashcard matches require the same headword and normalized pinyin with tones.
- The original 20 preview cards and all 55 cards from the supplied Unit 1 workbook have an
  exact recording. The two preview phrases, 你好 and 謝謝, use complete Mandarin
  recordings from Lingua Libre and Shtooka, respectively, with their own
  attribution. 謝謝 is a Beijing recording. The other preview cards use the
  Taiwan character recordings.
- Other multi-character words can use a locally installed Mandarin device
  voice. Mori requests a Taiwan Mandarin voice first, then another local
  Mandarin voice. Device speech uses the Chinese text, so the rendered reading
  may differ from the card's pinyin. Without a supported local voice, the
  control explains how to enable one. Unmatched single-character readings are
  available only when a corresponding recording is listed in Character details.
- The Taiwanese Ministry of Education concise dictionary offers isolated
  single-character audio but its whole-entry recordings include definitions.
  The pilot uses CNS11643 for character audio and keeps whole words intact.

Sources, licence links and MP3 conversion details are in
[the audio credits](public/pronunciation/credits.html). To regenerate character
assets, run `scripts/import-pronunciation.py` with the official Voice.zip
(2025-01-13), Properties.zip and MapingTables.zip. Python 3.9+ and FFmpeg are
required for import only.

## Try the preview examples

Open Mandarin · sample set and study in Original order. The three examples
follow 一, 二 and 三. 銀行 and 我今天想喝珍珠奶茶。 use a local device voice.
龘 shows the unavailable state. The original 你好 and 謝謝 cards still use
recorded audio. Existing preview sample sets get these examples once.

## Runtime and validation

The bundled audio totals about 5.5 MB across all clips and loads on demand.
Vercel serves static files. A service worker retains up to 48 recent clips for
offline playback, including media byte ranges. Device speech stays local.
Playback stops when its card or character closes or another clip starts.
There are no API, database, user-data or study-progress changes.

The pilot is isolated to `feature/pronunciation`. Validate the Taiwan voice and
tone quality by ear, and check playback on physical iOS and Android devices
before merging to production.
