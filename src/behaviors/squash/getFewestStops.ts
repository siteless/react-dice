import { EasingType, getEasedProgress } from '../../motion/easing';
import { lerp } from '../../motion/range';
import { StopType } from '../../plan';
import { recordedKeyframeCount } from './recording';

const tolerancePerRadius = 0.1;

const easingOptions: (EasingType | undefined)[] = [
  undefined,
  [0.2, 0.6, 0.8, 1],
  [0.2, 0.6, 0.4, 1],
  [0, 0, 0.8, 1],
];

const getProgressBySpan = (easing?: EasingType) => {
  const progressBySpan: number[][] = [];
  for (let span = 0; span < recordedKeyframeCount; span++) {
    const progress: number[] = [];
    for (let step = 0; step < span; step++) {
      const share = step / span;
      progress.push(easing ? getEasedProgress(easing, share) : share);
    }
    progressBySpan.push(progress);
  }
  return progressBySpan;
};

const spanningEasings = easingOptions.map((easing) => ({
  easing,
  progressBySpan: getProgressBySpan(easing),
}));

const getDoesSpan = ({
  stops,
  progress,
  radius,
}: {
  stops: StopType[];
  progress: number[];
  radius: number;
}) => {
  const start = stops[0].value;
  const end = stops[stops.length - 1].value;
  return stops.slice(1, -1).every(({ value: [x, y, scale] }, index) => {
    const [fittedX, fittedY, fittedScale] = start.map((value, axis) =>
      lerp(value, end[axis], progress[index + 1]),
    );
    const error =
      Math.hypot(x - fittedX, y - fittedY) +
      Math.abs(scale - fittedScale) * radius;
    return error <= tolerancePerRadius * radius;
  });
};

export const getFewestStops = (stops: StopType[], radius: number) => {
  const fewestStops: StopType[] = [];
  let from = 0;
  while (from < stops.length - 1) {
    let next = from + 1;
    let easing: EasingType | undefined;
    for (let to = from + 2; to < stops.length; to++) {
      const spanningEasing = spanningEasings.find(({ progressBySpan }) =>
        getDoesSpan({
          stops: stops.slice(from, to + 1),
          progress: progressBySpan[to - from],
          radius,
        }),
      );
      if (!spanningEasing) continue;
      next = to;
      easing = spanningEasing.easing;
    }
    fewestStops.push({ ...stops[from], easing });
    from = next;
  }
  return [...fewestStops, stops[stops.length - 1]];
};
