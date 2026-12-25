import { useEffect, useRef, useState } from 'react';
import { DicePropType } from './Dice';
import { Goo } from './Goo';
import { ScreenReaderText } from './ScreenReaderText';
import {
  InkType,
  animateStops,
  blackInk,
  getBallStyle,
  getBallTransform,
  makeColorInk,
} from './balls';
import { DiceLetteringType, diceLetterings } from './diceLetterings';
import { diceLooks } from './diceLooks';
import { defaultDiceSize } from './dicePoses';
import { getMergingProfile } from './halos';
import {
  NumberPlanType,
  getNumberPlan,
  getRestPlan,
  numberChangeDuration,
} from './numberMotion/getNumberPlan';
import { getBallRadius } from './numberMotion/getNumberStrands';
import { getStillNumberPlan } from './numberMotion/getStillNumberPlan';
import { getPrefersReducedMotion } from './prefersReducedMotion';
import { useTints } from './tints';

type NumberDicePropType = Pick<
  DicePropType,
  | 'size'
  | 'borderColor'
  | 'borderRadius'
  | 'borderWidth'
  | 'backgroundColor'
  | 'pipColor'
  | 'speed'
> & {
  value: number;
  lettering?: DiceLetteringType;
};

const largestNumber = 99;
const edgeContrast = 7;

const NumberBalls = ({
  value,
  lettering,
  size,
  ink,
  speed,
}: {
  value: number;
  lettering: DiceLetteringType;
  size: number;
  ink: InkType;
  speed: number;
}) => {
  const [restPlan] = useState(() => getRestPlan({ value, lettering, size }));
  const lastRef = useRef<{ plan: NumberPlanType; animations: Animation[] }>({
    plan: restPlan,
    animations: [],
  });
  const ballsRef = useRef<(HTMLDivElement | null)[]>([]);

  const radius = getBallRadius(size);
  const ballStyle = getBallStyle({
    radius,
    profile: getMergingProfile(radius),
    ink,
  });

  useEffect(() => {
    const last = lastRef.current;
    if (last.plan.value === value) return;

    const getPlan = getPrefersReducedMotion()
      ? getStillNumberPlan
      : getNumberPlan;
    const plan = getPlan({
      value,
      lettering,
      size,
      lastPlan: last.plan,
      lastPlanTime: Number(last.animations[0]?.currentTime ?? 0),
    });
    last.animations.forEach((animation) => animation.cancel());

    const moves = plan.strands.flat().map((stops, ball) =>
      animateStops({
        element: ballsRef.current[ball],
        stops,
        duration: numberChangeDuration,
        speed,
        getKeyframe: ([x, y, scale]) => ({
          transform: getBallTransform([x, y, scale]),
        }),
      }),
    );
    const fades = ballsRef.current.map((element) =>
      animateStops({
        element,
        stops: plan.opacity,
        duration: numberChangeDuration,
        speed,
        getKeyframe: ([opacity]) => ({ opacity }),
      }),
    );
    lastRef.current = {
      plan,
      animations: [...moves, ...fades].filter(
        (animation) => animation !== undefined,
      ),
    };
  }, [value, lettering, size, speed]);

  return restPlan.strands.flat().map(([stop], ball) => (
    <div
      key={ball}
      ref={(element) => {
        ballsRef.current[ball] = element;
      }}
      style={{ ...ballStyle, transform: getBallTransform(stop.value) }}
    />
  ));
};

export const NumberDice = ({
  value,
  lettering = diceLetterings.smooth,

  size: contentSize = defaultDiceSize,
  borderColor = 'black',
  borderRadius = diceLooks.basic.getBorderRadius(),
  borderWidth = diceLooks.basic.getBorderWidth(),
  backgroundColor = 'white',
  pipColor = 'black',

  speed = 1,
}: NumberDicePropType) => {
  const size = contentSize - borderWidth * 2;
  const tints = useTints({ pipColor, backgroundColor });
  const shownValue = Math.min(Math.max(Math.round(value), 0), largestNumber);

  return (
    <div
      style={{
        width: size,
        height: size,
        display: 'inline-block',
        position: 'relative',
        overflow: 'hidden',
        isolation: 'isolate',
        boxSizing: 'content-box',
        border: `${borderWidth}px solid ${borderColor}`,
        borderRadius,
        backgroundColor,
      }}
    >
      <Goo tints={tints} contrast={edgeContrast}>
        <NumberBalls
          key={`${lettering.key} ${size}`}
          value={shownValue}
          lettering={lettering}
          size={size}
          ink={tints ? blackInk : makeColorInk(pipColor)}
          speed={speed}
        />
      </Goo>
      <ScreenReaderText>{shownValue}</ScreenReaderText>
    </div>
  );
};
