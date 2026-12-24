import { writeFileSync } from 'node:fs';
import { variantCount } from '../src/behaviors/squash/recording';
import { makeRandom } from '../src/motion/random';
import { getEncodedFrames } from './squash/getEncodedFrames';
import { getFittedBalls } from './squash/getFittedBalls';
import { getKeepers } from './squash/getKeepers';
import { getSimulatedRings } from './squash/getSimulatedRings';
import { faces, transitions } from './squash/transitions';

const file = new URL('../src/behaviors/squash/baked.ts', import.meta.url);
const seedStride = 7919;

const lines = [
  "import { DiceValue } from '../../dicePoses';",
  '',
  'export const keepers: Record<DiceValue, number[]> = {',
];
for (const { face, balls } of getKeepers()) {
  lines.push(`  '${face}': [${balls.join(', ')}],`);
}
lines.push(
  '};',
  '',
  'export const transitions: Record<',
  '  DiceValue,',
  '  Partial<Record<DiceValue, { moves: number[]; frames: string }>>',
  '> = {',
);

let seed = 0;
for (const face of faces) {
  lines.push(`  '${face}': {`);
  for (const { from, to, moves, routes } of transitions) {
    if (from !== face) continue;

    let frames = '';
    for (let variant = 0; variant < variantCount; variant++) {
      seed += seedStride;
      const rings = getSimulatedRings(routes, makeRandom(seed));
      frames += getEncodedFrames(routes.length, getFittedBalls(routes, rings));
    }
    lines.push(
      `    '${to}': {`,
      `      moves: [${moves.join(', ')}],`,
      '      frames:',
      `        '${frames}',`,
      '    },',
    );
    console.log(`${from} to ${to}`);
  }
  lines.push('  },');
}
lines.push('};', '');

writeFileSync(file, lines.join('\n'));
