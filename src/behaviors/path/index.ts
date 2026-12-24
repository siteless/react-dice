import {
  DiceValue,
  PositionType,
  dicePoses,
  pipAnimationDuration,
  pipTailAnimationDelay,
  pips,
  totalAnimationDuration,
} from '../../dicePoses';
import { EasingType, easings } from '../../motion/easing';
import { KeyframeType } from '../../motion/keyframes';
import { lerp } from '../../motion/range';
import { getHasSameValue } from '../../motion/timeline';
import { BallPlanType, BehaviorType, StopType } from '../../plan';
import {
  RouteType,
  getNextOwners,
  getRestOwners,
  getRestPositions,
  getRouteBySlot,
} from '../routes';
import { MotionFrameType, getMotionFrames } from './getMotionFrames';
import { getTurnedRoutes } from './getTurnedRoutes';

const headArrival = pipAnimationDuration / totalAnimationDuration;
const tailDeparture = pipTailAnimationDelay / totalAnimationDuration;
const budScale = 0.3;

const still: KeyframeType[] = [
  { offset: 0, value: 0 },
  { offset: 1, value: 0 },
];

const steady: KeyframeType[] = [
  { offset: 0, value: 1 },
  { offset: 1, value: 1 },
];

const pipBalls = [
  {
    key: 'head',
    radius: 1,
    travel: [
      { offset: 0, value: 0 },
      { offset: headArrival, value: 1 },
      { offset: 1, value: 1 },
    ],
    swell: [
      { offset: 0, value: 0.9 },
      { offset: 0.2, value: 1.2 },
      { offset: 0.5, value: 1.1 },
      { offset: 0.8, value: 0.9 },
      { offset: 1, value: 1 },
    ],
  },
  {
    key: 'tail',
    radius: 0.8,
    travel: [
      { offset: 0, value: 0 },
      { offset: tailDeparture, value: 0 },
      { offset: 1, value: 1 },
    ],
    swell: steady,
  },
];

const growths = {
  steady: { key: 'steady', keyframes: steady },
  budding: {
    key: 'budding',
    keyframes: [
      { offset: 0, value: budScale },
      { offset: 0.3, value: 1 },
      { offset: 1, value: 1 },
    ],
  },
  joining: {
    key: 'joining',
    keyframes: [
      { offset: 0, value: 1 },
      { offset: 0.55, value: 1 },
      { offset: 0.85, value: budScale },
      { offset: 1, value: budScale },
    ],
  },
  hidden: { key: 'hidden', keyframes: still },
};

type HaloFrameType = { offset: number; opacity: number; easing?: EasingType };

const haloFrames: HaloFrameType[] = [
  { offset: 0, opacity: 0, easing: easings.ease },
  { offset: 0.2, opacity: 1 },
  { offset: 0.8, opacity: 1, easing: easings.ease },
  { offset: 1, opacity: 0 },
];

const hiddenHaloFrames: HaloFrameType[] = [
  { offset: 0, opacity: 0 },
  { offset: 1, opacity: 0 },
];

type PipBallType = (typeof pipBalls)[number];
type GrowthType = (typeof growths)[keyof typeof growths];
type MoveType = {
  from: PositionType;
  to: PositionType;
  growth: GrowthType;
};

const getGrowth = (route: RouteType) => {
  if (route.buds) return growths.budding;
  return route.joins ? growths.joining : growths.steady;
};

const getMovesByStep = (from: DiceValue, faces: DiceValue[]) => {
  const movesByStep: MoveType[][] = [];
  let shown = from;
  let owners = getRestOwners(from);
  let positions = getRestPositions(from);
  for (const face of faces) {
    const routes = getTurnedRoutes({ from: shown, to: face, owners });
    const routeBySlot = getRouteBySlot({ routes, owners });
    const moves = routeBySlot.map((route, slot): MoveType => {
      const position = positions[slot];
      if (!route)
        return { from: position, to: position, growth: growths.hidden };

      return {
        from: dicePoses[shown][route.from]!,
        to: dicePoses[face][route.to]!,
        growth: getGrowth(route),
      };
    });
    movesByStep.push(moves);

    shown = face;
    owners = getNextOwners(routeBySlot);
    positions = moves.map(({ to }) => to);
  }
  return movesByStep;
};

const cachedFrames: Record<string, MotionFrameType[]> = {};

const getMotionStops = ({
  move: { from, to, growth },
  pipBall,
  start,
  size,
}: {
  move: MoveType;
  pipBall: PipBallType;
  start: number;
  size: number;
}): StopType[] => {
  const isMoving = from.x !== to.x || from.y !== to.y;
  const key = `${pipBall.key} ${growth.key} ${isMoving}`;
  cachedFrames[key] ??= getMotionFrames({
    travel: isMoving ? pipBall.travel : still,
    swell: pipBall.swell,
    growth: growth.keyframes,
  });

  return cachedFrames[key].map(({ offset, travel, scale, easing }) => ({
    time: start + offset * totalAnimationDuration,
    value: [
      lerp(from.x, to.x, travel) * size,
      lerp(from.y, to.y, travel) * size,
      scale,
    ],
    easing,
  }));
};

const getHaloStops = (growth: GrowthType, start: number): StopType[] => {
  const frames = growth === growths.hidden ? hiddenHaloFrames : haloFrames;
  return frames.map(({ offset, opacity, easing }) => ({
    time: start + offset * totalAnimationDuration,
    value: [opacity],
    easing,
  }));
};

const getStopsWithoutRepeats = (stops: StopType[]) =>
  stops.filter((stop, index) => {
    const before = stops[index - 1];
    const after = stops[index + 1];
    if (!before || !after) return true;
    return !getHasSameValue(before, stop) || !getHasSameValue(stop, after);
  });

export const pathBehavior: BehaviorType = {
  getRadii: ({ pipSize }) =>
    pips.flatMap(() => pipBalls.map(({ radius }) => (pipSize / 2) * radius)),

  getRestBalls: (value, { size }) => {
    const owners = getRestOwners(value);
    return getRestPositions(value).flatMap(({ x, y }, slot) =>
      pipBalls.map(() => ({
        x: x * size,
        y: y * size,
        scale: owners[slot] ? 1 : 0,
      })),
    );
  },

  getPlan: ({ from, faces, dimensions: { size } }) => {
    const movesByStep = getMovesByStep(from, faces);

    const balls: BallPlanType[] = [];
    pips.forEach((_, slot) => {
      for (const pipBall of pipBalls) {
        const motion: StopType[] = [];
        const halo: StopType[] = [];
        movesByStep.forEach((moves, step) => {
          const start = step * totalAnimationDuration;
          const move = moves[slot];
          motion.push(...getMotionStops({ move, pipBall, start, size }));
          halo.push(...getHaloStops(move.growth, start));
        });
        balls.push({
          motion: getStopsWithoutRepeats(motion),
          halo: getStopsWithoutRepeats(halo),
        });
      }
    });
    return { duration: faces.length * totalAnimationDuration, balls };
  },
};
