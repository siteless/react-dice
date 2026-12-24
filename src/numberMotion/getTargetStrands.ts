import { getOrders } from '../motion/getOrders';
import { StrandType, getIsShown } from './getNumberStrands';

const preferredDistance = 0.3;
const appearOrVanishCost = 10;

const orders = getOrders([0, 1, 2, 3, 4, 5]);

const getCost = (from: StrandType, to: StrandType, size: number) => {
  if (!getIsShown(from) && !getIsShown(to)) return 0;

  const distance = Math.hypot(to[0].x - from[0].x, to[0].y - from[0].y);
  const cost = Math.abs(distance / size - preferredDistance);
  return getIsShown(from) === getIsShown(to) ? cost : cost + appearOrVanishCost;
};

export const getTargetStrands = ({
  from,
  to,
  size,
}: {
  from: StrandType[];
  to: StrandType[];
  size: number;
}) => {
  const costs = from.map((fromStrand) =>
    to.map((toStrand) => getCost(fromStrand, toStrand, size)),
  );

  let bestOrder = orders[0];
  let lowestCost = Infinity;
  for (const order of orders) {
    let cost = 0;
    order.forEach((toStrand, fromStrand) => {
      cost += costs[fromStrand][toStrand];
    });
    if (cost < lowestCost) {
      bestOrder = order;
      lowestCost = cost;
    }
  }
  return bestOrder.map((strand) => to[strand]);
};
