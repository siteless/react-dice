import {
  ballsPerRoute,
  firstCode,
  lastCode,
  quantaPerRadius,
  valuesPerKeyframe,
  zeroCode,
} from '../../src/behaviors/squash/recording';
import { BallType } from '../../src/plan';

const getCharacter = (change: number) => {
  const code = zeroCode + change;
  if (code < firstCode || code > lastCode)
    throw new Error(`A ball moves ${change} quanta in one keyframe, too far`);
  return String.fromCharCode(code);
};

export const getEncodedFrames = (
  routeCount: number,
  ballsByKeyframe: BallType[][],
) => {
  let frames = '';
  for (let route = 0; route < routeCount; route++) {
    const firstBall = route * ballsPerRoute;
    let lastValues = Array.from({ length: valuesPerKeyframe }, () => 0);
    for (const balls of ballsByKeyframe) {
      const values = balls
        .slice(firstBall, firstBall + ballsPerRoute)
        .flatMap(({ x, y, scale }) => [x, y, scale])
        .map((value) => Math.round(value * quantaPerRadius));
      values.forEach((value, index) => {
        frames += getCharacter(value - lastValues[index]);
      });
      lastValues = values;
    }
  }
  return frames;
};
