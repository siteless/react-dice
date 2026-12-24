import { BehaviorType } from '../plan';
import { swingBehavior } from './swing';
import { squashSwingBehavior } from './swing/squashSwing';
import { pathBehavior } from './path';
import { squashBehavior } from './squash';

export const getBehavior = ({
  squash,
  swing,
}: {
  squash: boolean;
  swing: boolean;
}): BehaviorType => {
  if (squash) return swing ? squashSwingBehavior : squashBehavior;
  return swing ? swingBehavior : pathBehavior;
};
