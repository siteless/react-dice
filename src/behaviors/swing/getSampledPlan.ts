import { EasingType } from '../../motion/easing';
import { getFittedStops, getBallValue } from '../../motion/getFittedStops';
import { getHasSameValue } from '../../motion/timeline';
import { BallType, PlanType, StopType } from '../../plan';

type HaloTimingType = {
  rise: number;
  riseEasing: EasingType;
  fade: number;
  fadeEasing: EasingType;
};

const tolerancePerPipSize = 0.05;

const getMotionStops = ({
  times,
  balls,
  radius,
  tolerance,
  endBall,
  isLanding,
}: {
  times: number[];
  balls: BallType[];
  radius: number;
  tolerance: number;
  endBall: BallType;
  isLanding: boolean;
}) => {
  const stops = getFittedStops({ times, balls, radius, tolerance });
  const lastStop = stops[stops.length - 1];
  const endStop = { time: lastStop.time, value: getBallValue(endBall) };
  if (!isLanding || getHasSameValue(lastStop, endStop)) return stops;
  return [...stops, endStop];
};

const getHaloStops = ({
  duration,
  facesPlayed,
  isLanding,
  haloTiming: { rise, riseEasing, fade, fadeEasing },
}: {
  duration: number;
  facesPlayed: number;
  isLanding: boolean;
  haloTiming: HaloTimingType;
}): StopType[] => [
  { time: 0, value: [facesPlayed ? 1 : 0], easing: riseEasing },
  { time: rise, value: [1] },
  { time: duration - fade, value: [1], easing: fadeEasing },
  { time: duration, value: [isLanding ? 0 : 1] },
];

const getHiddenHaloStops = (duration: number): StopType[] => [
  { time: 0, value: [0] },
  { time: duration, value: [0] },
];

export const getSampledPlan = ({
  duration,
  times,
  samples,
  radii,
  pipSize,
  endBalls,
  facesPlayed,
  isLanding,
  haloTiming,
}: {
  duration: number;
  times: number[];
  samples: BallType[][];
  radii: number[];
  pipSize: number;
  endBalls: BallType[];
  facesPlayed: number;
  isLanding: boolean;
  haloTiming: HaloTimingType;
}): PlanType => ({
  duration,
  balls: samples.map((balls, index) => ({
    motion: getMotionStops({
      times,
      balls,
      radius: radii[index],
      tolerance: pipSize * tolerancePerPipSize,
      endBall: endBalls[index],
      isLanding,
    }),
    halo: balls.some(({ scale }) => scale > 0)
      ? getHaloStops({ duration, facesPlayed, isLanding, haloTiming })
      : getHiddenHaloStops(duration),
  })),
});
