import { CSSProperties } from 'react';
import { ProfileType, getBallExtent } from './halos';
import { getCssEasing } from './motion/easing';
import { StopType } from './plan';

export type InkType = (alpha: number) => string;

export const blackInk: InkType = (alpha) => `rgb(0 0 0 / ${alpha})`;

export const whiteInk: InkType = (alpha) => `rgb(255 255 255 / ${alpha})`;

export const makeColorInk =
  (color: string): InkType =>
  (alpha) =>
    `color-mix(in srgb, ${color} ${alpha * 100}%, transparent)`;

export const getBallStyle = ({
  radius,
  profile,
  ink,
}: {
  radius: number;
  profile: ProfileType;
  ink: InkType;
}): CSSProperties => {
  const extent = getBallExtent(radius);
  const gradientStops = profile.map(
    ({ distance, alpha }) => `${ink(alpha)} ${distance}px`,
  );

  return {
    position: 'absolute',
    left: -extent,
    top: -extent,
    width: extent * 2,
    height: extent * 2,
    background: `radial-gradient(circle, ${gradientStops.join(', ')})`,
  };
};

export const getBallTransform = ([x, y, scale]: number[]) =>
  `translate(${x}px, ${y}px) scale(${scale})`;

export const animateStops = ({
  element,
  stops,
  duration,
  speed,
  startTime,
  getKeyframe,
}: {
  element: Element | null;
  stops: StopType[];
  duration: number;
  speed: number;
  startTime?: number;
  getKeyframe: (value: number[]) => Keyframe;
}) => {
  if (!element || !stops.length) return undefined;

  const animation = element.animate(
    stops.map(({ time, value, easing }) => ({
      ...getKeyframe(value),
      offset: time / duration,
      easing: easing && getCssEasing(easing),
    })),
    { duration, fill: 'forwards' },
  );
  animation.playbackRate = speed;
  if (startTime !== undefined) animation.startTime = startTime;
  return animation;
};
