import { PositionType } from '../dicePoses';
import { getRandomBetween } from './random';
import { RangeType } from './range';

export type LegType = {
  start: number;
  duration: number;
  from: PositionType;
  control: PositionType;
  to: PositionType;
  getProgress: (phase: number) => number;
  buds: boolean;
  joins: boolean;
};

const durationShare: RangeType = { low: 0.88, high: 1 };
const bow: RangeType = { low: 0.12, high: 0.34 };
const damping: RangeType = { low: 3.6, high: 4.6 };
const frequency: RangeType = { low: 4.6, high: 5.8 };

export const getDistance = (first: PositionType, second: PositionType) =>
  Math.hypot(first.x - second.x, first.y - second.y);

export const getRandomDuration = (
  random: () => number,
  longestDuration: number,
) => longestDuration * getRandomBetween(random, durationShare);

export const getRandomBow = (random: () => number) =>
  getRandomBetween(random, bow) * (random() < 0.5 ? -1 : 1);

export const getBowedControl = ({
  from,
  to,
  bow,
}: {
  from: PositionType;
  to: PositionType;
  bow: number;
}): PositionType => ({
  x: (from.x + to.x) / 2 - (to.y - from.y) * bow,
  y: (from.y + to.y) / 2 + (to.x - from.x) * bow,
});

export const makeSpring = ({
  damping,
  frequency,
}: {
  damping: number;
  frequency: number;
}) => {
  const getSway = (phase: number) =>
    1 -
    Math.exp(-damping * phase) *
      (Math.cos(frequency * phase) +
        (damping / frequency) * Math.sin(frequency * phase));
  const missedDistance = 1 - getSway(1);

  return (phase: number) => {
    if (phase <= 0) return 0;
    if (phase >= 1) return 1;
    return getSway(phase) + missedDistance * phase ** 4;
  };
};

export const makeRandomSpring = (random: () => number) =>
  makeSpring({
    damping: getRandomBetween(random, damping),
    frequency: getRandomBetween(random, frequency),
  });

const getCurveValue = (
  from: number,
  control: number,
  to: number,
  progress: number,
) => {
  const along = Math.min(progress, 1);
  const beyond = Math.max(progress - 1, 0);
  return (
    (1 - along) ** 2 * from +
    2 * (1 - along) * along * control +
    along ** 2 * to +
    beyond * 2 * (to - control)
  );
};

export const getLegPosition = (
  { from, control, to }: LegType,
  progress: number,
): PositionType => ({
  x: getCurveValue(from.x, control.x, to.x, progress),
  y: getCurveValue(from.y, control.y, to.y, progress),
});
