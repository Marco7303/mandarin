export function mandarinVoice(voices: SpeechSynthesisVoice[]) {
  const local = voices.filter(voice => voice.localService);
  return local.find(voice => /^(zh|cmn)(-hant)?-tw$/i.test(voice.lang))
    ?? local.find(voice => /^(?:cmn(?:-|$)|zh(?:-(?:hans|hant))?(?:-(?:cn|sg))?$)/i.test(voice.lang));
}

export function getLocalMandarinVoice() {
  return typeof SpeechSynthesisUtterance === 'undefined'
    ? undefined
    : mandarinVoice(window.speechSynthesis?.getVoices() ?? []);
}

export function subscribeToVoices(onChange: () => void) {
  const speech = window.speechSynthesis;
  speech?.addEventListener('voiceschanged', onChange);
  return () => speech?.removeEventListener('voiceschanged', onChange);
}
