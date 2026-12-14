import { CHARACTER_DATA_VERSION, CHARACTER_DETAILS_REVISION } from './character-data-version';
import { normalizePinyin } from './pinyin';

export type CharacterDetail = {
    character: string;
    meaning: string;
    pinyin?: string;
    verified: boolean;
    hint: string;
    originalMeaning: string;
    components: { character: string; roles: string[]; hint: string; meaning: string; pinyin?: string }[];
    words: { traditional: string; meaning: string }[];
    history: { type: string; era: string; url: string; source: string }[];
    hasStrokes: boolean;
};
export type CharacterStrokes = { strokes: string[]; medians: number[][][] };
export const CHARACTER_DATA_ROOT = `/character-data/${CHARACTER_DATA_VERSION}`;
export const CHARACTER_CACHE = 'mori-character-data-v1';
export function charactersIn(text: string) {
    return [...new Set([...text].filter(char => /\p{Script=Han}/u.test(char)))];
}
type CharacterAlignment = { character: string; pinyin: string }[];

/** Keep separate occurrences when the same character has different readings in a card. */
export function characterChoices(word: string, pinyin: string, alignment?: CharacterAlignment, alignmentReview?: boolean): CharacterAlignment {
    const characters = [...word].filter(char => /\p{Script=Han}/u.test(char));
    const fallback = () => charactersIn(word).map(character => ({ character, pinyin: '' }));
    if (alignmentReview || !pinyin) return fallback();

    const parsed = normalizePinyin(pinyin, characters.length, true);
    if (!parsed.valid || parsed.syllables.length !== characters.length) return fallback();

    const stored = alignment?.map(part => normalizePinyin(part.pinyin, 1, true)) ?? [];
    const useStored = alignment?.length === characters.length && stored.every((part, i) =>
        part.valid && part.syllables.length === 1 && alignment[i].character === characters[i]);
    const seen = new Set<string>();
    return characters.flatMap((character, i) => {
        const reading = useStored ? stored[i].marked : parsed.syllables[i];
        const key = character + reading;
        if (seen.has(key)) return [];
        seen.add(key);
        return [{ character, pinyin: reading }];
    });
}

export function characterShard(character: string) {
    if ([...character].length !== 1 || !/\p{Script=Han}/u.test(character)) throw new Error('Expected one Chinese character');
    return (character.codePointAt(0)! >> 8).toString(16);
}
export function characterSource(character: string) {
    return `https://www.dong-chinese.com/wiki/${encodeURIComponent(character)}`;
}

// Versioned, public reference data only. Never cache account or deck requests here.
// CacheStorage also works on the first visit before a service worker controls the page.
const requests = new Map<string, Promise<Record<string, unknown>>>();
async function loadShard<T>(kind: 'details' | 'strokes', character: string): Promise<T | null> {
    const shard = characterShard(character);
    const path = `${CHARACTER_DATA_ROOT}/${kind}/${shard}.json`;
    const url = kind === 'details' ? `${path}?v=${CHARACTER_DETAILS_REVISION}` : path;
    let pending = requests.get(url);
    if (!pending) {
        pending = (async () => {
            let cache: Cache | undefined;
            try { if (typeof caches !== 'undefined') cache = await caches.open(CHARACTER_CACHE); } catch { /* Private mode/quota: still allow online reference. */ }
            let response = await cache?.match(url);
            if (!response) {
                try { response = await fetch(url); }
                catch (error) {
                    // Keep previously downloaded details readable offline after upgrading.
                    const previous = kind === 'details' && await cache?.match(path);
                    if (!previous) throw error;
                    const data = await previous.json();
                    return data.characters as Record<string, unknown>;
                }
                if (response.status === 404) return {};
                if (!response.ok) throw new Error('Character reference unavailable');
                try { await cache?.put(url, response.clone()); } catch { /* A full cache must not break studying. */ }
            }
            const data = await response.json();
            return data.characters as Record<string, unknown>;
        })();
        requests.set(url, pending);
        // Keep memory bounded; persistent offline copies remain in CacheStorage.
        if (requests.size > 12) requests.delete(requests.keys().next().value!);
        pending.catch(() => { if (requests.get(url) === pending) requests.delete(url); });
    }
    return ((await pending)[character] as T | undefined) || null;
}
export const loadCharacter = (character: string) => loadShard<CharacterDetail>('details', character);
export const loadCharacterStrokes = (character: string) => loadShard<CharacterStrokes>('strokes', character);
