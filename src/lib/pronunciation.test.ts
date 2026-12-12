import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import recordings from '@/data/pronunciation.json';
import { createPreviewSample } from './preview-sample';
import { matchRecording, readingsFor, selectMandarinVoice, wordPronunciation } from './pronunciation';

describe('pronunciation sources', () => {
    it('covers the preview vocabulary without a device voice', () => {
        for (const entry of createPreviewSample().entries) {
            const clip = matchRecording(entry.traditional, entry.pinyin);
            expect(clip, entry.traditional).toBeDefined();
            expect(existsSync(`public${clip!.file}`)).toBe(true);
        }
    });

    it('keeps alternate readings separate and never substitutes a different tone', () => {
        expect(readingsFor('行').map(reading => reading.pinyin)).toEqual(expect.arrayContaining(['háng', 'xíng']));
        expect(matchRecording('行', 'hang2')?.file).toMatch(/\/hang2\.mp3$/);
        expect(matchRecording('行', 'xi\u0301ng')?.file).toMatch(/\/xing2\.mp3$/);
        expect(wordPronunciation('行', 'xǐng')).toBeUndefined();
        expect(matchRecording('綠', 'lu:4')?.file).toMatch(/\/lv4\.mp3$/);
    });

    it('matches whole words and neutral tones exactly, otherwise labels synthesis separately', () => {
        expect(matchRecording('謝謝', 'xie4 xie0')?.region).toBe('Mandarin');
        expect(matchRecording('謝謝', 'xièxiè')).toBeUndefined();
        expect(wordPronunciation('銀行', 'yín háng')).toEqual({ kind: 'device', text: '銀行' });
        expect(matchRecording('银行', 'yín háng')).toBeUndefined();
        expect(readingsFor('toString')).toEqual([]);
    });

    it('has a local file for every indexed syllable', () => {
        for (const key of new Set(Object.values(recordings).flat())) {
            expect(existsSync(`public/pronunciation/cns-20250113/${key}.mp3`), key).toBe(true);
        }
    });

    it('prefers local Taiwan voices and excludes Cantonese, unrelated and remote voices', () => {
        const voice = (lang: string, localService = true) => ({ lang, localService }) as SpeechSynthesisVoice;
        const cn = voice('zh-CN');
        const tw = voice('zh-Hant-TW');
        const excluded = [voice('en'), voice('zh-HK'), voice('yue-Hant-HK'), voice('zh-TW', false)];
        expect(selectMandarinVoice([...excluded, cn, tw])).toBe(tw);
        expect(selectMandarinVoice([...excluded, cn])).toBe(cn);
        expect(selectMandarinVoice(excluded)).toBeUndefined();
    });
});
