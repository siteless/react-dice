import { DiceValue } from './dicePoses';
import { EasingType } from './motion/easing';

export type StopType = { time: number; value: number[]; easing?: EasingType };

export type BallPlanType = { motion: StopType[]; halo: StopType[] };

export type PlanType = { duration: number; balls: BallPlanType[] };

export type BallType = { x: number; y: number; scale: number };

export type DimensionsType = { size: number; pipSize: number };

export type RollType = {
  from: DiceValue;
  faces: DiceValue[];
  facesPlayed: number;
  isLanding: boolean;
  dimensions: DimensionsType;
};

export type BehaviorType = {
  isStill?: boolean;
  getRadii: (dimensions: DimensionsType) => number[];
  getRestBalls: (value: DiceValue, dimensions: DimensionsType) => BallType[];
  getPlan: (roll: RollType) => PlanType;
};
