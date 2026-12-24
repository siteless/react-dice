export type RangeType = { low: number; high: number };

export const lerp = (from: number, to: number, progress: number) =>
  from + (to - from) * progress;

export const getShare = ({ low, high }: RangeType, value: number) =>
  Math.min(Math.max((value - low) / (high - low), 0), 1);

export const smoothstep = (range: RangeType, value: number) => {
  const share = getShare(range, value);
  return share * share * (3 - 2 * share);
};
