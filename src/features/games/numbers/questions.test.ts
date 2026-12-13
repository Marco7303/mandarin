import { describe, expect, it, vi } from 'vitest';
import { levels, makeRound, numberText, roundSize, type Level } from './questions';
import { existsSync } from 'node:fs';
import { recordedNumbers, recordingUrl } from './recordings';

describe('Mandarin numbers', () => {
  it.each([
    [0, '零', 'líng'],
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
      expect(round).toHaveLength(roundSize(level));
      expect(new Set(round.map(q => q.answer)).size).toBe(roundSize(level));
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

  it.each(Object.keys(levels) as Level[])('only chooses recorded answers for %s listening rounds', level => {
    const pool = recordedNumbers[level];
    for (const value of pool) {
      expect(value).toBeGreaterThanOrEqual(levels[level].min);
      expect(value).toBeLessThanOrEqual(levels[level].max);
      expect(existsSync(`public${recordingUrl(level, value)}`)).toBe(true);
    }
    const round = makeRound(level, true);
    const answers = new Set(round.map(question => question.answer));
    expect(answers.size).toBe(roundSize(level));
    expect([...answers].every(answer => pool.includes(answer))).toBe(true);
    if (level === 'easy') expect(answers).toContain(0);
    if (level === 'hard') {
      expect([...answers].filter(value => value < 1_000)).toHaveLength(3);
      expect([...answers].filter(value => value >= 10_000)).toHaveLength(4);
    }
  });
});
