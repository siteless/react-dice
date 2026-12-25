import { easings } from '../../motion/easing';
import { BehaviorType } from '../../plan';

const shrinkDuration = 150;
const duration = shrinkDuration * 2;

export const getStillBehavior = (behavior: BehaviorType): BehaviorType => ({
  ...behavior,
  isStill: true,

  getPlan: ({ from, faces, facesPlayed, isLanding, dimensions }) => {
    const nextBalls = behavior.getRestBalls(
      faces[faces.length - 1],
      dimensions,
    );
    const balls = behavior
      .getRestBalls(from, dimensions)
      .map(({ x, y, scale }, ball) => {
        const next = nextBalls[ball];
        return {
          motion: [
            {
              time: 0,
              value: [x, y, facesPlayed ? 0 : scale],
              easing: easings.easeInOut,
            },
            { time: shrinkDuration, value: [x, y, 0] },
            {
              time: shrinkDuration,
              value: [next.x, next.y, 0],
              easing: easings.easeInOut,
            },
            {
              time: duration,
              value: [next.x, next.y, isLanding ? next.scale : 0],
            },
          ],
          halo: [],
        };
      });
    return { duration, balls };
  },
});
