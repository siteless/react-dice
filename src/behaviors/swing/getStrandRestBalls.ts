import { DiceValue } from '../../dicePoses';
import { BallType } from '../../plan';
import { getRestOwners, getRestPositions } from '../routes';

export const getStrandRestBalls = ({
  value,
  size,
  ballsPerStrand,
}: {
  value: DiceValue;
  size: number;
  ballsPerStrand: number;
}) => {
  const owners = getRestOwners(value);
  const balls: BallType[] = [];
  getRestPositions(value).forEach(({ x, y }, strand) => {
    for (let ball = 0; ball < ballsPerStrand; ball++) {
      balls.push({
        x: x * size,
        y: y * size,
        scale: owners[strand] && ball === 0 ? 1 : 0,
      });
    }
  });
  return balls;
};
