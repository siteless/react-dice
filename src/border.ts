import { lerp } from './motion/range';

export const keptBorderShare = 0.3;

const rimWidth = 1;
const rimInk = 0.88;
const layerCount = 8;
const innermostInk = 1.13;
const outermostInk = 4;

const taper = 0.35;
const bend = 0.35;
const straightShare = 1 - taper - bend;
const pathDecimals = 4;

const corners = [
  { x: 0, y: 0, ink: 1.5, into: { x: 0, y: -1 }, out: { x: 1, y: 0 } },
  { x: 1, y: 0, ink: 0.5, into: { x: 1, y: 0 }, out: { x: 0, y: 1 } },
  { x: 1, y: 1, ink: 1.5, into: { x: 0, y: 1 }, out: { x: -1, y: 0 } },
  { x: 0, y: 1, ink: 0.5, into: { x: -1, y: 0 }, out: { x: 0, y: -1 } },
];

const getPathNumber = (value: number) => Number(value.toFixed(pathDecimals));

export const getRoundedOutline = (radius: number) => {
  const near = getPathNumber(radius);
  const far = getPathNumber(1 - radius);
  const arc = `A ${radius} ${radius} 0 0 1`;
  return [
    `M 0 ${far}`,
    `L 0 ${near} ${arc} ${near} 0`,
    `L ${far} 0 ${arc} 1 ${near}`,
    `L 1 ${far} ${arc} ${far} 1`,
    `L ${near} 1 ${arc} 0 ${far}`,
    'Z',
  ].join(' ');
};

export const getCornerInkPath = ({
  size,
  inset,
  borderWidth,
  borderRadius,
}: {
  size: number;
  inset: number;
  borderWidth: number;
  borderRadius: number;
}) => {
  const innerSize = size - inset * 2;
  const innerRadius = Math.max(borderRadius - inset, 0);
  const roundedDepth = innerRadius * (Math.SQRT2 - 1);

  return corners
    .map(({ x, y, ink, into, out }) => {
      const depth = roundedDepth + ink * borderWidth;
      const spread = Math.min(
        (depth * Math.SQRT2) / straightShare,
        innerSize / 2,
      );
      const bendStart = spread * (1 - taper);
      const bendEnd = spread * straightShare;
      const apex = bendEnd / 2;

      const getPoint = (intoDistance: number, outDistance: number) => {
        const pointX =
          inset + x * innerSize + into.x * intoDistance + out.x * outDistance;
        const pointY =
          inset + y * innerSize + into.y * intoDistance + out.y * outDistance;
        return `${getPathNumber(pointX)} ${getPathNumber(pointY)}`;
      };

      return [
        'M',
        getPoint(-spread, 0),
        'C',
        getPoint(-bendStart, 0),
        getPoint(-bendEnd, 0),
        getPoint(-apex, apex),
        'C',
        getPoint(0, bendEnd),
        getPoint(0, bendStart),
        getPoint(0, spread),
        'L',
        getPoint(inset, spread),
        getPoint(inset, -inset),
        getPoint(-spread, -inset),
        'Z',
      ].join(' ');
    })
    .join(' ');
};

export const getBorderLayers = ({
  size,
  borderWidth,
  borderRadius,
  hasCornerInk,
}: {
  size: number;
  borderWidth: number;
  borderRadius: number;
  hasCornerInk: boolean;
}) => {
  const layers = [{ width: borderWidth + rimWidth, ink: rimInk }];
  for (let layer = 0; layer < layerCount; layer++) {
    const share = layer / (layerCount - 1);
    layers.push({
      width: borderWidth * lerp(1, keptBorderShare, share),
      ink: lerp(innermostInk, outermostInk, share),
    });
  }

  let inkSoFar = 0;
  return layers.map(({ width, ink }) => {
    const opacity = 1 - 2 ** (inkSoFar - ink);
    inkSoFar = ink;
    const cornerPath = hasCornerInk
      ? getCornerInkPath({ size, inset: width, borderWidth, borderRadius })
      : undefined;
    return { width, opacity, cornerPath };
  });
};
