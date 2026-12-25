import { DiceValue } from './dicePoses';
import { easings } from './motion/easing';
import { StopType } from './plan';

const growDuration = 180;
const holdDuration = 700;
const inset = 0.29;
const widthPerPip = 2 / 3;

export const crossValue: DiceValue = 1;
export const crossText = 'X';

export const crossDuration = growDuration + holdDuration + growDuration;

export const crossStops: StopType[] = [
  { time: 0, value: [0], easing: easings.easeOut },
  { time: growDuration, value: [1] },
  { time: growDuration + holdDuration, value: [1], easing: easings.ease },
  { time: crossDuration, value: [0] },
];

export const getCrossPathProps = (size: number, pipSize: number) => {
  const near = size * inset;
  const far = size - near;
  return {
    d: `M ${near} ${near} L ${far} ${far} M ${far} ${near} L ${near} ${far}`,
    strokeWidth: pipSize * widthPerPip,
    strokeLinecap: 'round' as const,
  };
};
