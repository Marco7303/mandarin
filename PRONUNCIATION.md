# Pronunciation pilot

Status: isolated preview prepared; audio playback is not implemented.
Baseline: production release `52d4a86`.
Branch: `feature/pronunciation`.

## First implementation

1. Inspect the official Taiwan Ministry of Education dictionary archive and its
   licence. Separate isolated pronunciations from full entry narration; do not
   treat a recording of a definition as flashcard audio. Measure coverage against
   the twenty preview words and a representative imported vocabulary list.
2. Prefer complete, correctly matched Taiwanese Mandarin recordings. Match
   traditional headword and normalised pinyin, including tones. Distinguish
   ambiguous readings; never silently replace a card's pinyin or vocabulary.
3. Preserve source/version/licence metadata and required attribution. Keep original
   BY-ND recordings unchanged. Do not trim narration into word clips without
   verifying that the applicable permission allows it. Do not concatenate
   character sounds into a purported whole-word pronunciation.
4. Add a small manual speaker control beside pronunciation on revealed cards,
   word editing/details, and character reference where applicable. Playback must
   not flip a card, submit an answer or reveal a hidden answer automatically.
5. Fetch only requested recordings and cache bounded audio for offline playback.
   Reuse shared static assets across decks rather than storing duplicate blobs in
   user libraries or PostgreSQL. No synthesis model or per-play function compute
   is needed for recorded audio. Storage and bandwidth still need measuring.
6. If coverage is insufficient, evaluate general-Mandarin human recordings or an
   explicitly labelled device `zh-TW` synthesis fallback. Do not promise a Taiwan
   voice or offline synthesis on devices that do not provide one. Start with an
   honest unavailable state rather than an incorrect recording.

## Sources to inspect

- [MOE dictionary description and licence](https://language.moe.gov.tw/001/Upload/Files/site_content/M0001/respub/index.html)
- [MOE dictionary/audio downloads](https://language.moe.gov.tw/001/Upload/Files/site_content/M0001/respub/dict_concised_download.html)
- [MOE detailed usage terms](https://language.moe.gov.tw/001/Upload/Files/site_content/M0001/respub/conciseddict_10312.pdf)
- [CNS11643 government licensing](https://www.cns11643.gov.tw/pageView.jsp?ID=59)
- [audio-cmn recordings and source-specific credits](https://github.com/hugolpz/audio-cmn)
- [Device voice availability](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/getVoices)

## Validate before merging

- Taiwan Mandarin pronunciation and natural whole-word playback; compare audio
  with printed pinyin and include polyphonic characters and neutral-tone cases.
- Coverage report: exact matches, ambiguous matches, unavailable words, and any
  explicitly labelled non-Taiwan or synthetic fallbacks.
- Playback on real iOS Safari/PWA and Android Chrome/PWA, keyboard accessibility,
  missing files, network failure/retry, repeated taps, navigating away and offline
  after download. Only one recording may play at a time.
- No changes to learned status, cards, sharing payloads or account libraries.
- Public preview opens without a Vercel login; production still has no experiment.
- Record download sizes, storage requirements, bandwidth estimates and attribution.

Keep this branch unmerged until the pilot's coverage and listening experience
are accepted. Rejecting it requires no production rollback or data migration.
