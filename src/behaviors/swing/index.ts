import { DiceValue, pips } from '../../dicePoses';
import { ChainLegType, chainDelay, getChain } from '../../motion/chain';
import { easings } from '../../motion/easing';
import { LegType, getDistance } from '../../motion/leg';
import { getRandomBetween, makeRandom } from '../../motion/random';
import { RangeType } from '../../motion/range';
import { getSampleTimes } from '../../motion/timeline';
import { BallType, BehaviorType, DimensionsType } from '../../plan';
import { getSampledPlan } from './getSampledPlan';
import { getStrandRestBalls } from './getStrandRestBalls';
import {
  getLegsByStep,
  getShownFaces,
  getStepAt,
  sampleInterval,
  stepDuration,
} from './steps';

type TailType = { size: number; length: number };

const seedFactor = 31;
const tailSeed = 0x5bd1e995;

const ballScales = [1, 0.9, 0.8, 0.7];
const ballsPerStrand = ballScales.length;
const ballDelay = chainDelay / (ballsPerStrand - 1);
const ballGapInPips = 0.7;

const tailSize: RangeType = { low: 0.95, high: 1.1 };
const tailLength: RangeType = { low: 0.8, high: 1 };
const lump: RangeType = { low: 0.75, high: 1.25 };

const haloTiming = {
  rise: 120,
  riseEasing: easings.easeOut,
  fade: 200,
  fadeEasing: easings.easeInOut,
};

const getRadii = ({ pipSize }: DimensionsType) =>
  pips.flatMap(() => ballScales.map((scale) => (pipSize / 2) * scale));

const getRestBalls = (value: DiceValue, { size }: DimensionsType) =>
  getStrandRestBalls({ value, size, ballsPerStrand });

const getSeed = (from: DiceValue, faces: DiceValue[]) => {
  let seed: number = from;
  for (const face of faces) seed = seed * seedFactor + face;
  return seed;
};

const getChainLeg = ({
  leg,
  tail,
  pipSize,
  random,
}: {
  leg: LegType;
  tail: TailType;
  pipSize: number;
  random: () => number;
}): ChainLegType => {
  const { from, control, to } = leg;
  const curveLength =
    (getDistance(from, to) +
      getDistance(from, control) +
      getDistance(control, to)) /
    2;
  return {
    ...leg,
    ballGap: (ballGapInPips * pipSize) / curveLength,
    ballDelay: ballDelay * tail.length,
    ballSizes: ballScales.map((_, ball) =>
      ball ? tail.size * getRandomBetween(random, lump) : 1,
    ),
  };
};

const getChainLegsByStep = (
  from: DiceValue,
  faces: DiceValue[],
  { size, pipSize }: DimensionsType,
) => {
  const seed = getSeed(from, faces);
  const tailRandom = makeRandom(seed ^ tailSeed);
  const tails = pips.map(() => ({
    size: getRandomBetween(tailRandom, tailSize),
    length: getRandomBetween(tailRandom, tailLength),
  }));
  const legsByStep = getLegsByStep({
    from,
    faces,
    longestTailDelay: chainDelay,
    size,
    random: makeRandom(seed),
  });
  return legsByStep.map((legs) =>
    legs.map(
      (leg, strand) =>
        leg &&
        getChainLeg({ leg, tail: tails[strand], pipSize, random: tailRandom }),
    ),
  );
};

const getStrandSamples = ({
  legs,
  startBalls,
  times,
}: {
  legs: (ChainLegType | undefined)[];
  startBalls: BallType[];
  times: number[];
}) => {
  const samples = startBalls.map((ball) => [ball]);
  let { x, y } = startBalls[0];
  for (const time of times.slice(1)) {
    const leg = legs[getStepAt(time, legs.length)];
    const balls = leg
      ? getChain(leg, time)
      : startBalls.map(() => ({ x, y, scale: 0 }));
    balls.forEach((ball, index) => samples[index].push(ball));
    if (leg) ({ x, y } = leg.to);
  }
  return samples;
};

export const swingBehavior: BehaviorType = {
  getRadii,
  getRestBalls,

  getPlan: (roll) => {
    const { from, facesPlayed, isLanding, dimensions } = roll;
    const faces = getShownFaces(roll);
    const duration = faces.length * stepDuration;
    const times = getSampleTimes({ duration, interval: sampleInterval });
    const legsByStep = getChainLegsByStep(from, faces, dimensions);
    const startBalls = getRestBalls(from, dimensions);

    const samples = pips.flatMap((_, strand) =>
      getStrandSamples({
        legs: legsByStep.map((legs) => legs[strand]),
        startBalls: startBalls.slice(
          strand * ballsPerStrand,
          (strand + 1) * ballsPerStrand,
        ),
        times,
      }),
    );

    return getSampledPlan({
      duration,
      times,
      samples,
      radii: getRadii(dimensions),
      pipSize: dimensions.pipSize,
      endBalls: getRestBalls(faces[faces.length - 1], dimensions),
      facesPlayed,
      isLanding,
      haloTiming,
    });
  },
};
