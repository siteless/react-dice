import { EasingType, easings, getEasingBetween } from '../../motion/easing';
import { KeyframeType, getKeyframesValue } from '../../motion/keyframes';
import { lerp } from '../../motion/range';

export type MotionFrameType = {
  offset: number;
  travel: number;
  scale: number;
  easing?: EasingType;
};

type TracksType = {
  travel: KeyframeType[];
  swell: KeyframeType[];
  growth: KeyframeType[];
};

const fitTolerance = 0.03;
const checkedShares = [0.25, 0.5, 0.75];

const getSegment = (track: KeyframeType[], endOffset: number) => {
  const index = track.findIndex(({ offset }) => offset >= endOffset);
  return { start: track[index - 1], end: track[index] };
};

const getChangingTracks = (
  { travel, swell, growth }: TracksType,
  endOffset: number,
) =>
  [travel, swell, growth].filter((track) => {
    const { start, end } = getSegment(track, endOffset);
    return start.value !== end.value;
  });

const getMotion = ({ travel, swell, growth }: TracksType, offset: number) => ({
  travel: getKeyframesValue(travel, offset),
  scale: getKeyframesValue(swell, offset) * getKeyframesValue(growth, offset),
});

const getDoesFollowTrack = ({
  tracks,
  track,
  start,
  end,
}: {
  tracks: TracksType;
  track: KeyframeType[];
  start: number;
  end: number;
}) => {
  const startMotion = getMotion(tracks, start);
  const endMotion = getMotion(tracks, end);
  const startValue = getKeyframesValue(track, start);
  const endValue = getKeyframesValue(track, end);

  return checkedShares.every((share) => {
    const offset = lerp(start, end, share);
    const progress =
      (getKeyframesValue(track, offset) - startValue) / (endValue - startValue);
    const { travel, scale } = getMotion(tracks, offset);
    const fittedTravel = lerp(startMotion.travel, endMotion.travel, progress);
    const fittedScale = lerp(startMotion.scale, endMotion.scale, progress);
    return (
      Math.abs(travel - fittedTravel) <= fitTolerance &&
      Math.abs(scale - fittedScale) <= fitTolerance
    );
  });
};

const getOffsets = (
  tracks: TracksType,
  start: number,
  end: number,
): number[] => {
  const [track, ...otherTracks] = getChangingTracks(tracks, end);
  if (!otherTracks.length) return [start];
  if (getDoesFollowTrack({ tracks, track, start, end })) return [start];

  const middle = (start + end) / 2;
  return [
    ...getOffsets(tracks, start, middle),
    ...getOffsets(tracks, middle, end),
  ];
};

const getEasing = (tracks: TracksType, start: number, end: number) => {
  const [track] = getChangingTracks(tracks, end);
  if (!track) return undefined;

  const segment = getSegment(track, end);
  const duration = segment.end.offset - segment.start.offset;
  return getEasingBetween(
    easings.ease,
    (start - segment.start.offset) / duration,
    (end - segment.start.offset) / duration,
  );
};

export const getMotionFrames = (tracks: TracksType): MotionFrameType[] => {
  const keyframes = [...tracks.travel, ...tracks.swell, ...tracks.growth];
  const keyframeOffsets = [
    ...new Set(keyframes.map(({ offset }) => offset)),
  ].sort((first, second) => first - second);

  const offsets: number[] = [];
  keyframeOffsets.forEach((start, index) => {
    const end = keyframeOffsets[index + 1];
    if (end) offsets.push(...getOffsets(tracks, start, end));
  });

  const frames = offsets.map((offset, index) => ({
    offset,
    ...getMotion(tracks, offset),
    easing: getEasing(tracks, offset, offsets[index + 1] ?? 1),
  }));
  return [...frames, { offset: 1, ...getMotion(tracks, 1) }];
};
