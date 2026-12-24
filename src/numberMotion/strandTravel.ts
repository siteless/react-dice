import { ChainLegType, chainDelay, getChain } from '../motion/chain';
import {
  getBowedControl,
  getDistance,
  getRandomBow,
  getRandomDuration,
  makeRandomSpring,
  makeSpring,
} from '../motion/leg';
import { lerp, smoothstep } from '../motion/range';
import { StrandType, getBallRadius, getIsShown } from './getNumberStrands';

const travel = {
  startDelay: 40,
  randomDelay: 50,
  duration: 420,
  vanishingDurationShare: 0.75,
  tailLengthInBalls: 7,
  tailEndScale: 0.8,
};
const gather = { duration: 200, durationWhenAppearing: 50 };
const spread = {
  start: 150,
  delayAcrossStrand: 60,
  duration: 380,
  getProgress: makeSpring({ damping: 7.5, frequency: 4.2 }),
};
const leaveOldSize = { low: 0, high: 80 };
const reachNewSize = { low: 250, high: 600 };
const neighborPullExponent = 1.1;

const getOffsetFromLead = (strand: StrandType, position: number) => {
  const index = Math.min(Math.floor(position), strand.length - 2);
  const before = strand[index];
  const after = strand[index + 1];
  return {
    x: lerp(before.x, after.x, position - index) - strand[0].x,
    y: lerp(before.y, after.y, position - index) - strand[0].y,
  };
};

export const getStrandTravel = ({
  index,
  from,
  to,
  size,
  random,
}: {
  index: number;
  from: StrandType;
  to: StrandType;
  size: number;
  random: () => number;
}) => {
  const appears = !getIsShown(from);
  const vanishes = !getIsShown(to);

  const tailCount = from.length - 1;
  const distance = Math.max(getDistance(from[0], to[0]), size / 10);
  const delay = random() * travel.randomDelay;
  const bow = getRandomBow(random);

  const leg: ChainLegType = {
    start: appears ? delay : delay + travel.startDelay,
    duration:
      getRandomDuration(random, travel.duration) *
      (vanishes ? travel.vanishingDurationShare : 1),
    from: from[0],
    control: getBowedControl({ from: from[0], to: to[0], bow }),
    to: to[0],
    getProgress: makeRandomSpring(random),
    ballGap:
      (travel.tailLengthInBalls * getBallRadius(size)) / (tailCount * distance),
    ballDelay: chainDelay / tailCount,
    ballSizes: from.map((_, ball) =>
      lerp(1, travel.tailEndScale, ball / tailCount),
    ),
    buds: appears,
    joins: vanishes,
  };

  return { index, from, to, leg, delay, appears, vanishes };
};

export type StrandTravelType = ReturnType<typeof getStrandTravel>;

export const getLeadPosition = ({ leg }: StrandTravelType, time: number) =>
  getChain(leg, time)[0];

export const getStrandAt = ({
  travel: { from, to, leg, delay, appears, vanishes },
  neighbor,
  time,
}: {
  travel: StrandTravelType;
  neighbor: StrandTravelType;
  time: number;
}): StrandType => {
  const tailCount = from.length - 1;
  const gatherDuration = appears
    ? gather.durationWhenAppearing
    : gather.duration;
  const gathered = smoothstep({ low: 0, high: delay + gatherDuration }, time);
  const leftOldSize = smoothstep(leaveOldSize, time);
  const reachedNewSize = smoothstep(reachNewSize, time);

  const chain = getChain(leg, time);
  const lead = chain[0];
  const neighborLead = getLeadPosition(neighbor, time);

  return chain.map(({ x, y }, ball) => {
    const ballDelay = ball * (spread.delayAcrossStrand / tailCount);
    const spreadOut = vanishes
      ? 0
      : spread.getProgress(
          (time - spread.start - delay - ballDelay) / spread.duration,
        );
    const oldOffset = getOffsetFromLead(from, ball * (1 - gathered));
    const newOffset = getOffsetFromLead(to, ball * spreadOut);
    const neighborPull =
      (ball / tailCount) ** neighborPullExponent *
      lead.scale *
      gathered *
      (1 - spreadOut);
    const travelScale = lead.scale * lerp(leg.ballSizes[ball], 1, spreadOut);

    return {
      x:
        x +
        oldOffset.x +
        newOffset.x +
        (neighborLead.x - lead.x) * neighborPull,
      y:
        y +
        oldOffset.y +
        newOffset.y +
        (neighborLead.y - lead.y) * neighborPull,
      scale: lerp(
        lerp(from[ball].scale, travelScale, leftOldSize),
        to[ball].scale,
        reachedNewSize,
      ),
    };
  });
};
