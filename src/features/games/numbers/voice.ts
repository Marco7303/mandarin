export function mandarinVoice(voices: SpeechSynthesisVoice[]) {
  const local = voices.filter(voice => voice.localService);
  return local.find(voice => /^(zh|cmn)(-hant)?-tw$/i.test(voice.lang))
    ?? local.find(voice => /^(?:cmn(?:-|$)|zh(?:-(?:hans|hant))?(?:-(?:cn|sg))?$)/i.test(voice.lang));
}
