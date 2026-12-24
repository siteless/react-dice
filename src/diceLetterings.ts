import { inkyGlyphs } from './glyphs/inky';
import { smoothGlyphs } from './glyphs/smooth';

export type GlyphType = {
  width: number;
  strands: [x: number, y: number, radius: number][][];
};

export const diceLetterings = {
  smooth: {
    key: 'smooth',
    label: 'Smooth',
    glyphs: smoothGlyphs,
    singleDigitGrowth: 1.36,
  },
  inky: {
    key: 'inky',
    label: 'Inky',
    glyphs: inkyGlyphs,
    singleDigitGrowth: 1.2,
  },
};

export type DiceLetteringType =
  (typeof diceLetterings)[keyof typeof diceLetterings];
