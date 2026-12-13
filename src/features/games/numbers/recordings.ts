import type { Level } from './questions';

export const recordedNumbers: Record<Level, readonly number[]> = {
  easy: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  medium: [
    11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 30, 33, 40, 44, 50, 55,
    60, 66, 70, 77, 80, 88, 90, 99, 100,
  ],
  hard: [
    140, 561, 655, 747, 999, 3000, 4000, 5000, 6000, 6505, 6750,
    7000, 8000, 9000, 10000, 11111, 30000, 40000, 50000, 60000, 70000,
    45738, 67490, 80000, 90000,
  ],
};

export function recordingUrl(level: Level, answer: number) {
  return `/games-audio/v1/${level === 'easy' ? 'taiwan' : 'archive'}-${answer}.mp3`;
}
