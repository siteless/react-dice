import {
  BodyRouteType,
  getRouteCenter,
} from '../../src/behaviors/squash/bodyRoutes';
import {
  ballsPerRoute,
  getKeyframeTime,
  haloKeyframes,
  recordedKeyframeCount,
} from '../../src/behaviors/squash/recording';
import { totalAnimationDuration } from '../../src/dicePoses';
import { getKeyframesValue } from '../../src/motion/keyframes';
import { getDistance } from '../../src/motion/leg';
import { getShare } from '../../src/motion/range';
import { BallType } from '../../src/plan';
import {
  RingType,
  getSignedDistance,
  getSmoothRing,
  radiiPerSide,
} from './rings';

type GridPointType = { x: number; y: number; target: number };

const axes = ['x', 'y', 'scale'] as const;

const firstIterations = 250;
const iterations = 80;
const learningRate = 0.03;
const slopeMemory = 0.9;
const steepnessMemory = 0.99;
const tinyLength = 1e-12;

const gridStep = 1 / 5;
const gridArea = gridStep * gridStep;
const gridMargin = 0.6;
const contourBand = 0.5;

const restingReach = 0.05;
const haloReach = 0.75;

const startOffset = 0.1;
const startScale = 0.95;

const stayWeight = 0.02;
const settleWeight = 0.5;
const settleKeyframes = { low: 11, high: recordedKeyframeCount };
const smallestScale = 0.9;
const depthInsideRing = 0.3;
const slopeStep = 0.01;

const getRouteIndex = (ball: number) => Math.floor(ball / ballsPerRoute);

const getStartOffsets = (routes: BodyRouteType[]) => {
  const offsets: BallType[] = [];
  for (const { from, to } of routes) {
    const length = getDistance(from, to);
    const direction = length
      ? { x: (to.x - from.x) / length, y: (to.y - from.y) / length }
      : { x: 1, y: 0 };
    const x = direction.x * startOffset;
    const y = direction.y * startOffset;
    offsets.push(
      { x, y, scale: startScale },
      { x: -x, y: -y, scale: startScale },
    );
  }
  return offsets;
};

const getMergingDistance = (time: number) => {
  const halo = getKeyframesValue(haloKeyframes, time / totalAnimationDuration);
  const reach = 1 + restingReach + haloReach * halo;
  const threshold = 1 - 1 / reach ** 2;
  const mergedRadius = reach * Math.sqrt(1 - threshold / Math.cbrt(2));
  return (mergedRadius - 1) / Math.LN2;
};

const getGrid = (rings: RingType[]) => {
  const xs = rings.flatMap((ring) => [...ring.x]);
  const ys = rings.flatMap((ring) => [...ring.y]);
  const left = Math.min(...xs) - gridMargin;
  const right = Math.max(...xs) + gridMargin;
  const top = Math.min(...ys) - gridMargin;
  const bottom = Math.max(...ys) + gridMargin;

  const grid: GridPointType[] = [];
  for (let y = top; y <= bottom; y += gridStep) {
    for (let x = left; x <= right; x += gridStep) {
      const distances = rings.map((ring) => getSignedDistance(ring, x, y));
      grid.push({ x, y, target: Math.min(...distances) });
    }
  }
  return grid;
};

const getContourError = (distance: number, target: number) => {
  if (Math.abs(target) < contourBand) return distance - target;
  if (target < 0) return Math.max(distance + contourBand, 0);
  return Math.min(distance - contourBand, 0);
};

const addContourSlopes = ({
  slopes,
  balls,
  grid,
  mergingDistance,
}: {
  slopes: BallType[];
  balls: BallType[];
  grid: GridPointType[];
  mergingDistance: number;
}) => {
  for (const { x, y, target } of grid) {
    const distances = balls.map(
      (ball) => Math.hypot(x - ball.x, y - ball.y) - ball.scale,
    );
    const nearest = Math.min(...distances);
    const shares = distances.map((distance) =>
      Math.exp((nearest - distance) / mergingDistance),
    );
    let total = 0;
    for (const share of shares) total += share;

    const mergedDistance = nearest - mergingDistance * Math.log(total);
    const error = getContourError(mergedDistance, target);
    if (!error) continue;

    balls.forEach((ball, index) => {
      const pull = (2 * error * gridArea * shares[index]) / total;
      const length = Math.hypot(ball.x - x, ball.y - y) || tinyLength;
      slopes[index].x += (pull * (ball.x - x)) / length;
      slopes[index].y += (pull * (ball.y - y)) / length;
      slopes[index].scale -= pull;
    });
  }
};

