export type DiceValue = 1 | 2 | 3 | 4 | 5 | 6;

export const pips = ['a', 'b', 'c', 'd', 'e', 'f'] as const;

export type PipsType = (typeof pips)[number];

export const dicePoseTransitions: Record<
  DiceValue,
  Record<DiceValue, Partial<Record<PipsType, PipsType | PipsType[]>>>
> = {
  '1': {
    '1': {
      a: 'a',
    },
    '2': {
      a: ['a', 'b'],
    },
    '3': {
      a: ['a', 'b', 'c'],
    },
    '4': {
      a: ['a', 'b', 'c', 'd'],
    },
    '5': {
      a: ['a', 'b', 'c', 'd', 'e'],
    },
    '6': {
      a: ['a', 'b', 'c', 'd', 'e', 'f'],
    },
  },
  '2': {
    '1': {
      a: 'a',
      b: 'a',
    },
    '2': {
      a: 'b',
      b: 'a',
    },
    '3': {
      a: 'c',
      b: ['a', 'b'],
    },
    '4': {
      a: ['b', 'c'],
      b: ['a', 'd'],
    },
    '5': {
      a: ['c', 'd'],
      b: ['a', 'b', 'e'],
    },
    '6': {
      a: ['d', 'e', 'f'],
      b: ['a', 'b', 'c'],
    },
  },
  '3': {
    '1': {
      a: 'a',
      b: 'a',
      c: 'a',
    },
    '2': {
      a: 'b',
      b: 'b',
      c: 'a',
    },
    '3': {
      a: 'c',
      b: 'b',
      c: 'a',
    },
    '4': {
      a: 'd',
      b: 'c',
      c: ['a', 'b'],
    },
    '5': {
      a: ['c', 'e'],
      b: 'd',
      c: ['a', 'b'],
    },
    '6': {
      a: ['c', 'e'],
      b: 'd',
      c: ['a', 'b', 'f'],
    },
  },
  '4': {
    '1': {
      a: 'a',
      b: 'a',
      c: 'a',
      d: 'a',
    },
    '2': {
      a: 'a',
      b: 'b',
      c: 'b',
      d: 'a',
    },
    '3': {
      a: 'c',
      b: 'b',
      c: 'a',
      d: 'a',
    },
    '4': {
      a: 'd',
      b: 'c',
      c: 'b',
      d: 'a',
    },
    '5': {
      a: ['d', 'e'],
      b: 'c',
      c: 'b',
      d: 'a',
    },
    '6': {
      a: ['d', 'e', 'f'],
      b: 'c',
      c: 'b',
      d: 'a',
    },
  },
  '5': {
    '1': {
      a: 'a',
      b: 'a',
      c: 'a',
      d: 'a',
      e: 'a',
    },
    '2': {
      a: 'b',
      b: 'a',
      c: 'a',
      d: 'a',
      e: 'a',
    },
    '3': {
      a: 'c',
      b: 'b',
      c: 'a',
      d: 'a',
      e: 'a',
    },
    '4': {
      a: 'd',
      b: 'c',
      c: 'b',
      d: 'a',
      e: 'a',
    },
    '5': {
      a: 'e',
      b: 'd',
      c: 'c',
      d: 'b',
      e: 'a',
    },
    '6': {
      a: 'f',
      b: 'e',
      c: 'd',
      d: 'c',
      e: ['a', 'b'],
    },
  },
  '6': {
    '1': {
      a: 'a',
      b: 'a',
      c: 'a',
      d: 'a',
      e: 'a',
      f: 'a',
    },
    '2': {
      a: 'b',
      b: 'a',
      c: 'a',
      d: 'b',
      e: 'b',
      f: 'a',
    },
    '3': {
      a: 'c',
      b: 'b',
      c: 'a',
      d: 'c',
      e: 'b',
      f: 'a',
    },
    '4': {
      a: 'd',
      b: 'c',
      c: 'b',
      d: 'a',
      e: 'b',
      f: 'd',
    },
    '5': {
      a: 'e',
      b: 'd',
      c: 'c',
      d: 'b',
      e: 'a',
      f: 'a',
    },
    '6': {
      a: 'f',
      b: 'e',
      c: 'd',
      d: 'c',
      e: 'b',
      f: 'a',
    },
  },
};

export type PositionType = {
  x: number;
  y: number;
};

export type DicePosesType = {
  [K in DiceValue]: {
    [P in PipsType]?: PositionType;
  };
};

export const dicePoses: DicePosesType = {
  '1': {
    a: {
      x: 0.5,
      y: 0.5,
    },
  },
  '2': {
    a: {
      x: 0.3,
      y: 0.3,
    },
    b: {
      x: 0.7,
      y: 0.7,
    },
  },
  '3': {
    a: {
      x: 0.25,
      y: 0.25,
    },
    b: {
      x: 0.5,
      y: 0.5,
    },
    c: {
      x: 0.75,
      y: 0.75,
    },
  },
  '4': {
    a: {
      x: 0.25,
      y: 0.25,
    },
    b: {
      x: 0.75,
      y: 0.25,
    },
    c: {
      x: 0.25,
      y: 0.75,
    },
    d: {
      x: 0.75,
      y: 0.75,
    },
  },
  '5': {
    a: {
      x: 0.25,
      y: 0.25,
    },
    b: {
      x: 0.75,
      y: 0.25,
    },
    c: {
      x: 0.25,
      y: 0.75,
    },
    d: {
      x: 0.75,
      y: 0.75,
    },
    e: {
      x: 0.5,
      y: 0.5,
    },
  },
  '6': {
    a: {
      x: 0.25,
      y: 0.25,
    },
    b: {
      x: 0.75,
      y: 0.25,
    },
    c: {
      x: 0.25,
      y: 0.75,
    },
    d: {
      x: 0.75,
      y: 0.75,
    },
    e: {
      x: 0.25,
      y: 0.5,
    },
    f: {
      x: 0.75,
      y: 0.5,
    },
  },
};

export const numberToDiceValue = (value: number) => {
  if (value < 1) return 1;
  if (value > 6) return 6;
  return value as DiceValue;
};

export const defaultDiceSize = 66;
export const defaultPipSize = 12;

export const pipAnimationDuration = 240;
export const pipTailAnimationDelay = Math.round(pipAnimationDuration / 6);

export const totalAnimationDuration =
  pipAnimationDuration + pipTailAnimationDelay;

export const defaultGetNextValue = () =>
  (Math.floor(Math.random() * 6) + 1) as DiceValue;

export const getDifferentValue = (value: DiceValue) => {
  let differentValue: DiceValue;
  do {
    differentValue = defaultGetNextValue();
  } while (differentValue === value);
  return differentValue;
};

export const getRollCount = () => Math.floor(Math.random() * 3) + 5; // 4 to 6 rolls

export const getRollValues = ({
  startValue,
  endValue,
  rollCount,
}: {
  startValue: DiceValue;
  endValue: DiceValue;
  rollCount: number;
}): DiceValue[] => {
  const rolls: DiceValue[] = [startValue];

  // Generate rolls, ensuring each is different from the previous
  while (rolls.length < rollCount - 1) {
    rolls.push(getDifferentValue(rolls[rolls.length - 1]));
  }

  // Ensure the second-to-last roll is different from endValue
  if (rolls[rolls.length - 1] === endValue) {
    rolls.push(getDifferentValue(endValue));
  }

  // Add the endValue as the last roll
  rolls.push(endValue);

  return rolls;
};
