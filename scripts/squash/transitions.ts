import { getTargetPips } from '../../src/behaviors/routes';
import {
  BodyRouteType,
  getBodyPips,
  getBodyRoutes,
} from '../../src/behaviors/squash/bodyRoutes';
import { DiceValue, dicePoses, pips } from '../../src/dicePoses';
import { getOrders } from '../../src/motion/getOrders';
import { getDistance } from '../../src/motion/leg';

type TransitionType = {
  from: DiceValue;
  to: DiceValue;
  moves: number[];
  routes: BodyRouteType[];
};

export const faces: DiceValue[] = [1, 2, 3, 4, 5, 6];

const unlistedMoveCost = 1;
const missingLinkCost = 1;
const costTolerance = 1e-9;

const orders = getOrders(pips.map((_, body) => body));

const getMoves = (from: DiceValue, to: DiceValue) => {
  const fromPips = getBodyPips(from);
  const toPips = getBodyPips(to);
  const links = pips.flatMap((pip) =>
    getTargetPips({ from, to, pip }).map((target) => ({ pip, target })),
  );

  const moveCosts = fromPips.map((fromPip) =>
    toPips.map((toPip) => {
      const distance = getDistance(
        dicePoses[from][fromPip]!,
        dicePoses[to][toPip]!,
      );
      const isListed = links.some(
        ({ pip, target }) => pip === fromPip && target === toPip,
      );
      return isListed ? distance : distance + unlistedMoveCost;
    }),
  );

  const getCost = (moves: number[]) => {
    let cost = 0;
    moves.forEach((toBody, fromBody) => {
      cost += moveCosts[fromBody][toBody];
    });
    const missingLinks = links.filter(
      ({ pip, target }) =>
        !moves.some(
          (toBody, fromBody) =>
            fromPips[fromBody] === pip && toPips[toBody] === target,
        ),
    );
    return cost + missingLinks.length * missingLinkCost;
  };

  let bestMoves = orders[0];
  let lowestCost = Infinity;
  for (const moves of orders) {
    const cost = getCost(moves);
    if (cost >= lowestCost - costTolerance) continue;
    bestMoves = moves;
    lowestCost = cost;
  }
  return bestMoves;
};

export const transitions: TransitionType[] = faces.flatMap((from) =>
  faces
    .filter((to) => to !== from)
    .map((to) => {
      const moves = getMoves(from, to);
      return { from, to, moves, routes: getBodyRoutes({ from, to, moves }) };
    }),
);
