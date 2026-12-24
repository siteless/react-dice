import {
  DiceValue,
  PipsType,
  dicePoseTransitions,
  dicePoses,
  pips,
} from '../dicePoses';

export type RouteType = {
  from: PipsType;
  to: PipsType;
  buds: boolean;
  joins: boolean;
};

export type OwnersType = (PipsType | undefined)[];

export const getFacePips = (value: DiceValue) =>
  pips.filter((pip) => dicePoses[value][pip]);

export const getFacePositions = (value: DiceValue) =>
  getFacePips(value).map((pip) => dicePoses[value][pip]!);

export const getTargetPips = ({
  from,
  to,
  pip,
}: {
  from: DiceValue;
  to: DiceValue;
  pip: PipsType;
}) => {
  const targets = dicePoseTransitions[from][to][pip];
  if (!targets) return [];
  return Array.isArray(targets) ? targets : [targets];
};

export const getRestOwners = (value: DiceValue): OwnersType => {
  const facePips = getFacePips(value);
  return pips.map((_, slot) => facePips[slot]);
};

export const getRestPositions = (value: DiceValue) => {
  const positions = getFacePositions(value);
  return pips.map((_, slot) => positions[slot % positions.length]);
};

export const getRoutes = ({
  from,
  to,
  owners,
  homes,
}: {
  from: DiceValue;
  to: DiceValue;
  owners: OwnersType;
  homes?: OwnersType;
}): RouteType[] => {
  const routes: (RouteType & { leadsHome: boolean })[] = [];
  owners.forEach((owner, slot) => {
    if (!owner) return;
    const targets = getTargetPips({ from, to, pip: owner });
    const home = targets.find((target) => target === homes?.[slot]);
    for (const target of targets) {
      routes.push({
        from: owner,
        to: target,
        buds: target !== (home ?? targets[0]),
        joins: false,
        leadsHome: target === home,
      });
    }
  });

  return routes.map(({ leadsHome, ...route }) => {
    const arriving = routes.filter(({ to }) => to === route.to);
    const main = arriving.find((other) => other.leadsHome) ?? arriving[0];
    return { ...route, joins: route.from !== main.from };
  });
};

export const getRouteBySlot = ({
  routes,
  owners,
  homes,
}: {
  routes: RouteType[];
  owners: OwnersType;
  homes?: OwnersType;
}) => {
  const routeBySlot = owners.map((owner) =>
    routes.find(({ from, buds }) => from === owner && !buds),
  );
  for (const route of routes) {
    if (!route.buds) continue;
    const freeSlots = pips
      .map((_, slot) => slot)
      .filter((slot) => !routeBySlot[slot]);
    const homeSlot = freeSlots.find((slot) => homes?.[slot] === route.to);
    routeBySlot[homeSlot ?? freeSlots[0]] = route;
  }
  return routeBySlot;
};

export const getNextOwners = (
  routeBySlot: (RouteType | undefined)[],
): OwnersType =>
  routeBySlot.map((route) => (route?.joins ? undefined : route?.to));
