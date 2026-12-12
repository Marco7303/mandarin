import characterReadings from '@/data/pronunciation.json';
import { markSyllable, normalizePinyin } from './pinyin';

type Recording = { pinyin: string; file: string; region: 'Taiwan' | 'Mandarin' };

export const pronunciationCredits = '/pronunciation/credits.html';
const catalog: Record<string, string[]> = characterReadings;
const wordClips: Record<string, Recording> = {
    你好: { pinyin: 'nǐ hǎo', file: '/pronunciation/words-v1/nihao.mp3', region: 'Mandarin' },
    謝謝: { pinyin: 'xiè xie', file: '/pronunciation/words-v1/xiexie.mp3', region: 'Mandarin' },
};

function syllableFile(key: string) {
    return `/pronunciation/cns-20250113/${key}.mp3`;
}

export function readingsFor(character: string): Recording[] {
    if (!Object.hasOwn(catalog, character)) return [];
    return catalog[character].map(key => ({
        pinyin: markSyllable(key.slice(0, -1).replaceAll('v', 'ü'), Number(key.at(-1))),
        file: syllableFile(key),
        region: 'Taiwan',
    }));
}

export function matchRecording(traditional: string, pinyin: string): Recording | undefined {
    const text = traditional.trim().normalize('NFC');
    const length = [...text].length;
    const reading = normalizePinyin(pinyin, length);
    if (!reading.valid || reading.syllables.length !== length) return;
    const key = reading.numbered.replaceAll('ü', 'v');
    if (Object.hasOwn(catalog, text) && catalog[text].includes(key)) {
        return { pinyin: reading.marked, file: syllableFile(key), region: 'Taiwan' };
    }
    if (!Object.hasOwn(wordClips, text)) return;
    const clip = wordClips[text];
    if (normalizePinyin(clip.pinyin, length).numbered === reading.numbered) return clip;
}

export function selectMandarinVoice(voices: SpeechSynthesisVoice[]) {
    const local = voices.filter(voice => voice.localService);
    return local.find(voice => /^(?:zh(?:-hant)?|cmn)-tw$/i.test(voice.lang))
        ?? local.find(voice => /^(?:zh|cmn)(?:-(?:hans|hant|cn|sg)(?:-(?:cn|sg))?)?$/i.test(voice.lang));
}

export type PronunciationSource =
    | { kind: 'recording'; file: string; region: Recording['region'] }
    | { kind: 'device'; text: string };

export function wordPronunciation(traditional: string, pinyin: string): PronunciationSource | undefined {
    const clip = matchRecording(traditional, pinyin);
    if (clip) return { kind: 'recording', file: clip.file, region: clip.region };
    // A device voice chooses its own reading. An isolated character gives it no context.
    const text = traditional.trim();
    if ([...text].filter(char => /\p{Script=Han}/u.test(char)).length > 1) return { kind: 'device', text };
}