const addRingSlopes = (slope: BallType, ball: BallType, ring: RingType) => {
  const { x, y, scale } = ball;
  const outside = getSignedDistance(ring, x, y) + depthInsideRing * scale;
  if (outside <= 0) return;

  const right = getSignedDistance(ring, x + slopeStep, y);
  const left = getSignedDistance(ring, x - slopeStep, y);
  const below = getSignedDistance(ring, x, y + slopeStep);
  const above = getSignedDistance(ring, x, y - slopeStep);
  const push = 2 * outside;
  slope.x += (push * (right - left)) / (2 * slopeStep);
  slope.y += (push * (below - above)) / (2 * slopeStep);
  slope.scale += push * depthInsideRing;
};

const getFittedKeyframe = ({
  startBalls,
  landedBalls,
  settling,
  rings,
  mergingDistance,
  iterationCount,
}: {
  startBalls: BallType[];
  landedBalls: BallType[];
  settling: number;
  rings: RingType[];
  mergingDistance: number;
  iterationCount: number;
}) => {
  const getStill = () => ({ x: 0, y: 0, scale: 0 });
  const grid = getGrid(rings);
  const balls = startBalls.map((ball) => ({ ...ball }));
  const averageSlopes = balls.map(getStill);
  const averageSteepness = balls.map(getStill);

  for (let iteration = 1; iteration <= iterationCount; iteration++) {
    const slopes = balls.map(getStill);
    addContourSlopes({ slopes, balls, grid, mergingDistance });

    balls.forEach((ball, index) => {
      const slope = slopes[index];
      for (const axis of axes) {
        slope[axis] +=
          2 * stayWeight * (ball[axis] - startBalls[index][axis]) +
          2 * settling * (ball[axis] - landedBalls[index][axis]);
      }
      if (ball.scale < smallestScale) {
        slope.scale += 2 * (ball.scale - smallestScale);
      }
      addRingSlopes(slope, ball, rings[getRouteIndex(index)]);
    });

    balls.forEach((ball, index) => {
      const averageSlope = averageSlopes[index];
      const steepness = averageSteepness[index];
      for (const axis of axes) {
        const slope = slopes[index][axis];
        averageSlope[axis] =
          slopeMemory * averageSlope[axis] + (1 - slopeMemory) * slope;
        steepness[axis] =
          steepnessMemory * steepness[axis] +
          (1 - steepnessMemory) * slope ** 2;
        const step =
          averageSlope[axis] /
          (1 - slopeMemory ** iteration) /
          (Math.sqrt(steepness[axis] / (1 - steepnessMemory ** iteration)) +
            tinyLength);
        ball[axis] -= learningRate * step;
      }
    });
  }
  return balls;
};

export const getFittedBalls = (
  routes: BodyRouteType[],
  ringsByKeyframe: RingType[][],
) => {
  const offsetsByKeyframe: BallType[][] = [];
  let offsets = getStartOffsets(routes);
  const landedBalls = offsets.map((_, ball) => {
    const { to } = routes[getRouteIndex(ball)];
    return { x: to.x * radiiPerSide, y: to.y * radiiPerSide, scale: 1 };
  });

  ringsByKeyframe.forEach((rings, index) => {
    const keyframe = index + 1;
    const time = getKeyframeTime(keyframe);
    const routeCenters = routes.map((route) => getRouteCenter(route, time));
    const ballCenters = offsets.map((_, ball) => {
      const { x, y } = routeCenters[getRouteIndex(ball)];
      return { x: x * radiiPerSide, y: y * radiiPerSide };
    });

    const balls = getFittedKeyframe({
      startBalls: offsets.map(({ x, y, scale }, ball) => ({
        x: ballCenters[ball].x + x,
        y: ballCenters[ball].y + y,
        scale,
      })),
      landedBalls,
      settling: settleWeight * getShare(settleKeyframes, keyframe) ** 2,
      rings: rings.map((ring, route) =>
        getSmoothRing(ring, routeCenters[route]),
      ),
      mergingDistance: getMergingDistance(time),
      iterationCount: keyframe === 1 ? firstIterations : iterations,
    });
    offsets = balls.map(({ x, y, scale }, ball) => ({
      x: x - ballCenters[ball].x,
      y: y - ballCenters[ball].y,
      scale,
    }));
    offsetsByKeyframe.push(offsets);
  });
  return offsetsByKeyframe;
};
