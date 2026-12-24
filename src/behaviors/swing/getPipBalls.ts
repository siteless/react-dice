import { PositionType } from '../../dicePoses';
import { getDistance } from '../../motion/leg';
import { RangeType, getShare, smoothstep } from '../../motion/range';
import { BallType } from '../../plan';

export type MovingPipType = {
  head: PositionType;
  tail: PositionType;
  phase: number;
  buds: boolean;
  joins: boolean;
};

export const ballsPerPip = 2;
export const pairScale = 0.85;

const longestStretch = 1.15;
const smallestScale = 0.06;

const swellRise: RangeType = { low: 0, high: 0.25 };
const swellFall: RangeType = { low: 0.5, high: 0.85 };
const swellAlone = 0.25;
const swellInCrowd = 0.5;
const crowdReach = 3;
const crowdExponent = 0.6;

const budGrowth: RangeType = { low: 0, high: 0.15 };
const joinShrink: RangeType = { low: 0.6, high: 0.9 };

const getMiddle = ({ head, tail }: MovingPipType): PositionType => ({
  x: (head.x + tail.x) / 2,
  y: (head.y + tail.y) / 2,
});

const getCrowd = (
  pip: MovingPipType,
  movingPips: MovingPipType[],
  pipRadius: number,
) => {
  let crowd = 0;
  for (const otherPip of movingPips) {
    if (otherPip === pip) continue;
    const distance = getDistance(getMiddle(pip), getMiddle(otherPip));
    crowd += Math.max(1 - distance / (crowdReach * pipRadius), 0) ** 2;
  }
  return crowd;
};

export const getPipBalls = ({
  pip,
  movingPips,
  pipRadius,
}: {
  pip: MovingPipType;
  movingPips: MovingPipType[];
  pipRadius: number;
}): BallType[] => {
  const { head, tail, phase, buds, joins } = pip;
  const swelling = smoothstep(swellRise, phase) - smoothstep(swellFall, phase);
  const crowd = getCrowd(pip, movingPips, pipRadius);
  const swell = Math.sqrt(
    1 + swelling * (swellAlone + swellInCrowd * crowd ** crowdExponent),
  );

  const growth = buds ? Math.sqrt(getShare(budGrowth, phase)) : 1;
  const shrink = joins ? Math.sqrt(1 - getShare(joinShrink, phase)) : 1;
  const scale = pairScale * swell * growth * shrink;
  const drawnScale = scale < smallestScale ? 0 : scale;

  const distance = getDistance(head, tail);
  const longestDistance = longestStretch * swell * pipRadius;
  const kept = distance > longestDistance ? longestDistance / distance : 1;
  return [
    { ...head, scale: drawnScale },
    {
      x: head.x + (tail.x - head.x) * kept,
      y: head.y + (tail.y - head.y) * kept,
      scale: drawnScale,
    },
  ];
};
