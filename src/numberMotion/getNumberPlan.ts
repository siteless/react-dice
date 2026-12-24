import { DiceLetteringType } from '../diceLetterings';
import { EasingType } from '../motion/easing';
import { getFittedStops } from '../motion/getFittedStops';
import { makeRandom } from '../motion/random';
import { getSampleTimes, getValueAt } from '../motion/timeline';
import { StopType } from '../plan';
import {
  getBallRadius,
  getIsShown,
  getNumberStrands,
} from './getNumberStrands';
import { getStrandNeighbors } from './getStrandNeighbors';
import { getTargetStrands } from './getTargetStrands';
import { StrandTravelType, getStrandAt, getStrandTravel } from './strandTravel';

export type NumberPlanType = {
  value: number;
  strands: StopType[][][];
  opacity: StopType[];
};

export const numberChangeDuration = 800;

const sampleInterval = 5;
const fitTolerance = 0.03;

const fadeOut = { start: 0, end: 80 };
const fadeIn = { start: 310, end: 610 };
const fadedOpacity = 0.36;
const fadeEasing: EasingType = [0.3333, 0, 0.6667, 1];

export const getRestPlan = ({
  value,
  lettering,
  size,
}: {
  value: number;
  lettering: DiceLetteringType;
  size: number;
}): NumberPlanType => ({
  value,
  strands: getNumberStrands({ value, lettering, size }).map((strand) =>
    strand.map(({ x, y, scale }) => [{ time: 0, value: [x, y, scale] }]),
  ),
  opacity: [{ time: 0, value: [1] }],
});

export const getNumberPlan = ({
  value,
  lettering,
  size,
  lastPlan,
  lastPlanTime,
}: {
  value: number;
  lettering: DiceLetteringType;
  size: number;
  lastPlan: NumberPlanType;
  lastPlanTime: number;
}): NumberPlanType => {
  const from = lastPlan.strands.map((strand) =>
    strand.map((stops) => {
      const [x, y, scale] = getValueAt(stops, lastPlanTime);
      return { x, y, scale };
    }),
  );
  const to = getTargetStrands({
    from,
    to: getNumberStrands({ value, lettering, size }),
    size,
  });
  const random = makeRandom(lastPlan.value * 100 + value);

  const travels: StrandTravelType[] = [];
  from.forEach((strand, index) => {
    if (!getIsShown(strand) && !getIsShown(to[index])) return;
    travels.push(
      getStrandTravel({ index, from: strand, to: to[index], size, random }),
    );
  });
  const strandNeighbors = getStrandNeighbors(travels);

  const times = getSampleTimes({
    duration: numberChangeDuration,
    interval: sampleInterval,
  });
  const samples = times.map((time) => {
    const strands = [...to];
    for (const { travel, neighbor } of strandNeighbors) {
      strands[travel.index] = getStrandAt({ travel, neighbor, time });
    }
    return strands;
  });

  const radius = getBallRadius(size);
  const strands = to.map((strand, index) =>
    strand.map((_, ball) =>
      getFittedStops({
        times,
        balls: samples.map((sample) => sample[index][ball]),
        radius,
        tolerance: radius * fitTolerance,
      }),
    ),
  );

  const [opacity] = getValueAt(lastPlan.opacity, lastPlanTime);
  return {
    value,
    strands,
    opacity: [
      { time: fadeOut.start, value: [opacity], easing: fadeEasing },
      { time: fadeOut.end, value: [fadedOpacity] },
      { time: fadeIn.start, value: [fadedOpacity], easing: fadeEasing },
      { time: fadeIn.end, value: [1] },
      { time: numberChangeDuration, value: [1] },
    ],
  };
};
