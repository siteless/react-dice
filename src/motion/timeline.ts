import { StopType } from '../plan';
import { easings, getEasedProgress } from './easing';
import { lerp } from './range';

const momentInterval = 1000 / 30;

export const getValueAt = (stops: StopType[], time: number) => {
  const next = stops.findIndex((stop) => stop.time > time);
  if (next === -1) return stops[stops.length - 1].value;
  if (next === 0) return stops[0].value;

  const from = stops[next - 1];
  const to = stops[next];
  const progress = getEasedProgress(
    from.easing ?? easings.linear,
    (time - from.time) / (to.time - from.time),
  );
  return from.value.map((value, axis) => lerp(value, to.value[axis], progress));
};

export const getHasSameValue = (stop: StopType, other: StopType) =>
  stop.value.every((value, axis) => value === other.value[axis]);

export const getSampleTimes = ({
  duration,
  interval,
}: {
  duration: number;
  interval: number;
}) => {
  const times: number[] = [];
  const intervalCount = Math.ceil(duration / interval);
  for (let index = 0; index < intervalCount; index++) {
    times.push(index * interval);
  }
  return [...times, duration];
};

export const getBallMoments = (motion: StopType[], duration: number) => {
  const balls = getSampleTimes({ duration, interval: momentInterval }).map(
    (time) => {
      const [x, y, scale] = getValueAt(motion, time);
      return { time, x, y, scale };
    },
  );
  return balls.map((ball, index) => {
    const before = balls[Math.max(index - 1, 0)];
    const after = balls[Math.min(index + 1, balls.length - 1)];
    const elapsed = after.time - before.time;
    return {
      ...ball,
      velocity: {
        x: (after.x - before.x) / elapsed,
        y: (after.y - before.y) / elapsed,
      },
    };
  });
};

const getStrayIndex = (stops: StopType[], tolerance: number[]) => {
  const first = stops[0];
  const last = stops[stops.length - 1];
  let strayIndex = 0;
  let largestError = 1;
  stops.slice(0, -1).forEach(({ time, value }, index) => {
    const progress = (time - first.time) / (last.time - first.time);
    value.forEach((actual, axis) => {
      const straight = lerp(first.value[axis], last.value[axis], progress);
      const error = Math.abs(actual - straight) / tolerance[axis];
      if (error > largestError) {
        strayIndex = index;
        largestError = error;
      }
    });
  });
  return strayIndex;
};

export const getSimplifiedStops = (
  stops: StopType[],
  tolerance: number[],
): StopType[] => {
  const strayIndex = getStrayIndex(stops, tolerance);
  if (!strayIndex) return [stops[0], stops[stops.length - 1]];

  const beforeStray = stops.slice(0, strayIndex + 1);
  const fromStray = stops.slice(strayIndex);
  return [
    ...getSimplifiedStops(beforeStray, tolerance).slice(0, -1),
    ...getSimplifiedStops(fromStray, tolerance),
  ];
};
