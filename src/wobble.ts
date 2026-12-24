import { totalAnimationDuration } from './dicePoses';
import { getBallMoments, getSimplifiedStops } from './motion/timeline';
import { PlanType, StopType } from './plan';

const largestStretch = 0.0075;
const flowSensitivity = 10;
const springFrequency = 2 * Math.PI * 0.007;
const springDamping = 0.35;
const springSubsteps = 8;
const settleDuration = 120;
const wobbleTolerance = [2, 0.002];

const getFlows = (plan: PlanType, radii: number[], size: number) => {
  const speedUnit = size / totalAnimationDuration;
  const momentsByBall = plan.balls.map(({ motion }) =>
    getBallMoments(motion, plan.duration),
  );

  return momentsByBall[0].map(({ time }, index) => {
    let mass = 0;
    let xx = 0;
    let yy = 0;
    let xy = 0;
    momentsByBall.forEach((moments, ball) => {
      const { scale, velocity } = moments[index];
      const ballMass = (radii[ball] * scale) ** 2;
      mass += ballMass;
      xx += ballMass * velocity.x * velocity.x;
      yy += ballMass * velocity.y * velocity.y;
      xy += ballMass * velocity.x * velocity.y;
    });
    return {
      time,
      x: (xx - yy) / mass / speedUnit ** 2,
      y: (2 * xy) / mass / speedUnit ** 2,
    };
  });
};

const getTargetStretch = (flow: { x: number; y: number }) => {
  const strength = Math.hypot(flow.x, flow.y);
  if (!strength) return { x: 0, y: 0 };

  const pull = Math.tanh(flowSensitivity * strength);
  return {
    x: (flow.x / strength) * largestStretch * pull,
    y: (flow.y / strength) * largestStretch * pull,
  };
};

const getSpringAcceleration = (distance: number, velocity: number) =>
  springFrequency ** 2 * distance -
  2 * springDamping * springFrequency * velocity;

export const getWobbleStops = ({
  plan,
  radii,
  size,
}: {
  plan: PlanType;
  radii: number[];
  size: number;
}): StopType[] => {
  const stretch = { x: 0, y: 0 };
  const velocity = { x: 0, y: 0 };
  let angle = 0;
  let lastTime = 0;

  const stops = getFlows(plan, radii, size).map(({ time, ...flow }) => {
    const target = getTargetStretch(flow);
    const substep = (time - lastTime) / springSubsteps;
    lastTime = time;
    for (let index = 0; index < springSubsteps; index++) {
      velocity.x +=
        getSpringAcceleration(target.x - stretch.x, velocity.x) * substep;
      velocity.y +=
        getSpringAcceleration(target.y - stretch.y, velocity.y) * substep;
      stretch.x += velocity.x * substep;
      stretch.y += velocity.y * substep;
    }

    const settling = Math.min(1, (plan.duration - time) / settleDuration);
    const amount = Math.hypot(stretch.x, stretch.y) * settling;
    const turn = (Math.atan2(stretch.y, stretch.x) * 90) / Math.PI;
    angle = turn + 180 * Math.round((angle - turn) / 180);
    return { time, value: [angle, amount] };
  });
  return getSimplifiedStops(stops, wobbleTolerance);
};

export const getWobbleTransform = ([angle, stretch]: number[]) => {
  const scale = 1 + stretch;
  return `rotate(${angle}deg) scale(${scale}, ${
    1 / scale
  }) rotate(${-angle}deg)`;
};
