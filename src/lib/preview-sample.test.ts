import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { addPronunciationExamples, createPreviewSample, samplePreviewFor, needsPreviewSample } from './preview-sample';
import { CHARACTER_DATA_VERSION } from './character-data-version';
import { writingCharacters } from './writing';

describe('preview sample library', () => {
    it('only enables approved experiment previews, never production or unrelated branches', () => {
        expect(samplePreviewFor('preview', 'feature/writing-practice')).toBe('writing');
        expect(samplePreviewFor('preview', 'feature/pronunciation')).toBe('pronunciation');
        for (const branch of ['feature/writing-practice', 'feature/pronunciation']) {
            for (const env of ['production', 'development', undefined]) expect(samplePreviewFor(env, branch)).toBeUndefined();
        }
        expect(samplePreviewFor('preview', 'feature/unrelated')).toBeUndefined();
        expect(samplePreviewFor('preview', 'main')).toBeUndefined();
        expect(samplePreviewFor('preview')).toBeUndefined();
    });
    it('only fills empty guest libraries, including previously saved empty libraries', () => {
        expect(needsPreviewSample(true, 'guest', 0, 0)).toBe(true);
        expect(needsPreviewSample(false, 'guest', 0, 0)).toBe(false);
        expect(needsPreviewSample(true, 'account-user', 0, 0)).toBe(false);
        expect(needsPreviewSample(true, 'guest', 1, 0)).toBe(false);
        expect(needsPreviewSample(true, 'guest', 0, 1)).toBe(false);
    });
    it('inserts the examples after card three without replacing the existing cards', () => {
        const { entries } = createPreviewSample();
        const next = addPronunciationExamples(entries);
        expect(next.slice(0, 3)).toEqual(entries.slice(0, 3));
        expect(next.slice(3, 6).map(entry => entry.traditional)).toEqual(['銀行', '我今天想喝珍珠奶茶。', '龘']);
        expect(next.slice(6)).toEqual(entries.slice(3));
        expect(addPronunciationExamples(next)).toEqual(next);
    });
    it('provides twenty complete words with stroke data for every character', () => {
        const sample = createPreviewSample();
        expect(sample.entries).toHaveLength(20);
        expect(new Set(sample.entries.map(entry => entry.id)).size).toBe(20);
        expect(sample.set.folderId).toBe(sample.folder.id);
        for (const entry of sample.entries) {
            expect(entry.setId).toBe(sample.set.id);
            expect(entry.english).toBeTruthy(); expect(entry.pinyin).toBeTruthy();
            for (const char of writingCharacters(entry.traditional)) {
                const shard = (char.codePointAt(0)! >> 8).toString(16);
                const data = JSON.parse(readFileSync(`public/character-data/${CHARACTER_DATA_VERSION}/strokes/${shard}.json`, 'utf8'));
                expect(data.characters[char]?.medians.length).toBeGreaterThan(0);
            }
        }
    });
});
