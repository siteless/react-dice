export type EasingType = [x1: number, y1: number, x2: number, y2: number];

export const easings = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  easeOut: [0, 0, 0.58, 1],
  easeInOut: [0.42, 0, 0.58, 1],
} satisfies Record<string, EasingType>;

const searchSteps = 20;
const handleDecimals = 4;

const getBezierValue = (first: number, second: number, position: number) =>
  3 * (1 - position) ** 2 * position * first +
  3 * (1 - position) * position ** 2 * second +
  position ** 3;

const getBezierSlope = (first: number, second: number, position: number) =>
  3 * (1 - position) ** 2 * first +
  6 * (1 - position) * position * (second - first) +
  3 * position ** 2 * (1 - second);

const getBezierPosition = ([x1, , x2]: EasingType, progress: number) => {
  let low = 0;
  let high = 1;
  for (let step = 0; step < searchSteps; step++) {
    const middle = (low + high) / 2;
    if (getBezierValue(x1, x2, middle) < progress) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
};

export const getEasedProgress = (easing: EasingType, progress: number) => {
  const [, y1, , y2] = easing;
  return getBezierValue(y1, y2, getBezierPosition(easing, progress));
};

export const getEasingBetween = (
  easing: EasingType,
  start: number,
  end: number,
): EasingType => {
  const [x1, y1, x2, y2] = easing;
  const from = getBezierPosition(easing, start);
  const to = getBezierPosition(easing, end);

  const getHandles = (first: number, second: number) => {
    const height =
      getBezierValue(first, second, to) - getBezierValue(first, second, from);
    const reach = (to - from) / 3 / height;
    const startHandle = getBezierSlope(first, second, from) * reach;
    const endHandle = 1 - getBezierSlope(first, second, to) * reach;
    return {
      start: Number(startHandle.toFixed(handleDecimals)),
      end: Number(endHandle.toFixed(handleDecimals)),
    };
  };

  const x = getHandles(x1, x2);
  const y = getHandles(y1, y2);
  return [x.start, y.start, x.end, y.end];
};

export const getCssEasing = (easing: EasingType) =>
  `cubic-bezier(${easing.join(', ')})`;
