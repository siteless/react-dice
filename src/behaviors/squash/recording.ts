import { pips, totalAnimationDuration } from '../../dicePoses';
import { KeyframeType } from '../../motion/keyframes';
import { BallType } from '../../plan';

export const variantCount = 3;
const keyframesPerStep = 14;
export const recordedKeyframeCount = keyframesPerStep - 1;
export const ballsPerRoute = 2;
export const ballCount = pips.length * ballsPerRoute;
export const quantaPerRadius = 16;

export const firstCode = 40;
export const zeroCode = 65;
export const lastCode = 91;

const valuesPerBall = 3;
export const valuesPerKeyframe = ballsPerRoute * valuesPerBall;
const valuesPerRoute = recordedKeyframeCount * valuesPerKeyframe;

export const haloKeyframes: KeyframeType[] = [
  { offset: 0, value: 0 },
  { offset: 0.1, value: 1 },
  { offset: 0.8, value: 1 },
  { offset: 1, value: 0 },
];

export const getKeyframeTime = (keyframe: number) =>
  (keyframe / keyframesPerStep) * totalAnimationDuration;

export const getRecordedBalls = ({
  frames,
  variant,
  routeCount,
  routeIndex,
  routeBall,
}: {
  frames: string;
  variant: number;
  routeCount: number;
  routeIndex: number;
  routeBall: number;
}) => {
  const routeStart = (variant * routeCount + routeIndex) * valuesPerRoute;
  const getChange = (index: number) => frames.charCodeAt(index) - zeroCode;

  const balls: BallType[] = [];
  let x = 0;
  let y = 0;
  let scale = 0;
  for (let keyframe = 0; keyframe < recordedKeyframeCount; keyframe++) {
    const start =
      routeStart + keyframe * valuesPerKeyframe + routeBall * valuesPerBall;
    x += getChange(start);
    y += getChange(start + 1);
    scale += getChange(start + 2);
    balls.push({
      x: x / quantaPerRadius,
      y: y / quantaPerRadius,
      scale: scale / quantaPerRadius,
    });
  }
  return balls;
};
