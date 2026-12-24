import { StrandTravelType, getLeadPosition } from './strandTravel';

const comparedTimes = [120, 200, 280, 360];

const getGap = (travel: StrandTravelType, other: StrandTravelType) => {
  let gap = 0;
  for (const time of comparedTimes) {
    const position = getLeadPosition(travel, time);
    const otherPosition = getLeadPosition(other, time);
    gap += Math.hypot(
      position.x - otherPosition.x,
      position.y - otherPosition.y,
    );
  }
  return gap;
};

const getNearest = (
  waiting: StrandTravelType[],
  joined: StrandTravelType[],
) => {
  let nearest = { travel: waiting[0], neighbor: joined[0] };
  let smallestGap = Infinity;
  for (const travel of waiting) {
    for (const neighbor of joined) {
      const gap = getGap(travel, neighbor);
      if (gap < smallestGap) {
        nearest = { travel, neighbor };
        smallestGap = gap;
      }
    }
  }
  return nearest;
};

export const getStrandNeighbors = (travels: StrandTravelType[]) => {
  const [first] = travels.filter(({ vanishes }) => !vanishes);
  const joined = [first];
  const strandNeighbors: {
    travel: StrandTravelType;
    neighbor: StrandTravelType;
  }[] = [];

  while (joined.length < travels.length) {
    const waiting = travels.filter((travel) => !joined.includes(travel));
    const landing = waiting.filter(({ vanishes }) => !vanishes);
    const nearest = getNearest(landing.length ? landing : waiting, joined);
    strandNeighbors.push(nearest);
    joined.push(nearest.travel);
  }

  strandNeighbors.push({ travel: first, neighbor: joined[1] });
  return strandNeighbors;
};
