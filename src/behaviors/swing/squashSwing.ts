import { DiceValue, pips } from '../../dicePoses';
import { easings } from '../../motion/easing';
import { LegType, getLegPosition } from '../../motion/leg';
import { getRandomBetween } from '../../motion/random';
import { RangeType, getShare, lerp } from '../../motion/range';
import { getSampleTimes } from '../../motion/timeline';
import { BallType, BehaviorType, DimensionsType } from '../../plan';
import {
  MovingPipType,
  ballsPerPip,
  getPipBalls,
  pairScale,
} from './getPipBalls';
import { getSampledPlan } from './getSampledPlan';
import { getStrandRestBalls } from './getStrandRestBalls';
import {
  getLegsByStep,
  getShownFaces,
  getStepAt,
  sampleInterval,
  stepDuration,
} from './steps';

type SoftLegType = LegType & { tailDelay: number };

const tailDelay: RangeType = { low: 45, high: 65 };
const splitIntoPair: RangeType = { low: 0, high: 40 };
const joinIntoOne: RangeType = { low: 20, high: 100 };
const haloTiming = {
  rise: 20,
  riseEasing: easings.ease,
  fade: 60,
  fadeEasing: easings.ease,
};

const getRadii = ({ pipSize }: DimensionsType) =>
  Array.from({ length: pips.length * ballsPerPip }, () => pipSize / 2);

const getRestBalls = (value: DiceValue, { size }: DimensionsType) =>
  getStrandRestBalls({ value, size, ballsPerStrand: ballsPerPip });

const getMovingPip = (leg: SoftLegType, time: number): MovingPipType => {
  const phase = (time - leg.start) / leg.duration;
  const tailPhase = (time - leg.tailDelay - leg.start) / leg.duration;
  return {
    head: getLegPosition(leg, leg.getProgress(phase)),
    tail: getLegPosition(leg, leg.getProgress(tailPhase)),
    phase,
    buds: leg.buds,
    joins: leg.joins,
  };
};

const getSoftLegsByStep = (
  from: DiceValue,
  faces: DiceValue[],
  size: number,
) => {
  const legsByStep = getLegsByStep({
    from,
    faces,
    longestTailDelay: tailDelay.high,
    size,
    random: Math.random,
  });
  return legsByStep.map((legs) =>
    legs.map(
      (leg) =>
        leg && {
          ...leg,
          tailDelay: getRandomBetween(Math.random, tailDelay),
        },
    ),
  );
};

const getSamples = ({
  legsByStep,
  startBalls,
  times,
  duration,
  facesPlayed,
  isLanding,
  pipRadius,
}: {
  legsByStep: (SoftLegType | undefined)[][];
  startBalls: BallType[];
  times: number[];
  duration: number;
  facesPlayed: number;
  isLanding: boolean;
  pipRadius: number;
}) => {
  const samples: BallType[][] = startBalls.map(() => []);
  let balls = startBalls;
  for (const time of times) {
    const legs = legsByStep[getStepAt(time, legsByStep.length)];
    const pipByStrand = legs.map((leg) => leg && getMovingPip(leg, time));
    const movingPips = pipByStrand.filter((pip) => pip !== undefined);
    const split = Math.min(
      facesPlayed ? 1 : getShare(splitIntoPair, time),
      isLanding ? getShare(joinIntoOne, duration - time) : 1,
    );

    const lastBalls = balls;
    balls = [];
    for (const pip of pipByStrand) {
      if (!pip) {
        const [head, tail] = lastBalls.slice(balls.length);
        balls.push({ ...head, scale: 0 }, { ...tail, scale: 0 });
        continue;
      }
      const [head, tail] = getPipBalls({ pip, movingPips, pipRadius });
      balls.push(
        { ...head, scale: head.scale * lerp(1 / pairScale, 1, split ** 2) },
        { ...tail, scale: tail.scale * split },
      );
    }
    balls.forEach((ball, index) => samples[index].push(ball));
  }
  return samples;
};

export const squashSwingBehavior: BehaviorType = {
  getRadii,
  getRestBalls,

  getPlan: (roll) => {
    const { from, facesPlayed, isLanding, dimensions } = roll;
    const { size, pipSize } = dimensions;
    const faces = getShownFaces(roll);
    const duration = faces.length * stepDuration;
    const times = getSampleTimes({ duration, interval: sampleInterval });
    const samples = getSamples({
      legsByStep: getSoftLegsByStep(from, faces, size),
      startBalls: getRestBalls(from, dimensions),
      times,
      duration,
      facesPlayed,
      isLanding,
      pipRadius: pipSize / 2,
    });

    return getSampledPlan({
      duration,
      times,
      samples,
      radii: getRadii(dimensions),
      pipSize,
      endBalls: getRestBalls(faces[faces.length - 1], dimensions),
      facesPlayed,
      isLanding,
      haloTiming,
    });
  },
};
