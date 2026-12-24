import { BodyRouteType } from '../../src/behaviors/squash/bodyRoutes';
import {
  getKeyframeTime,
  recordedKeyframeCount,
} from '../../src/behaviors/squash/recording';
import {
  PositionType,
  pipAnimationDuration,
  pipTailAnimationDelay,
  totalAnimationDuration,
} from '../../src/dicePoses';
import { easings, getEasedProgress } from '../../src/motion/easing';
import { KeyframeType, getKeyframesValue } from '../../src/motion/keyframes';
import { getDistance } from '../../src/motion/leg';
import { getRandomBetween } from '../../src/motion/random';
import { getShare, lerp, smoothstep } from '../../src/motion/range';
import {
  RingType,
  getNearestPoint,
  getSignedDistance,
  pointsPerRing,
  restRadius,
  ringPoints,
} from './rings';

const timestep = 0.1;

const anchorFrequency = 0.09;
const settledAnchorFrequency = 0.2;
const anchorDamping = 0.6;
const settleTime = { low: 0.7, high: 1 };

const edgeStiffness = 0.1;
const tension = 0.0004;
const pressure = 0.01;
const bending = 0.1;
const internalDamping = 0.02;

const adhesion = 0.0008;
const adhesionRange = 1.2 * restRadius;

const loneSwell = 0.25;
const crowdSwell = 0.5;
const crowdExponent = 0.6;
const crowdRange = 3 * restRadius;

const bridgeSearchSteps = 12;
const bridgeSmoothingPasses = 2;
const landingTime = { low: 0.72, high: 1 };

const randomDelay = { low: -10.5, high: 3.5 };
const randomBow = { low: -0.175, high: 0.175 };
const randomLag = { low: 0.85, high: 1.35 };
const randomWobble = { low: 0, high: 0.0015 };

const tailScale = 0.8;
const headScaleKeyframes: KeyframeType[] = [
  { offset: 0, value: 1 },
  { offset: 0.2, value: 1.2 },
  { offset: 0.5, value: 1.1 },
  { offset: 0.8, value: 0.95 },
  { offset: 1, value: 1 },
];
const bloomKeyframes: KeyframeType[] = [
  { offset: 0, value: 0 },
  { offset: 0.2, value: 1 },
  { offset: 0.5, value: 1 },
  { offset: 0.8, value: 0 },
  { offset: 1, value: 0 },
];

const turn = (2 * Math.PI) / pointsPerRing;
const restArea = 0.5 * pointsPerRing * restRadius ** 2 * Math.sin(turn);
const restEdge = 2 * restRadius * Math.sin(Math.PI / pointsPerRing);
const restNormal = 2 * restRadius * Math.sin(turn);
const restCurvature = 2 * restRadius * (1 - Math.cos(turn));

type MovingRingType = RingType & {
  route: BodyRouteType;
  direction: PositionType;
  length: number;
  delay: number;
  bow: number;
  tailDelay: number;
  velocity: RingType;
  force: RingType;
  anchor: RingType;
  anchorVelocity: RingType;
  swell: number;
  crowd: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
};

const getEmptyRing = (): RingType => ({
  x: new Float64Array(pointsPerRing),
  y: new Float64Array(pointsPerRing),
});

