import { DiceValue, PipsType, PositionType, dicePoses } from '../../dicePoses';
import { getDistance } from '../../motion/leg';
import { OwnersType, RouteType, getFacePips, getRoutes } from '../routes';

type TurnType = (position: PositionType) => PositionType;

const turns: TurnType[] = [
  ({ x, y }) => ({ x, y }),
  ({ x, y }) => ({ x: 1 - y, y: x }),
  ({ x, y }) => ({ x: 1 - x, y: 1 - y }),
  ({ x, y }) => ({ x: y, y: 1 - x }),
  ({ x, y }) => ({ x: 1 - x, y }),
  ({ x, y }) => ({ x, y: 1 - y }),
  ({ x, y }) => ({ x: y, y: x }),
  ({ x, y }) => ({ x: 1 - y, y: 1 - x }),
];

const samePlaceDistance = 0.01;

const getTurnedPip = (value: DiceValue, turn: TurnType, pip: PipsType) => {
  const turnedPosition = turn(dicePoses[value][pip]!);
  return getFacePips(value).find((other) => {
    const position = dicePoses[value][other]!;
    return getDistance(position, turnedPosition) < samePlaceDistance;
  });
};

const getLooksTheSame = (value: DiceValue, turn: TurnType) =>
  getFacePips(value).every((pip) => getTurnedPip(value, turn, pip));

export const getTurnedRoutes = ({
  from,
  to,
  owners,
}: {
  from: DiceValue;
  to: DiceValue;
  owners: OwnersType;
}): RouteType[] => {
  const possibleTurns = turns.filter(
    (turn) => getLooksTheSame(from, turn) && getLooksTheSame(to, turn),
  );
  const turn = possibleTurns[Math.floor(Math.random() * possibleTurns.length)];

  const unturnedOwners = owners.map((owner) =>
    getFacePips(from).find((pip) => getTurnedPip(from, turn, pip) === owner),
  );
  return getRoutes({ from, to, owners: unturnedOwners }).map((route) => ({
    ...route,
    from: getTurnedPip(from, turn, route.from)!,
    to: getTurnedPip(to, turn, route.to)!,
  }));
};
