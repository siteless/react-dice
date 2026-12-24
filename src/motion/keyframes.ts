import { easings, getEasedProgress } from './easing';
import { lerp } from './range';

export type KeyframeType = { offset: number; value: number };

export const getKeyframesValue = (
  keyframes: KeyframeType[],
  offset: number,
) => {
  const index = keyframes.findIndex((keyframe) => keyframe.offset >= offset);
  const end = keyframes[index];
  if (end.offset === offset) return end.value;

  const start = keyframes[index - 1];
  const progress = (offset - start.offset) / (end.offset - start.offset);
  return lerp(start.value, end.value, getEasedProgress(easings.ease, progress));
};
