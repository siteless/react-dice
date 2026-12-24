import { defaultDiceSize } from './dicePoses';

const defaultBorderWidth = 3;
const defaultBorderRadius = 8;

export const diceLooks = {
  basic: {
    isInk: false,
    getBorderWidth: () => defaultBorderWidth,
    getBorderRadius: () => defaultBorderRadius,
  },
  ink: {
    isInk: true,
    getBorderWidth: (size: number) =>
      (defaultBorderWidth * size) / defaultDiceSize,
    getBorderRadius: (size: number) =>
      (defaultBorderRadius * size) / defaultDiceSize,
  },
};

export type DiceLookType = (typeof diceLooks)[keyof typeof diceLooks];