const getMovingRing = (
  route: BodyRouteType,
  random: () => number,
): MovingRingType => {
  const { from, to } = route;
  const length = getDistance(from, to);
  const direction = length
    ? { x: (to.x - from.x) / length, y: (to.y - from.y) / length }
    : { x: 0, y: 0 };

  const delay = getRandomBetween(random, randomDelay);
  const bow = getRandomBetween(random, randomBow);
  const lag = getRandomBetween(random, randomLag);
  const wobble = getRandomBetween(random, randomWobble);
  const wobblesPerTurn = random() < 0.5 ? 2 : 3;
  const wobbleStart = random() * 2 * Math.PI;

  const ring = {
    ...getEmptyRing(),
    route,
    direction,
    length,
    delay,
    bow,
    tailDelay: pipTailAnimationDelay * lag,
    velocity: getEmptyRing(),
    force: getEmptyRing(),
    anchor: getEmptyRing(),
    anchorVelocity: getEmptyRing(),
    swell: 1,
    crowd: 0,
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  };
  for (const { index, angle, direction: outward } of ringPoints) {
    const speed = wobble * Math.cos(wobblesPerTurn * angle + wobbleStart);
    ring.x[index] = from.x + outward.x * restRadius;
    ring.y[index] = from.y + outward.y * restRadius;
    ring.velocity.x[index] = outward.x * speed;
    ring.velocity.y[index] = outward.y * speed;
  }
  return ring;
};

const getNormal = (
  ring: RingType,
  { previous, next }: { previous: number; next: number },
) => ({
  x: ring.y[next] - ring.y[previous],
  y: ring.x[previous] - ring.x[next],
});

const getNeighbors = (
  ring: MovingRingType,
  rings: MovingRingType[],
  range: number,
) =>
  rings.filter(
    (other) =>
      other !== ring &&
      ring.left < other.right + range &&
      other.left < ring.right + range &&
      ring.top < other.bottom + range &&
      other.top < ring.bottom + range,
  );

const getRoutePosition = (ring: MovingRingType, time: number) => {
  const { route, direction, length, bow } = ring;
  const progress = getEasedProgress(
    easings.ease,
    getShare({ low: 0, high: pipAnimationDuration }, time),
  );
  const swerve = Math.sin(Math.PI * progress) * bow * length;
  return {
    x: lerp(route.from.x, route.to.x, progress) - direction.y * swerve,
    y: lerp(route.from.y, route.to.y, progress) + direction.x * swerve,
  };
};

const placeAnchors = (ring: MovingRingType, time: number) => {
  const { direction, length, anchor, anchorVelocity } = ring;
  const ringTime = time - ring.delay;
  const head = getRoutePosition(ring, ringTime);
  const tail = getRoutePosition(ring, ringTime - ring.tailDelay);

  const progress = getShare({ low: 0, high: totalAnimationDuration }, ringTime);
  const headScale = getKeyframesValue(headScaleKeyframes, progress);
  const bloom = getKeyframesValue(bloomKeyframes, progress);
  ring.swell = Math.sqrt(
    1 + bloom * (loneSwell + crowdSwell * ring.crowd ** crowdExponent),
  );

  for (const { index, direction: outward } of ringPoints) {
    const forward = length
      ? (1 + outward.x * direction.x + outward.y * direction.y) / 2
      : 1;
    const radius =
      restRadius * ring.swell * lerp(tailScale, headScale, forward);
    const x = lerp(tail.x, head.x, forward) + outward.x * radius;
    const y = lerp(tail.y, head.y, forward) + outward.y * radius;
    anchorVelocity.x[index] = (x - anchor.x[index]) / timestep;
    anchorVelocity.y[index] = (y - anchor.y[index]) / timestep;
    anchor.x[index] = x;
    anchor.y[index] = y;
  }
};

const getArea = (ring: RingType) => {
  let area = 0;
  for (const { index, next } of ringPoints) {
    area += ring.x[index] * ring.y[next] - ring.x[next] * ring.y[index];
  }
  return area / 2;
};

