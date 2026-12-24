import { PositionType } from '../../src/dicePoses';

export type RingType = { x: Float64Array; y: Float64Array };

export const restRadius = 0.1;
export const radiiPerSide = 1 / restRadius;
export const pointsPerRing = 32;

const highestHarmonic = 8;
const harmonicPrecision = 48;

export const ringPoints = Array.from({ length: pointsPerRing }, (_, index) => {
  const angle = (index / pointsPerRing) * 2 * Math.PI;
  return {
    index,
    previous: (index + pointsPerRing - 1) % pointsPerRing,
    next: (index + 1) % pointsPerRing,
    angle,
    direction: { x: Math.cos(angle), y: Math.sin(angle) },
  };
});

export const getNearestPoint = (ring: RingType, x: number, y: number) => {
  let nearestX = 0;
  let nearestY = 0;
  let nearestSquare = Infinity;
  let isInside = false;
  for (const { index, previous } of ringPoints) {
    const startX = ring.x[previous];
    const startY = ring.y[previous];
    const endX = ring.x[index];
    const endY = ring.y[index];
    const edgeX = endX - startX;
    const edgeY = endY - startY;

    const isBetween = startY > y !== endY > y;
    if (isBetween && x < (edgeX * (y - startY)) / edgeY + startX) {
      isInside = !isInside;
    }

    const along =
      ((x - startX) * edgeX + (y - startY) * edgeY) /
      (edgeX * edgeX + edgeY * edgeY);
    const share = Math.min(Math.max(along, 0), 1);
    const pointX = startX + share * edgeX;
    const pointY = startY + share * edgeY;
    const square = (x - pointX) ** 2 + (y - pointY) ** 2;
    if (square < nearestSquare) {
      nearestX = pointX;
      nearestY = pointY;
      nearestSquare = square;
    }
  }
  return {
    x: nearestX,
    y: nearestY,
    distance: Math.sqrt(nearestSquare),
    isInside,
  };
};

export const getSignedDistance = (ring: RingType, x: number, y: number) => {
  const { distance, isInside } = getNearestPoint(ring, x, y);
  return isInside ? -distance : distance;
};

const getRounded = (value: number) =>
  Math.round(value * harmonicPrecision) / harmonicPrecision;

const getHarmonics = (ring: RingType, center: PositionType) => {
  const harmonics: { frequency: number; real: number; imaginary: number }[] =
    [];
  for (
    let frequency = -highestHarmonic;
    frequency <= highestHarmonic;
    frequency++
  ) {
    let real = 0;
    let imaginary = 0;
    for (const { index } of ringPoints) {
      const angle = (frequency * index * 2 * Math.PI) / pointsPerRing;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const x = (ring.x[index] - center.x) / restRadius;
      const y = (ring.y[index] - center.y) / restRadius;
      real += x * cos + y * sin;
      imaginary += y * cos - x * sin;
    }
    harmonics.push({
      frequency,
      real: getRounded(real / pointsPerRing),
      imaginary: getRounded(imaginary / pointsPerRing),
    });
  }
  return harmonics;
};

export const getSmoothRing = (
  ring: RingType,
  center: PositionType,
): RingType => {
  const harmonics = getHarmonics(ring, center);
  const smoothRing = {
    x: new Float64Array(pointsPerRing),
    y: new Float64Array(pointsPerRing),
  };
  for (const { index } of ringPoints) {
    let x = 0;
    let y = 0;
    for (const { frequency, real, imaginary } of harmonics) {
      const angle = (frequency * index * 2 * Math.PI) / pointsPerRing;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      x += real * cos - imaginary * sin;
      y += real * sin + imaginary * cos;
    }
    smoothRing.x[index] = center.x * radiiPerSide + x;
    smoothRing.y[index] = center.y * radiiPerSide + y;
  }
  return smoothRing;
};
