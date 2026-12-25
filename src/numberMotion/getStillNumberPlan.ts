import { DiceLetteringType } from '../diceLetterings';
import { easings } from '../motion/easing';
import { getValueAt } from '../motion/timeline';
import { NumberPlanType, numberChangeDuration } from './getNumberPlan';
import { getNumberStrands } from './getNumberStrands';

const fadeDuration = 150;

export const getStillNumberPlan = ({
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
}): NumberPlanType => ({
  value,
  strands: getNumberStrands({ value, lettering, size }).map((strand, index) =>
    strand.map(({ x, y, scale }, ball) => {
      const last = getValueAt(lastPlan.strands[index][ball], lastPlanTime);
      return [
        { time: 0, value: last },
        { time: fadeDuration, value: last },
        { time: fadeDuration, value: [x, y, scale] },
        { time: numberChangeDuration, value: [x, y, scale] },
      ];
    }),
  ),
  opacity: [
    {
      time: 0,
      value: getValueAt(lastPlan.opacity, lastPlanTime),
      easing: easings.easeInOut,
    },
    { time: fadeDuration, value: [0], easing: easings.easeInOut },
    { time: fadeDuration * 2, value: [1] },
    { time: numberChangeDuration, value: [1] },
  ],
});