const addOwnForces = (ring: MovingRingType, time: number) => {
  const { x, y, velocity, force, anchor, anchorVelocity, swell } = ring;

  const settled = smoothstep(settleTime, time / totalAnimationDuration);
  const frequency = lerp(anchorFrequency, settledAnchorFrequency, settled);
  const stiffness = frequency ** 2;
  const damping = 2 * anchorDamping * frequency;

  const area = restArea * swell ** 2;
  const edgeLength = restEdge * swell;
  const curvature = restCurvature * swell;
  const push =
    ((pressure * (area - getArea(ring))) / area +
      2 * tension * Math.sin(Math.PI / pointsPerRing)) /
    restNormal;

  for (const point of ringPoints) {
    const { index, previous, next, direction } = point;
    force.x[index] +=
      stiffness * (anchor.x[index] - x[index]) +
      damping * (anchorVelocity.x[index] - velocity.x[index]);
    force.y[index] +=
      stiffness * (anchor.y[index] - y[index]) +
      damping * (anchorVelocity.y[index] - velocity.y[index]);

    const normal = getNormal(ring, point);
    force.x[index] += push * normal.x;
    force.y[index] += push * normal.y;

    force.x[index] +=
      bending *
        (x[previous] + x[next] - 2 * x[index] + curvature * direction.x) +
      internalDamping *
        (velocity.x[previous] + velocity.x[next] - 2 * velocity.x[index]);
    force.y[index] +=
      bending *
        (y[previous] + y[next] - 2 * y[index] + curvature * direction.y) +
      internalDamping *
        (velocity.y[previous] + velocity.y[next] - 2 * velocity.y[index]);

    const edgeX = x[next] - x[index];
    const edgeY = y[next] - y[index];
    const edge = Math.hypot(edgeX, edgeY);
    const pull = (edgeStiffness * (edge - edgeLength) + tension) / edge;
    force.x[index] += pull * edgeX;
    force.y[index] += pull * edgeY;
    force.x[next] -= pull * edgeX;
    force.y[next] -= pull * edgeY;
  }
};

const addAdhesion = (ring: MovingRingType, rings: MovingRingType[]) => {
  const neighbors = getNeighbors(ring, rings, adhesionRange);
  if (!neighbors.length) return;

  for (const point of ringPoints) {
    const { index } = point;
    const nearestPoints = neighbors.map((other) =>
      getNearestPoint(other, ring.x[index], ring.y[index]),
    );
    if (nearestPoints.some(({ isInside }) => isInside)) continue;

    const [nearest] = nearestPoints.sort(
      (first, second) => first.distance - second.distance,
    );
    if (nearest.distance >= adhesionRange || !nearest.distance) continue;

    const normal = getNormal(ring, point);
    const normalLength = Math.hypot(normal.x, normal.y);
    const facing =
      (normal.x * (nearest.x - ring.x[index]) +
        normal.y * (nearest.y - ring.y[index])) /
      (normalLength * nearest.distance);
    if (facing <= 0) continue;

    const closeness = 1 - nearest.distance / adhesionRange;
    const pull = (adhesion * closeness ** 2 * facing) / normalLength;
    ring.force.x[index] += pull * normal.x;
    ring.force.y[index] += pull * normal.y;
  }
};

const getMiddle = (ring: RingType): PositionType => {
  let x = 0;
  let y = 0;
  for (const { index } of ringPoints) {
    x += ring.x[index];
    y += ring.y[index];
  }
  return { x: x / pointsPerRing, y: y / pointsPerRing };
};

const measureCrowds = (rings: MovingRingType[]) => {
  const middles = rings.map(getMiddle);
  rings.forEach((ring, index) => {
    ring.crowd = 0;
    middles.forEach((middle, otherIndex) => {
      if (otherIndex === index) return;
      const distance = getDistance(middle, middles[index]);
      ring.crowd += Math.max(0, 1 - distance / crowdRange) ** 2;
    });
  });
};

const moveRing = (ring: MovingRingType, elapsed: number) => {
  const { x, y, velocity, force } = ring;
  for (const { index } of ringPoints) {
    velocity.x[index] += force.x[index] * elapsed;
    velocity.y[index] += force.y[index] * elapsed;
    x[index] += velocity.x[index] * elapsed;
    y[index] += velocity.y[index] * elapsed;
  }
  force.x.fill(0);
  force.y.fill(0);
  ring.left = Math.min(...x);
  ring.right = Math.max(...x);
  ring.top = Math.min(...y);
  ring.bottom = Math.max(...y);
};

