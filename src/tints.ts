import { useEffect, useState } from 'react';

const blendModes = {
  multiply: 'multiply',
  screen: 'screen',
  difference: 'difference',
} as const;

export type TintType = {
  mode: (typeof blendModes)[keyof typeof blendModes];
  color: string;
};

const unreadableColor = 'transparent';
const opaqueHex = /^#(\w\w)(\w\w)(\w\w)$/;

const getOpaqueChannels = (color: string) => {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return undefined;
  context.fillStyle = unreadableColor;
  context.fillStyle = color;
  const channels = String(context.fillStyle).match(opaqueHex);
  if (!channels) return undefined;
  return channels.slice(1).map((channel) => parseInt(channel, 16) / 255);
};

const getCssColor = (channels: number[]) =>
  `rgb(${channels.map((channel) => channel * 255).join(' ')})`;

const getTints = ({
  pipColor,
  backgroundColor,
}: {
  pipColor: string;
  backgroundColor: string;
}): TintType[] | undefined => {
  const pip = getOpaqueChannels(pipColor);
  const background = getOpaqueChannels(backgroundColor);
  if (!pip || !background) return undefined;

  const gaps = pip.map((channel, index) => background[index] - channel);
  const multiply = gaps.map((gap, index) =>
    gap >= 0 ? gap / (1 - pip[index] || 1) : -gap,
  );
  const screen = gaps.map((gap, index) => (gap >= 0 ? pip[index] : 0));
  const difference = gaps.map((gap, index) => (gap < 0 ? pip[index] : 0));

  const tints: TintType[] = [];
  if (multiply.some((channel) => channel < 1))
    tints.push({ mode: blendModes.multiply, color: getCssColor(multiply) });
  if (screen.some((channel) => channel > 0))
    tints.push({ mode: blendModes.screen, color: getCssColor(screen) });
  if (difference.some((channel) => channel > 0))
    tints.push({ mode: blendModes.difference, color: getCssColor(difference) });
  return tints;
};

export const useTints = ({
  pipColor,
  backgroundColor,
}: {
  pipColor: string;
  backgroundColor: string;
}) => {
  const [tints, setTints] = useState<TintType[]>();

  useEffect(() => {
    setTints(getTints({ pipColor, backgroundColor }));
  }, [pipColor, backgroundColor]);

  return tints;
};
