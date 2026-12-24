import { DiceValue, PositionType, dicePoses } from '../../dicePoses';
import {
  LegType,
  getBowedControl,
  getRandomBow,
  getRandomDuration,
  makeRandomSpring,
} from '../../motion/leg';
import { getRandomBetween } from '../../motion/random';
import { RangeType } from '../../motion/range';
import { RollType } from '../../plan';
import {
  RouteType,
  getNextOwners,
  getRestOwners,
  getRouteBySlot,
  getRoutes,
} from '../routes';

export const stepDuration = 400;
export const sampleInterval = 5;
const maxSteps = 4;

const startDelay: RangeType = { low: 0, high: 50 };
const wobbleWhenStaying = 0.08;

export const getShownFaces = ({ from, faces, facesPlayed }: RollType) => {
  const lastFaces = faces.slice(-Math.max(maxSteps - facesPlayed, 1));
  return lastFaces[0] === from && lastFaces.length > 1
    ? lastFaces.slice(1)
    : lastFaces;
};

export const getStepAt = (time: number, stepCount: number) =>
  Math.min(Math.floor(time / stepDuration), stepCount - 1);

const getPipPosition = (
  { x, y }: PositionType,
  size: number,
): PositionType => ({ x: x * size, y: y * size });

const getLeg = ({
  route,
  from,
  to,
  stepStart,
  longestTailDelay,
  size,
  random,
}: {
  route: RouteType;
  from: DiceValue;
  to: DiceValue;
  stepStart: number;
  longestTailDelay: number;
  size: number;
  random: () => number;
}): LegType => {
  const source = getPipPosition(dicePoses[from][route.from]!, size);
  const target = getPipPosition(dicePoses[to][route.to]!, size);
  const isStaying = source.x === target.x && source.y === target.y;

  const delay = getRandomBetween(random, startDelay);
  const bow = getRandomBow(random);
  const wobbleAngle = random() * Math.PI * 2;
  const control = isStaying
    ? {
        x: source.x + Math.cos(wobbleAngle) * wobbleWhenStaying * size,
        y: source.y + Math.sin(wobbleAngle) * wobbleWhenStaying * size,
      }
    : getBowedControl({ from: source, to: target, bow });

  return {
    start: stepStart + delay,
    duration: getRandomDuration(
      random,
      stepDuration - delay - longestTailDelay,
    ),
    from: source,
    control,
    to: target,
    getProgress: makeRandomSpring(random),
    buds: route.buds,
    joins: route.joins,
  };
};

export const getLegsByStep = ({
  from,
  faces,
  longestTailDelay,
  size,
  random,
}: {
  from: DiceValue;
  faces: DiceValue[];
  longestTailDelay: number;
  size: number;
  random: () => number;
}) => {
  const legsByStep: (LegType | undefined)[][] = [];
  let owners = getRestOwners(from);
  let shown = from;
  for (const face of faces) {
    const stepStart = legsByStep.length * stepDuration;
    const homes = getRestOwners(face);
    const routes = getRoutes({ from: shown, to: face, owners, homes });
    const routeBySlot = getRouteBySlot({ routes, owners, homes });

    const legs: (LegType | undefined)[] = [];
    for (const route of routeBySlot) {
      legs.push(
        route &&
          getLeg({
            route,
            from: shown,
            to: face,
            stepStart,
            longestTailDelay,
            size,
            random,
          }),
      );
    }
    legsByStep.push(legs);
    owners = getNextOwners(routeBySlot);
    shown = face;
  }
  return legsByStep;
};
