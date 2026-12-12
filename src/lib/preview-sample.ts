import { makeEntry, type Entry } from './core';

// Explicitly limited to approved experiment branches. A database outage must never seed an
// account library or make the live app appear to have lost its vocabulary.
export type SamplePreview = 'writing' | 'pronunciation';

export function samplePreviewFor(environment?: string, branch?: string): SamplePreview | undefined {
    if (environment !== 'preview') return;
    if (branch === 'feature/writing-practice') return 'writing';
    if (branch === 'feature/pronunciation') return 'pronunciation';
}

export const previewSampleSetId = 'writing-preview-sample';
export function needsPreviewSample(enabled: boolean, owner: string, setCount: number, entryCount: number) {
    return enabled && owner === 'guest' && setCount === 0 && entryCount === 0;
}
export function createPreviewSample() {
    const folderId = 'writing-preview-folder';
    const setId = previewSampleSetId;
    const words = [
        ['一', 'yī', 'one'], ['二', 'èr', 'two'], ['三', 'sān', 'three'], ['十', 'shí', 'ten'],
        ['人', 'rén', 'person'], ['口', 'kǒu', 'mouth'], ['大', 'dà', 'big'], ['小', 'xiǎo', 'small'],
        ['上', 'shàng', 'up; above'], ['下', 'xià', 'down; below'], ['中', 'zhōng', 'middle'], ['山', 'shān', 'mountain'],
        ['木', 'mù', 'wood; tree'], ['水', 'shuǐ', 'water'], ['火', 'huǒ', 'fire'], ['日', 'rì', 'sun; day'],
        ['月', 'yuè', 'moon; month'], ['你', 'nǐ', 'you'], ['你好', 'nǐ hǎo', 'hello'], ['謝謝', 'xièxie', 'thank you'],
    ];
    return {
        folder: { id: folderId, name: 'Preview samples' },
        set: { id: setId, folderId, name: 'Mandarin · sample set' },
        entries: words.map(([traditional, pinyin, english], i) => makeEntry({ id: `${setId}-${i + 1}`, traditional, pinyin, english }, setId)),
    };
}

export function addPronunciationExamples(entries: Entry[]): Entry[] {
    const setId = previewSampleSetId;
    const examples = [
        { id: 'bank', traditional: '銀行', pinyin: 'yín háng', english: 'bank' },
        { id: 'sentence', traditional: '我今天想喝珍珠奶茶。', pinyin: 'Wǒ jīntiān xiǎng hē zhēnzhū nǎichá.', english: 'I feel like having bubble tea today.' },
        { id: 'missing', traditional: '龘', pinyin: 'dá', english: 'dragons in flight' },
    ].map(example => ({ ...example, id: `${setId}-pronunciation-${example.id}` }));

    const ids = new Set(entries.map(entry => entry.id));
    const third = entries.findIndex(entry => entry.id === `${setId}-3` && entry.setId === setId);
    const insertAt = third < 0 ? entries.length : third + 1;
    return [
        ...entries.slice(0, insertAt),
        ...examples.filter(example => !ids.has(example.id)).map(example => makeEntry(example, setId)),
        ...entries.slice(insertAt),
    ];
}
