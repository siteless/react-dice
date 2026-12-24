import { getFacePositions } from '../../src/behaviors/routes';
import { getIsSamePosition } from '../../src/behaviors/squash/bodyRoutes';
import { ballCount } from '../../src/behaviors/squash/recording';
import { DiceValue, PositionType } from '../../src/dicePoses';
import { faces, transitions } from './transitions';

type SeatType = { face: DiceValue; position: PositionType };

const getHasRoute = (from: SeatType, to: SeatType) =>
  transitions.some(
    (transition) =>
      transition.from === from.face &&
      transition.to === to.face &&
      transition.routes.some(
        (route) =>
          getIsSamePosition(route.from, from.position) &&
          getIsSamePosition(route.to, to.position),
      ),
  );

const getCanShareBall = (seat: SeatType, other: SeatType) =>
  getHasRoute(seat, other) && getHasRoute(other, seat);

const getSeatsByBall = (
  waitingSeats: SeatType[],
  seatsByBall: SeatType[][],
): SeatType[][] | undefined => {
  const [seat, ...laterSeats] = waitingSeats;
  if (!seat) return seatsByBall;

  for (let ball = 0; ball < ballCount; ball++) {
    const seats = seatsByBall[ball] ?? [];
    if (!seats.every((other) => getCanShareBall(seat, other))) continue;

    const nextSeatsByBall = [...seatsByBall];
    nextSeatsByBall[ball] = [...seats, seat];
    const solution = getSeatsByBall(laterSeats, nextSeatsByBall);
    if (solution) return solution;
    if (!seats.length) return undefined;
  }
  return undefined;
};

export const getKeepers = () => {
  const seats = faces.flatMap((face) =>
    getFacePositions(face).map((position) => ({ face, position })),
  );
  const seatsByBall = getSeatsByBall(seats, [])!;

  return faces.map((face) => ({
    face,
    balls: getFacePositions(face).map((position) =>
      seatsByBall.findIndex((ballSeats) =>
        ballSeats.some(
          (seat) =>
            seat.face === face && getIsSamePosition(seat.position, position),
        ),
      ),
    ),
  }));
};
