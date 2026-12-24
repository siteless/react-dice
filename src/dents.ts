import { smoothstep } from './motion/range';
import {
  getBallMoments,
  getValueAt,
  getSimplifiedStops,
} from './motion/timeline';
import { BallPlanType, PlanType, StopType } from './plan';

type WallType = { axis: 'x' | 'y'; isFar: boolean };

type MomentType = ReturnType<typeof getBallMoments>[number] & {
  opacity: number;
};

type DentType = StopType & { push: number };

export const walls: WallType[] = [
  { axis: 'x', isFar: false },
  { axis: 'x', isFar: true },
  { axis: 'y', isFar: false },
  { axis: 'y', isFar: true },
];

const pushReachInRadii = 3;
const fullPushInRadii = 2;
const fullPushSpeed = 0.002;
const pushStrength = 1.5;
const dentDepthInBorders = 0.5;
const dentLengthInRadii = 1.8;
const dentTolerance = [0.4, 0.4, 0.03, 0.03];

export const getDentRadius = (radii: number[]) => Math.max(...radii);

const getMoments = (
  { motion, halo }: BallPlanType,
  duration: number,
): MomentType[] =>
  getBallMoments(motion, duration).map((moment) => {
    const [opacity] = getValueAt(halo, moment.time);
    return { ...moment, opacity };
  });

const getDent = ({
  moment,
  wall,
  radius,
  size,
  borderWidth,
  isJoin,
}: {
  moment: MomentType;
  wall: WallType;
  radius: number;
  size: number;
  borderWidth: number;
  isJoin: boolean;
}): DentType => {
  const { time, x, y, scale, velocity, opacity } = moment;
  const ballPosition = moment[wall.axis];
  const distance = wall.isFar ? size - ballPosition : ballPosition;
  const gap = Math.max(distance - radius * scale, 0);
  const speed = Math.hypot(velocity.x, velocity.y) / size;

  const closeness = smoothstep(
    { low: 0, high: fullPushInRadii * radius },
    pushReachInRadii * radius - gap,
  );
  const push = isJoin
    ? 0
    : closeness * opacity * Math.min(speed / fullPushSpeed, 1);

  const depth = Math.min(push * pushStrength, 1);
  const length = depth * dentLengthInRadii;
  const inset = depth * (radius - dentDepthInBorders * borderWidth);
  const position = wall.isFar ? size - inset : inset;
  return {
    time,
    push,
    value:
      wall.axis === 'x'
        ? [position, y, depth, length]
        : [x, position, length, depth],
  };
};

const getVisits = (dents: DentType[]) => {
  const visits: DentType[][] = [];
  dents.forEach((dent, index) => {
    if (!dent.push) return;

    const before = dents[index - 1];
    const after = dents[index + 1];
    if (!before) visits.push([]);
    else if (!before.push) visits.push([before]);

    const visit = visits[visits.length - 1];
    visit.push(dent);
    if (after && !after.push) visit.push(after);
  });
  return visits;
};

const getStrength = (visit: DentType[]) =>
  Math.max(...visit.map(({ push }) => push));

const getDoOverlap = (visit: DentType[], other: DentType[]) =>
  visit[0].time < other[other.length - 1].time &&
  other[0].time < visit[visit.length - 1].time;

export const getDentStops = ({
  plan,
  radii,
  size,
  borderWidth,
  facesPlayed,
  isLanding,
}: {
  plan: PlanType;
  radii: number[];
  size: number;
  borderWidth: number;
  facesPlayed: number;
  isLanding: boolean;
}): StopType[][] => {
  const radius = getDentRadius(radii);
  const momentsByBall = plan.balls
    .filter((_, ball) => radii[ball] === radius)
    .map((ball) => getMoments(ball, plan.duration));
  const getIsJoin = (time: number) =>
    (time === 0 && facesPlayed > 0) || (time === plan.duration && !isLanding);

  return walls.map((wall) => {
    const visits = momentsByBall.flatMap((moments) =>
      getVisits(
        moments.map((moment) =>
          getDent({
            moment,
            wall,
            radius,
            size,
            borderWidth,
            isJoin: getIsJoin(moment.time),
          }),
        ),
      ),
    );
    const strongestFirst = visits.sort(
      (first, second) => getStrength(second) - getStrength(first),
    );

    const keptVisits: DentType[][] = [];
    for (const visit of strongestFirst) {
      if (keptVisits.some((other) => getDoOverlap(visit, other))) continue;
      keptVisits.push(visit);
    }
    if (!keptVisits.length) return [];

    const stops = keptVisits
      .sort((first, second) => first[0].time - second[0].time)
      .flatMap((visit) =>
        getSimplifiedStops(
          visit.map(({ time, value }) => ({ time, value })),
          dentTolerance,
        ),
      );
    const lastStop = stops[stops.length - 1];
    return [
      { ...stops[0], time: 0 },
      ...stops,
      { ...lastStop, time: plan.duration },
    ];
  });
};
