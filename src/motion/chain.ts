import { BallType } from '../plan';
import { LegType, getLegPosition } from './leg';
import { RangeType, lerp, smoothstep } from './range';

export type ChainLegType = LegType & {
  ballGap: number;
  ballDelay: number;
  ballSizes: number[];
};

export const chainDelay = 90;

const tailEmergence: RangeType = { low: 0, high: 50 };
const budGrowth: RangeType = { low: 0, high: 0.3 };
const joinShrink: RangeType = { low: 0.45, high: 0.85 };
const tailAbsorption: RangeType = { low: 0.5, high: 0.95 };

export const getChain = (leg: ChainLegType, time: number): BallType[] => {
  const headPhase = (time - leg.start) / leg.duration;
  const headProgress = leg.getProgress(headPhase);
  const head = getLegPosition(leg, headProgress);

  const growth = leg.buds ? smoothstep(budGrowth, headProgress) : 1;
  const shrink = leg.joins ? 1 - smoothstep(joinShrink, headPhase) : 1;
  const emergence = smoothstep(tailEmergence, time - leg.start);

  const chain: BallType[] = [];
  let progressAhead = headProgress;
  leg.ballSizes.forEach((size, ball) => {
    if (ball === 0) {
      chain.push({ ...head, scale: growth * shrink });
      return;
    }

    const phase = (time - leg.start - ball * leg.ballDelay) / leg.duration;
    const progress = Math.min(
      Math.max(leg.getProgress(phase), progressAhead - leg.ballGap),
      progressAhead + leg.ballGap,
    );
    progressAhead = progress;

    const { x, y } = getLegPosition(leg, progress);
    const absorbed = Math.max(smoothstep(tailAbsorption, phase), 1 - shrink);
    chain.push({
      x: lerp(x, head.x, absorbed),
      y: lerp(y, head.y, absorbed),
      scale: growth * emergence * (1 - absorbed) * size,
    });
  });
  return chain;
};
