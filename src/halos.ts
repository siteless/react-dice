export type ProfileType = { distance: number; alpha: number }[];

export const coreContrast = 12;

const rampEdge = 0.5;
const rampFoot = 0.75;
const rampAlpha = rampEdge / coreContrast;
const footShares = [0.25, 0.5, 0.75];

const peakReach = 0.8;
const haloSteps = 24;
const fieldThreshold = (1 - 1 / (1 + peakReach) ** 2) ** 3;

export const getBallExtent = (radius: number) =>
  Math.max(radius * (1 + peakReach), radius + rampFoot);

export const getCoreProfile = (radius: number): ProfileType => [
  { distance: 0, alpha: 1 },
  { distance: radius - rampEdge, alpha: 0.5 + rampAlpha },
  { distance: radius + rampEdge, alpha: 0.5 - rampAlpha },
  { distance: radius + rampFoot, alpha: 0 },
];

const getAlphaAt = (profile: ProfileType, distance: number) => {
  const index = profile.findIndex((stop) => stop.distance >= distance);
  if (index === -1) return profile[profile.length - 1].alpha;
  if (index === 0) return profile[0].alpha;

  const start = profile[index - 1];
  const end = profile[index];
  return (
    start.alpha +
    ((end.alpha - start.alpha) * (distance - start.distance)) /
      (end.distance - start.distance)
  );
};

const getMergingAlpha = (distance: number, radius: number) => {
  const reach = radius * (1 + peakReach);
  const field = Math.max(0, 1 - (distance / reach) ** 2) ** 3;
  return 1 - 2 ** (-field / fieldThreshold);
};

const getHaloDistances = (radius: number) => {
  const distances: number[] = [];
  for (let step = 0; step <= haloSteps; step++) {
    distances.push((step / haloSteps) * getBallExtent(radius));
  }
  return distances;
};

export const getMergingProfile = (radius: number): ProfileType =>
  getHaloDistances(radius).map((distance) => ({
    distance,
    alpha: getMergingAlpha(distance, radius),
  }));

export const getHaloProfile = (radius: number): ProfileType => {
  const coreProfile = getCoreProfile(radius);
  const coreDistances = coreProfile.map(({ distance }) => distance);
  const footDistances = footShares.map(
    (share) => radius + rampEdge + share * (rampFoot - rampEdge),
  );
  const distances = new Set([
    ...getHaloDistances(radius),
    ...coreDistances,
    ...footDistances,
  ]);

  return [...distances]
    .filter((distance) => distance >= 0)
    .sort((first, second) => first - second)
    .map((distance) => {
      const coreAlpha = getAlphaAt(coreProfile, distance);
      if (coreAlpha >= 1) return { distance, alpha: 0 };

      const mergingAlpha = getMergingAlpha(distance, radius);
      const alpha = 1 - (1 - mergingAlpha) / (1 - coreAlpha);
      return { distance, alpha: Math.min(Math.max(alpha, 0), 1) };
    });
};
