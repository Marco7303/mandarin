export const sampleGroups = [
  { label: 'Easy', samples: [
    { number: 4, clips: ['taiwan', 'synthetic'] },
    { number: 7, clips: ['taiwan', 'synthetic'] },
    { number: 10, clips: ['taiwan', 'synthetic'] },
  ] },
  { label: 'Medium', samples: [
    { number: 14, clips: ['archive', 'synthetic'] },
    { number: 40, clips: ['archive', 'synthetic'] },
    { number: 99, clips: ['archive', 'synthetic'] },
  ] },
  { label: 'Hard', samples: [
    { number: 140, clips: ['archive'] },
    { number: 6_505, clips: ['archive'] },
    { number: 6_750, clips: ['archive'] },
    { number: 11_111, clips: ['archive'] },
  ] },
] as const;

export const audioSources = {
  taiwan: 'Taiwan recording',
  synthetic: 'Pre-generated voice',
  archive: 'Archive recording',
} as const;
