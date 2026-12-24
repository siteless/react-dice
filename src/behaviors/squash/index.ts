import {
  DiceValue,
  PositionType,
  totalAnimationDuration,
} from '../../dicePoses';
import { EasingType, easings } from '../../motion/easing';
import { getHasSameValue } from '../../motion/timeline';
import {
  BallPlanType,
  BallType,
  BehaviorType,
  DimensionsType,
  StopType,
} from '../../plan';
import { getFacePositions } from '../routes';
import { keepers, transitions } from './baked';
import {
  BodyRouteType,
  getBodyRoutes,
  getIsSamePosition,
  getRouteCenter,
} from './bodyRoutes';
import { getFewestStops } from './getFewestStops';
import {
  ballCount,
  ballsPerRoute,
  getKeyframeTime,
  getRecordedBalls,
  haloKeyframes,
  variantCount,
} from './recording';

type AssignedRouteType = BodyRouteType & { balls: number[] };

const teleportDuration = 1;
const fastStart: EasingType = [0, 0.6, 0.4, 1];
const fastEnd: EasingType = [0.6, 0, 1, 0.4];

const getRestPosition = (value: DiceValue, ball: number) => {
  const positions = getFacePositions(value);
  const pip = keepers[value].indexOf(ball);
  return pip === -1 ? positions[ball % positions.length] : positions[pip];
};

const getRestBalls = (
  value: DiceValue,
  { size }: DimensionsType,
): BallType[] => {
  const balls: BallType[] = [];
  for (let ball = 0; ball < ballCount; ball++) {
    const { x, y } = getRestPosition(value, ball);
    const scale = keepers[value].includes(ball) ? 1 : 0;
    balls.push({ x: x * size, y: y * size, scale });
  }
  return balls;
};

const getAssignedRoutes = ({
  from,
  to,
  routes,
  positions,
}: {
  from: DiceValue;
  to: DiceValue;
  routes: BodyRouteType[];
  positions: PositionType[];
}) => {
  const assignedRoutes: AssignedRouteType[] = routes.map((route) => ({
    ...route,
    balls: [],
  }));
  const freeBalls = new Set(positions.map((_, ball) => ball));
  const assign = (ball: number, route: AssignedRouteType) => {
    route.balls.push(ball);
    freeBalls.delete(ball);
  };

  const fromPositions = getFacePositions(from);
  const toPositions = getFacePositions(to);

  keepers[from].forEach((ball, pip) => {
    const nextPosition = toPositions[keepers[to].indexOf(ball)];
    const leavingRoutes = assignedRoutes.filter((route) =>
      getIsSamePosition(route.from, fromPositions[pip]),
    );
    const homeRoute = leavingRoutes.find(
      (route) => nextPosition && getIsSamePosition(route.to, nextPosition),
    );
    const [emptiestRoute] = leavingRoutes.sort(
      (first, second) => first.balls.length - second.balls.length,
    );
    assign(ball, homeRoute ?? emptiestRoute);
  });

  keepers[to].forEach((ball, pip) => {
    if (!freeBalls.has(ball)) return;
    const arrivingRoute = assignedRoutes.find(
      (route) =>
        getIsSamePosition(route.to, toPositions[pip]) &&
        route.balls.length < ballsPerRoute,
    );
    assign(ball, arrivingRoute!);
  });

  for (const route of assignedRoutes) {
    while (route.balls.length < ballsPerRoute) {
      const waitingBalls = [...freeBalls];
      const nearbyBall = waitingBalls.find((ball) =>
        getIsSamePosition(positions[ball], route.from),
      );
      assign(nearbyBall ?? waitingBalls[0], route);
    }
  }
  return assignedRoutes;
};

const getMotionStops = ({
  route: { from, to },
  recordedBalls,
  start,
  startsShown,
  endsShown,
  dimensions: { size, pipSize },
}: {
  route: BodyRouteType;
  recordedBalls: BallType[];
  start: number;
  startsShown: boolean;
  endsShown: boolean;
  dimensions: DimensionsType;
}): StopType[] => {
  const radius = pipSize / 2;
  const recordedStops = recordedBalls.map(({ x, y, scale }, index) => {
    const time = getKeyframeTime(index + 1);
    const center = getRouteCenter({ from, to }, time);
    return {
      time: start + time,
      value: [
        center.x * size + x * radius,
        center.y * size + y * radius,
        scale,
      ],
    };
  });
  const stops = getFewestStops(recordedStops, radius);
  stops[stops.length - 1].easing = endsShown ? fastStart : fastEnd;

  return [
    {
      time: start,
      value: [from.x * size, from.y * size, startsShown ? 1 : 0],
      easing: startsShown ? fastEnd : fastStart,
    },
    ...stops,
    {
      time: start + totalAnimationDuration,
      value: [to.x * size, to.y * size, endsShown ? 1 : 0],
    },
  ];
};

const addStop = (stops: StopType[], stop: StopType) => {
  const last = stops[stops.length - 1];
  const beforeLast = stops[stops.length - 2];
  const isRepeat = getHasSameValue(last, stop);

  if (last.time < stop.time) {
    const isStill = beforeLast && getHasSameValue(beforeLast, last) && isRepeat;
    if (isStill) last.time = stop.time;
    else stops.push(stop);
    return;
  }

  if (isRepeat) {
    last.easing = stop.easing;
    return;
  }

  if (last.time) last.time -= teleportDuration;
  else stop.time += teleportDuration;
  stops.push(stop);
};

export const squashBehavior: BehaviorType = {
  getRadii: ({ pipSize }) =>
    Array.from({ length: ballCount }, () => pipSize / 2),

  getRestBalls,

  getPlan: ({ from, faces, facesPlayed, dimensions }) => {
    const balls = getRestBalls(from, dimensions).map(
      ({ x, y, scale }): BallPlanType => ({
        motion: [{ time: 0, value: [x, y, scale] }],
        halo: [{ time: 0, value: [0] }],
      }),
    );
    const positions = balls.map((_, ball) => getRestPosition(from, ball));

    let shown = from;
    faces.forEach((face, step) => {
      if (face === shown) return;
      const start = step * totalAnimationDuration;
      const variant = (facesPlayed + step + shown + face) % variantCount;
      const { moves, frames } = transitions[shown][face]!;
      const routes = getAssignedRoutes({
        from: shown,
        to: face,
        routes: getBodyRoutes({ from: shown, to: face, moves }),
        positions,
      });

      routes.forEach((route, routeIndex) => {
        route.balls.forEach((ball, routeBall) => {
          const { motion, halo } = balls[ball];
          const motionStops = getMotionStops({
            route,
            recordedBalls: getRecordedBalls({
              frames,
              variant,
              routeCount: routes.length,
              routeIndex,
              routeBall,
            }),
            start,
            startsShown: keepers[shown].includes(ball),
            endsShown: keepers[face].includes(ball),
            dimensions,
          });
          for (const stop of motionStops) addStop(motion, stop);
          for (const { offset, value } of haloKeyframes) {
            addStop(halo, {
              time: start + offset * totalAnimationDuration,
              value: [value],
              easing: easings.ease,
            });
          }
          positions[ball] = route.to;
        });
      });
      shown = face;
    });

    const duration = faces.length * totalAnimationDuration;
    getRestBalls(shown, dimensions).forEach(({ x, y, scale }, ball) => {
      const { motion, halo } = balls[ball];
      addStop(motion, { time: duration, value: [x, y, scale] });
      addStop(halo, { time: duration, value: [0] });
    });
    return { duration, balls };
  },
};
