import { DiceLetteringType } from '../diceLetterings';
import { BallType } from '../plan';

export type StrandType = BallType[];

const glyphDieSize = 60;
const glyphBallRadius = 6;

export const getBallRadius = (size: number) =>
  (glyphBallRadius * size) / glyphDieSize;

export const getIsShown = (strand: StrandType) =>
  strand.some(({ scale }) => scale > 0);

export const getNumberStrands = ({
  value,
  lettering,
  size,
}: {
  value: number;
  lettering: DiceLetteringType;
  size: number;
}): StrandType[] => {
  const digits = String(value).split('').map(Number);
  const growth = digits.length === 1 ? lettering.singleDigitGrowth : 1;

  const glyphStrands: { x: number; y: number; radius: number }[][] = [];
  let digitX = 0;
  for (const digit of digits) {
    const { width, strands } = lettering.glyphs[digit];
    for (const strand of strands) {
      glyphStrands.push(
        strand.map(([x, y, radius]) => ({ x: digitX + x, y, radius })),
      );
    }
    digitX += width;
  }

  const glyphBalls = glyphStrands.flat();
  const left = Math.min(...glyphBalls.map(({ x, radius }) => x - radius));
  const right = Math.max(...glyphBalls.map(({ x, radius }) => x + radius));
  const middle = (left + right) / 2;
  const unit = (growth * size) / glyphDieSize;

  const strands = glyphStrands.map((strand) =>
    strand.map(({ x, y, radius }) => ({
      x: size / 2 + (x - middle) * unit,
      y: size / 2 + y * unit,
      scale: (radius * growth) / glyphBallRadius,
    })),
  );
  if (digits.length === 2) return strands;

  const hiddenStrands = strands.map((strand) =>
    strand.map(() => ({ ...strand[0], scale: 0 })),
  );
  return [...strands, ...hiddenStrands];
};
