import {
  DiceValue,
  PipsType,
  PositionType,
  dicePoses,
  pipAnimationDuration,
  pipTailAnimationDelay,
  pips,
  totalAnimationDuration,
} from '../../dicePoses';
import { easings, getEasedProgress } from '../../motion/easing';
import { getShare, lerp } from '../../motion/range';
import { getTargetPips } from '../routes';

export type BodyRouteType = { from: PositionType; to: PositionType };

const fullFace: DiceValue = 6;
const headTime = { low: 0, high: pipAnimationDuration };
const tailTime = { low: pipTailAnimationDelay, high: totalAnimationDuration };

export const getIsSamePosition = (first: PositionType, second: PositionType) =>
  first.x === second.x && first.y === second.y;

export const getBodyPips = (value: DiceValue) => {
  const bodyPips: PipsType[] = [];
  for (const pip of pips) {
    const targets = getTargetPips({ from: value, to: fullFace, pip });
    bodyPips.push(...targets.map(() => pip));
  }
  return bodyPips;
};

export const getBodyRoutes = ({
  from,
  to,
  moves,
}: {
  from: DiceValue;
  to: DiceValue;
  moves: number[];
}) => {
  const fromPips = getBodyPips(from);
  const toPips = getBodyPips(to);

  const routes: BodyRouteType[] = [];
  moves.forEach((toBody, fromBody) => {
    const route = {
      from: dicePoses[from][fromPips[fromBody]]!,
      to: dicePoses[to][toPips[toBody]]!,
    };
    const isRepeat = routes.some(
      (other) =>
        getIsSamePosition(other.from, route.from) &&
        getIsSamePosition(other.to, route.to),
    );
    if (!isRepeat) routes.push(route);
  });
  return routes;
};

export const getRouteCenter = (
  { from, to }: BodyRouteType,
  time: number,
): PositionType => {
  const headProgress = getEasedProgress(easings.ease, getShare(headTime, time));
  const tailProgress = getEasedProgress(easings.ease, getShare(tailTime, time));
  const progress = (headProgress + tailProgress) / 2;
  return { x: lerp(from.x, to.x, progress), y: lerp(from.y, to.y, progress) };
};