const getSmoothMinimum = (first: number, second: number, radius: number) => {
  const overlap = Math.max(radius - Math.abs(first - second), 0) / radius;
  return Math.min(first, second) - (overlap * overlap * radius) / 4;
};

const getBridgedRing = (
  ring: MovingRingType,
  rings: MovingRingType[],
  radius: number,
): RingType => {
  const neighbors = getNeighbors(ring, rings, radius);
  if (!radius || !neighbors.length) return ring;

  const normals = ringPoints.map((point) => {
    const normal = getNormal(ring, point);
    const length = Math.hypot(normal.x, normal.y);
    return { x: normal.x / length, y: normal.y / length };
  });

  let pushes = normals.map((normal, index) => {
    const getIsBridged = (push: number) => {
      const x = ring.x[index] + normal.x * push;
      const y = ring.y[index] + normal.y * push;
      let distance = push;
      for (const other of neighbors) {
        const otherDistance = getSignedDistance(other, x, y);
        distance = getSmoothMinimum(distance, otherDistance, radius);
      }
      return distance < 0;
    };
    if (!getIsBridged(0)) return 0;

    let low = 0;
    let high = radius;
    for (let step = 0; step < bridgeSearchSteps; step++) {
      const middle = (low + high) / 2;
      if (getIsBridged(middle)) low = middle;
      else high = middle;
    }
    return low;
  });

  for (let pass = 0; pass < bridgeSmoothingPasses; pass++) {
    pushes = ringPoints.map(
      ({ index, previous, next }) =>
        (pushes[previous] + 2 * pushes[index] + pushes[next]) / 4,
    );
  }

  return {
    x: ring.x.map((x, index) => x + normals[index].x * pushes[index]),
    y: ring.y.map((y, index) => y + normals[index].y * pushes[index]),
  };
};

const getRecordedRings = (rings: MovingRingType[], time: number) => {
  const progress = time / totalAnimationDuration;
  const landed = smoothstep(landingTime, progress);
  const bridgeRadius = restRadius * getKeyframesValue(bloomKeyframes, progress);

  return rings.map((ring) => {
    const { to } = ring.route;
    const bridgedRing = getBridgedRing(ring, rings, bridgeRadius);
    const recordedRing = getEmptyRing();
    for (const { index, direction } of ringPoints) {
      const landingX = to.x + direction.x * restRadius;
      const landingY = to.y + direction.y * restRadius;
      recordedRing.x[index] = lerp(bridgedRing.x[index], landingX, landed);
      recordedRing.y[index] = lerp(bridgedRing.y[index], landingY, landed);
    }
    return recordedRing;
  });
};

export const getSimulatedRings = (
  routes: BodyRouteType[],
  random: () => number,
) => {
  const rings = routes.map((route) => getMovingRing(route, random));
  measureCrowds(rings);
  for (const ring of rings) {
    placeAnchors(ring, 0);
    ring.anchorVelocity = getEmptyRing();
    moveRing(ring, 0);
  }

  const ringsByKeyframe: RingType[][] = [];
  for (let keyframe = 1; keyframe <= recordedKeyframeCount; keyframe++) {
    const start = getKeyframeTime(keyframe - 1);
    const end = getKeyframeTime(keyframe);
    const stepCount = Math.round((end - start) / timestep);
    for (let step = 1; step <= stepCount; step++) {
      const time = start + step * timestep;
      measureCrowds(rings);
      for (const ring of rings) {
        placeAnchors(ring, time);
        addOwnForces(ring, time);
      }
      for (const ring of rings) addAdhesion(ring, rings);
      for (const ring of rings) moveRing(ring, timestep);
    }
    ringsByKeyframe.push(getRecordedRings(rings, end));
  }
  return ringsByKeyframe;
};
