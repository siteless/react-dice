import { BallType, StopType } from '../plan';
import { EasingType } from './easing';

const positionDecimals = 2;
const scaleDecimals = 4;
const slopeDecimals = 3;
const steepestSlope = 6;
const linearSlack = 0.02;
const shortestLength = 1e-6;
const speckRadius = 0.25;

const getRounded = (value: number, decimals: number) =>
  Number(value.toFixed(decimals));

export const getBallValue = ({ x, y, scale }: BallType) => [
  getRounded(x, positionDecimals),
  getRounded(y, positionDecimals),
  getRounded(scale, scaleDecimals),
];

const getEasing = (startSlope: number, endSlope: number): EasingType => [
  0.3333,
  getRounded(startSlope / 3, slopeDecimals),
  0.6667,
  getRounded(1 - endSlope / 3, slopeDecimals),
];

const getProgress = (share: number, startSlope: number, endSlope: number) => {
  const square = share * share;
  const cube = square * share;
  return (
    (cube - 2 * square + share) * startSlope +
    (3 * square - 2 * cube) +
    (cube - square) * endSlope
  );
};

export const getFittedStops = ({
  times,
  balls,
  radius,
  tolerance,
}: {
  times: number[];
  balls: BallType[];
  radius: number;
  tolerance: number;
}): StopType[] => {
  const final = balls.length - 1;

  const getSlopes = (first: number, last: number) => {
    const start = balls[first];
    const end = balls[last];
    const x = end.x - start.x;
    const y = end.y - start.y;
    const growth = (end.scale - start.scale) * radius;
    const squaredLength = x ** 2 + y ** 2 + growth ** 2;
    const duration = times[last] - times[first];

    const getSlope = (from: number, to: number) => {
      if (squaredLength < shortestLength) return 1;
      const along =
        (balls[to].x - balls[from].x) * x +
        (balls[to].y - balls[from].y) * y +
        (balls[to].scale - balls[from].scale) * radius * growth;
      const slope =
        (along / squaredLength) * (duration / (times[to] - times[from]));
      return Math.min(Math.max(slope, -steepestSlope), steepestSlope);
    };
    return {
      startSlope: getSlope(first, first + 1),
      endSlope: getSlope(last - 1, last),
    };
  };

  const getDoesFit = (first: number, last: number) => {
    const { startSlope, endSlope } = getSlopes(first, last);
    const start = balls[first];
    const end = balls[last];
    const duration = times[last] - times[first];
    for (let index = first + 1; index < last; index++) {
      const share = (times[index] - times[first]) / duration;
      const progress = getProgress(share, startSlope, endSlope);
      const { x, y, scale } = balls[index];
      const fittedScale = start.scale + (end.scale - start.scale) * progress;
      if (fittedScale < 0) return false;

      const drawnRadius = radius * Math.abs(scale);
      const fittedRadius = radius * fittedScale;
      const radiusError = Math.abs(drawnRadius - fittedRadius);
      if (Math.max(drawnRadius, fittedRadius) <= speckRadius) continue;
      if (
        Math.min(drawnRadius, fittedRadius) <= speckRadius &&
        radiusError > speckRadius
      )
        return false;

      const positionError = Math.hypot(
        x - start.x - (end.x - start.x) * progress,
        y - start.y - (end.y - start.y) * progress,
      );
      if (positionError + radiusError > tolerance) return false;
    }
    return true;
  };

  const getFarthest = (first: number) => {
    let farthest = first + 1;
    let reach = 2;
    while (first + reach <= final && getDoesFit(first, first + reach)) {
      farthest = first + reach;
      reach *= 2;
    }
    let tooFar = Math.min(first + reach, final + 1);
    while (tooFar - farthest > 1) {
      const middle = Math.floor((farthest + tooFar) / 2);
      if (getDoesFit(first, middle)) farthest = middle;
      else tooFar = middle;
    }
    return farthest;
  };

  const stops: StopType[] = [];
  let first = 0;
  while (first < final) {
    const last = getFarthest(first);
    const { startSlope, endSlope } = getSlopes(first, last);
    const isLinear =
      Math.abs(startSlope - 1) < linearSlack &&
      Math.abs(endSlope - 1) < linearSlack;
    stops.push({
      time: times[first],
      value: getBallValue(balls[first]),
      easing: isLinear ? undefined : getEasing(startSlope, endSlope),
    });
    first = last;
  }
  stops.push({ time: times[final], value: getBallValue(balls[final]) });
  return stops;
};
