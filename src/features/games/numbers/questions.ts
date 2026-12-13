import { recordedNumbers } from './recordings';

export const levels = {
  easy: { label: 'Easy', min: 0, max: 10 },
  medium: { label: 'Medium', min: 1, max: 100 },
  hard: { label: 'Hard', min: 101, max: 99_999 },
} as const;

export type Level = keyof typeof levels;
export type Question = { answer: number; options: number[] };
const standardRoundSize = 10;

export function roundSize(level: Level) {
  return level === 'easy' ? recordedNumbers.easy.length : standardRoundSize;
}

const digits = [
  ['零', 'líng'], ['一', 'yī'], ['二', 'èr'], ['三', 'sān'], ['四', 'sì'],
  ['五', 'wǔ'], ['六', 'liù'], ['七', 'qī'], ['八', 'bā'], ['九', 'jiǔ'],
] as const;
const places = [['', ''], ['十', 'shí'], ['百', 'bǎi'], ['千', 'qiān'], ['萬', 'wàn']] as const;

export function numberText(value: number) {
  if (value === 0) return { chinese: digits[0][0], pinyin: digits[0][1] };
  const parts: (readonly [string, string])[] = [];
  let pendingZero = false;
  for (let place = places.length - 1; place >= 0; place--) {
    const digit = Math.floor(value / 10 ** place) % 10;
    if (digit === 0) {
      pendingZero ||= parts.length > 0;
      continue;
    }
    if (pendingZero) parts.push(digits[0]);
    pendingZero = false;
    if (!(place === 1 && digit === 1 && parts.length === 0)) parts.push(digits[digit]);
    if (place > 0) parts.push(places[place]);
  }
  return {
    chinese: parts.map(([chinese]) => chinese).join(''),
    pinyin: parts.map(([, pinyin]) => pinyin).join(' '),
  };
}

function shuffled<T>(items: readonly T[]) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function sample(min: number, max: number, count: number) {
  const selected = new Set<number>();
  // Sampling without replacement takes at most one draw per answer.
  for (let next = max - count + 1; next <= max; next++) {
    const draw = min + Math.floor(Math.random() * (next - min + 1));
    selected.add(selected.has(draw) ? next : draw);
  }
  return [...selected];
}

function makeQuestion(answer: number, level: Level): Question {
  const { min, max } = levels[level];
  const inRange = (value: number) => value >= min && value <= max && value !== answer;
  const numeral = String(answer);
  const transpositions = Array.from({ length: numeral.length - 1 }, (_, index) => Number(
    numeral.slice(0, index) + numeral[index + 1] + numeral[index] + numeral.slice(index + 2),
  ));
  const placeChanges = Array.from({ length: numeral.length }, (_, index) => 10 ** index)
    .flatMap(place => [answer - place, answer + place]);
  const nearby = [answer - 2, answer + 2, answer - 3, answer + 3, answer - 4, answer + 4];
  const candidates = [
    ...shuffled(transpositions.filter(inRange)),
    ...shuffled([answer * 10, Math.floor(answer / 10), ...placeChanges].filter(inRange)),
    ...shuffled(nearby.filter(inRange)),
  ];
  const options = [...new Set(candidates)].slice(0, 3);
  return { answer, options: shuffled([answer, ...options]) };
}

export function makeRound(level: Level, listening = false): Question[] {
  const { min, max } = levels[level];
  let answers: readonly number[];
  if (level === 'easy') {
    answers = recordedNumbers.easy;
  } else if (listening) {
    const pool = recordedNumbers[level];
    answers = level === 'hard'
      ? [
          ...shuffled(pool.filter(value => value < 1_000)).slice(0, 3),
          ...shuffled(pool.filter(value => value >= 1_000 && value < 10_000)).slice(0, 3),
          ...shuffled(pool.filter(value => value >= 10_000)).slice(0, 4),
        ]
      : shuffled(pool).slice(0, standardRoundSize);
  } else {
    answers = level === 'hard'
      ? [...sample(min, 999, 3), ...sample(1_000, 9_999, 3), ...sample(10_000, max, 4)]
      : sample(min, max, standardRoundSize);
  }
  return shuffled(answers).map(answer => makeQuestion(answer, level));
}
