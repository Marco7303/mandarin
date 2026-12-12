import { describe, expect, it, vi } from 'vitest';
import { levels, makeRound, numberText, roundSize, type Level } from './questions';
import { mandarinVoice } from './voice';

describe('Mandarin numbers', () => {
  it.each([
    [1, '一', 'yī'],
    [10, '十', 'shí'],
    [14, '十四', 'shí sì'],
    [40, '四十', 'sì shí'],
    [101, '一百零一', 'yī bǎi líng yī'],
    [110, '一百一十', 'yī bǎi yī shí'],
    [1_005, '一千零五', 'yī qiān líng wǔ'],
    [10_010, '一萬零一十', 'yī wàn líng yī shí'],
    [10_100, '一萬零一百', 'yī wàn líng yī bǎi'],
    [99_999, '九萬九千九百九十九', 'jiǔ wàn jiǔ qiān jiǔ bǎi jiǔ shí jiǔ'],
  ])('formats %i with Traditional numerals and pinyin', (value, chinese, pinyin) => {
    expect(numberText(value)).toEqual({ chinese, pinyin });
  });

  it.each(Object.keys(levels) as Level[])('makes playable %s rounds', level => {
    const { min, max } = levels[level];
    for (let trial = 0; trial < 50; trial++) {
      const round = makeRound(level);
      expect(round).toHaveLength(roundSize);
      expect(new Set(round.map(q => q.answer)).size).toBe(roundSize);
      for (const { answer, options } of round) {
        expect(new Set(options).size).toBe(4);
        expect(options).toContain(answer);
        expect(options.every(value => value >= min && value <= max)).toBe(true);
      }
    }
  });

  it('uses digit transpositions as distractors', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.36);
    try {
      expect(makeRound('medium').find(question => question.answer === 34)?.options).toContain(43);
    } finally {
      random.mockRestore();
    }
  });

  it('prefers a local Taiwan voice, then another local Mandarin voice', () => {
    const local = { lang: 'zh-CN', localService: true } as SpeechSynthesisVoice;
    const taiwan = { lang: 'zh-Hant-TW', localService: true } as SpeechSynthesisVoice;
    const remote = { lang: 'zh-TW', localService: false } as SpeechSynthesisVoice;
    const cantonese = { lang: 'zh-HK', localService: true } as SpeechSynthesisVoice;
    expect(mandarinVoice([remote, cantonese, local, taiwan])).toBe(taiwan);
    expect(mandarinVoice([remote, cantonese, local])).toBe(local);
    expect(mandarinVoice([remote, cantonese])).toBeUndefined();
  });
});
