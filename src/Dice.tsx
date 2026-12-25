import {
  CSSProperties,
  SyntheticEvent,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DiceGroupContext } from './DiceGroup';
import { Goo } from './Goo';
import { ScreenReaderText } from './ScreenReaderText';
import {
  InkType,
  animateStops,
  blackInk,
  getBallStyle,
  getBallTransform,
  makeColorInk,
  whiteInk,
} from './balls';
import { getBehavior } from './behaviors';
import { getStillBehavior } from './behaviors/still';
import {
  getBorderLayers,
  getCornerInkPath,
  getRoundedOutline,
  keptBorderShare,
} from './border';
import {
  crossDuration,
  crossStops,
  crossText,
  crossValue,
  getCrossPathProps,
} from './cross';
import { getDentRadius, getDentStops, walls } from './dents';
import { DiceLookType, diceLooks } from './diceLooks';
import {
  defaultDiceSize,
  defaultGetNextValue,
  defaultPipSize,
  getDifferentValue,
  getRollCount,
  getRollValues,
  numberToDiceValue,
} from './dicePoses';
import { coreContrast, getCoreProfile, getHaloProfile } from './halos';
import { BehaviorType, RollType } from './plan';
import { getPrefersReducedMotion } from './prefersReducedMotion';
import { getWobbleStops, getWobbleTransform } from './wobble';
import { useTints } from './tints';

export type DicePropType = {
  borderColor?: string;
  borderRadius?: number;
  borderWidth?: number;
  backgroundColor?: string;
  pipColor?: string;
  size?: number;
  pipSize?: number;

  look?: DiceLookType;
  outline?: string;
  focusStyle?: CSSProperties;
  squash?: boolean;
  swing?: boolean;
  speed?: number;

  initialValue?: number;
  onChange?: (value?: number) => void;
  getNextValue?: (() => number) | (() => Promise<number>);

  disabled?: boolean;
  label?: string;
};

const getAnswer = async (nextValue: number | Promise<number>) => {
  const value = await nextValue;
  if (!Number.isInteger(value))
    throw new Error(`getNextValue gave ${value}, not a whole number`);
  return numberToDiceValue(value);
};

const waitForEnd = async (animation: Animation) => {
  await animation.ready;
  const { endTime } = animation.effect!.getComputedTiming();
  const end =
    Number(animation.startTime) + Number(endTime) / animation.playbackRate;
  await new Promise((resolve) => setTimeout(resolve, end - performance.now()));
  return Math.max(end, performance.now());
};

const cancelAnimations = (animations: Animation[]) =>
  animations.forEach((animation) => animation.cancel());

const originStyle: CSSProperties = { position: 'absolute', left: 0, top: 0 };

const buttonStyle: CSSProperties = {
  ...originStyle,
  width: '100%',
  height: '100%',
  margin: 0,
  padding: 0,
  border: 0,
  appearance: 'none',
  background: 'none',
  cursor: 'inherit',
  outlineOffset: 4,
};

const getPipStyles = (radius: number, ink: InkType) => ({
  core: getBallStyle({ radius, profile: getCoreProfile(radius), ink }),
  halo: getBallStyle({ radius, profile: getHaloProfile(radius), ink }),
});

export const Dice = ({
  initialValue = 1,
  disabled: propsDisabled,
  onChange,
  getNextValue = defaultGetNextValue,

  size: contentSize = defaultDiceSize,
  pipSize = defaultPipSize,

  look = diceLooks.basic,
  borderColor = 'black',
  borderRadius = look.getBorderRadius(contentSize),
  borderWidth = look.getBorderWidth(contentSize),
  backgroundColor = 'white',
  pipColor = 'black',

  squash = true,
  swing = false,
  speed = 1,
  outline,
  focusStyle,
  label,
}: DicePropType) => {
  const size = contentSize - borderWidth * 2;
  const dimensions = useMemo(() => ({ size, pipSize }), [size, pipSize]);
  const behavior = getBehavior({ squash, swing });

  const diceGroupContextValue = useContext(DiceGroupContext);
  const isManagedByDiceGroup = Boolean(diceGroupContextValue);

  const disabled = propsDisabled || diceGroupContextValue?.disabled;

  const [value, setValue] = useState(() => numberToDiceValue(initialValue));
  const [rollingBehavior, setRollingBehavior] = useState<BehaviorType>();
  const [isCrossShown, setIsCrossShown] = useState(false);
  const [isFocusVisible, setIsFocusVisible] = useState(false);
  const shownBehavior = rollingBehavior ?? behavior;

  const tints = useTints({ pipColor, backgroundColor });
  const hasDents = Boolean(
    look.isInk && tints && borderWidth > 0 && borderColor === pipColor,
  );
  const hasCornerInk = look.isInk && !outline;

  const clipId = useId();
  const valueId = useId();
  const isRollingRef = useRef(false);
  const animationsRef = useRef<Animation[]>([]);
  const bodyRef = useRef<HTMLDivElement>(null);
  const ballsRef = useRef<(HTMLDivElement | null)[]>([]);
  const halosRef = useRef<(HTMLDivElement | null)[]>([]);
  const dentsRef = useRef<(HTMLDivElement | null)[]>([]);
  const crossRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (rollingBehavior) return;
    cancelAnimations(animationsRef.current);
    animationsRef.current = [];
  }, [rollingBehavior]);

  const playFaces = useCallback(
    ({
      behavior,
      startTime,
      ...roll
    }: Omit<RollType, 'dimensions'> & {
      behavior: BehaviorType;
      startTime?: number;
    }) => {
      const { facesPlayed, isLanding } = roll;
      const plan = behavior.getPlan({ ...roll, dimensions });
      const radii = behavior.getRadii(dimensions);
      const timing = { duration: plan.duration, speed, startTime };

      const animations: (Animation | undefined)[] = [];
      plan.balls.forEach(({ motion, halo }, ball) => {
        animations.push(
          animateStops({
            element: ballsRef.current[ball],
            stops: motion,
            ...timing,
            getKeyframe: ([x, y, scale]) => ({
              transform: getBallTransform([x, y, scale]),
            }),
          }),
          animateStops({
            element: halosRef.current[ball],
            stops: halo,
            ...timing,
            getKeyframe: ([opacity]) => ({ opacity }),
          }),
        );
      });
      if (hasDents && !behavior.isStill) {
        const dents = getDentStops({
          plan,
          radii,
          size,
          borderWidth,
          facesPlayed,
          isLanding,
        });
        dents.forEach((stops, wall) => {
          animations.push(
            animateStops({
              element: dentsRef.current[wall],
              stops,
              ...timing,
              getKeyframe: ([x, y, scaleX, scaleY]) => ({
                transform: `translate(${x}px, ${y}px) scale(${scaleX}, ${scaleY})`,
              }),
            }),
          );
        });
      }
      if (look.isInk && !behavior.isStill) {
        animations.push(
          animateStops({
            element: bodyRef.current,
            stops: getWobbleStops({ plan, radii, size }),
            ...timing,
            getKeyframe: ([angle, stretch]) => ({
              transform: getWobbleTransform([angle, stretch]),
            }),
          }),
        );
      }

      return animations.filter((animation) => animation !== undefined);
    },
    [dimensions, size, borderWidth, hasDents, look, speed],
  );

  const land = useCallback(
    async (roll: Omit<Parameters<typeof playFaces>[0], 'isLanding'>) => {
      const lastAnimations = animationsRef.current;
      animationsRef.current = playFaces({ ...roll, isLanding: true });
      await Promise.all(animationsRef.current.map(({ finished }) => finished));
      cancelAnimations(lastAnimations);
    },
    [playFaces],
  );

  const showCross = useCallback(async () => {
    const animation = animateStops({
      element: crossRef.current,
      stops: crossStops,
      duration: crossDuration,
      speed,
      getKeyframe: ([scale]) => ({ transform: `scale(${scale})` }),
    });
    setIsCrossShown(true);
    await animation?.finished;
    setIsCrossShown(false);
    animation?.cancel();
  }, [speed]);

  const handleRoll = useCallback(async () => {
    if (disabled || isRollingRef.current) return;
    isRollingRef.current = true;
    const rollBehavior = getPrefersReducedMotion()
      ? getStillBehavior(behavior)
      : behavior;
    setRollingBehavior(rollBehavior);

    try {
      const nextValue = getNextValue();
      const answer = getAnswer(nextValue);
      let hasFailed = false;
      const landingValue = answer.catch(() => {
        hasFailed = true;
        return crossValue;
      });

      let isWaiting = typeof nextValue !== 'number';
      landingValue.then(() => {
        isWaiting = false;
      });

      const rollCount = getRollCount();
      let shownValue = value;
      let facesPlayed = 0;
      let startTime: number | undefined;
      while (isWaiting && bodyRef.current) {
        const face = getDifferentValue(shownValue);
        const lastAnimations = animationsRef.current;
        animationsRef.current = playFaces({
          behavior: rollBehavior,
          from: shownValue,
          faces: [face],
          facesPlayed,
          isLanding: false,
          startTime,
        });
        startTime = await waitForEnd(animationsRef.current[0]);
        cancelAnimations(lastAnimations);
        shownValue = face;
        facesPlayed += 1;
      }

      const rollValues = getRollValues({
        startValue: shownValue,
        endValue: await landingValue,
        rollCount: rollCount - facesPlayed,
      });
      await land({
        behavior: rollBehavior,
        from: shownValue,
        faces: rollValues.slice(1),
        facesPlayed,
        startTime,
      });

      if (hasFailed) {
        await showCross();
        if (value !== crossValue)
          await land({
            behavior: rollBehavior,
            from: crossValue,
            faces: [value],
            facesPlayed: 0,
          });
      }

      const endValue = await answer;
      setValue(endValue);
      onChange?.(endValue);
      return endValue;
    } finally {
      isRollingRef.current = false;
      setRollingBehavior(undefined);
    }
  }, [
    disabled,
    getNextValue,
    onChange,
    value,
    behavior,
    playFaces,
    land,
    showCross,
  ]);

  const handleFocus = ({ currentTarget }: SyntheticEvent) =>
    setIsFocusVisible(currentTarget.matches(':focus-visible'));

  const handleRollRef = useRef(handleRoll);
  useEffect(() => {
    handleRollRef.current = handleRoll;
  }, [handleRoll]);

  useEffect(() => {
    if (!diceGroupContextValue?.registerDie) return;
    const { unregister } = diceGroupContextValue.registerDie({
      handleRoll: () => handleRollRef.current(),
    });
    return unregister;
  }, [diceGroupContextValue?.registerDie]);

  const radii = shownBehavior.getRadii(dimensions);
  const restBalls = shownBehavior.getRestBalls(value, dimensions);
  const ink = tints ? blackInk : makeColorInk(pipColor);
  const dentStyles = getPipStyles(getDentRadius(radii), whiteInk);

  const borderPathProps = {
    d: outline ?? getRoundedOutline(borderRadius / contentSize),
    transform: `scale(${contentSize})`,
    fill: 'none',
  };
  const defaultLabel = isManagedByDiceGroup ? 'Roll the dice' : 'Roll the die';
  const settledText = rollingBehavior ? '' : value;
  const solidBorderWidth = hasDents
    ? borderWidth * keptBorderShare
    : borderWidth;

  return (
    <div
      style={{
        height: contentSize,
        width: contentSize,
        cursor: disabled || rollingBehavior ? 'default' : 'pointer',
        display: 'inline-block',
        position: 'relative',
      }}
      onClick={isManagedByDiceGroup ? undefined : handleRoll}
    >
      {outline && (
        <svg width={0} height={0} style={{ position: 'absolute' }}>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={outline} />
          </clipPath>
        </svg>
      )}
      <div
        ref={bodyRef}
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          isolation: 'isolate',
          backgroundColor,
          borderRadius: outline ? undefined : borderRadius,
          clipPath: outline && `url("#${clipId}")`,
        }}
      >
        <Goo tints={tints} contrast={coreContrast}>
          {hasDents && (
            <svg width={contentSize} height={contentSize} style={originStyle}>
              {getBorderLayers({
                size: contentSize,
                borderWidth,
                borderRadius,
                hasCornerInk,
              }).map(({ width, opacity, cornerPath }, layer) => (
                <g key={layer} opacity={opacity}>
                  <path
                    {...borderPathProps}
                    stroke={blackInk(1)}
                    strokeWidth={(width * 2) / contentSize}
                  />
                  {cornerPath && <path d={cornerPath} fill={blackInk(1)} />}
                </g>
              ))}
            </svg>
          )}
          <div
            style={{
              position: 'absolute',
              left: borderWidth,
              top: borderWidth,
            }}
          >
            {hasDents &&
              walls.map((_, wall) => (
                <div
                  key={wall}
                  ref={(element) => {
                    dentsRef.current[wall] = element;
                  }}
                  style={{
                    ...originStyle,
                    transform: getBallTransform([0, 0, 0]),
                  }}
                >
                  <div style={dentStyles.core} />
                  <div style={dentStyles.halo} />
                </div>
              ))}
            {restBalls.map(({ x, y, scale }, ball) => {
              const { core, halo } = getPipStyles(radii[ball], ink);
              return (
                <div
                  key={ball}
                  ref={(element) => {
                    ballsRef.current[ball] = element;
                  }}
                  style={{
                    ...originStyle,
                    transform: getBallTransform([x, y, scale]),
                  }}
                >
                  <div style={core} />
                  <div
                    ref={(element) => {
                      halosRef.current[ball] = element;
                    }}
                    style={{ ...halo, opacity: 0 }}
                  />
                </div>
              );
            })}
          </div>
        </Goo>
        <svg
          ref={crossRef}
          width={contentSize}
          height={contentSize}
          style={{ ...originStyle, transform: 'scale(0)' }}
        >
          <path
            {...getCrossPathProps(contentSize, pipSize)}
            stroke={pipColor}
          />
        </svg>
        <svg width={contentSize} height={contentSize} style={originStyle}>
          <path
            {...borderPathProps}
            stroke={borderColor}
            strokeWidth={(solidBorderWidth * 2) / contentSize}
          />
          {hasCornerInk && !hasDents && (
            <path
              d={getCornerInkPath({
                size: contentSize,
                inset: borderWidth,
                borderWidth,
                borderRadius,
              })}
              fill={borderColor}
            />
          )}
        </svg>
      </div>
      <button
        type="button"
        aria-label={label ?? defaultLabel}
        aria-describedby={valueId}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        onFocus={handleFocus}
        onKeyDown={handleFocus}
        onBlur={() => setIsFocusVisible(false)}
        style={{
          ...buttonStyle,
          borderRadius,
          ...(isFocusVisible && focusStyle),
        }}
      />
      <ScreenReaderText id={valueId} isAnnounced={!isManagedByDiceGroup}>
        {isCrossShown ? crossText : settledText}
      </ScreenReaderText>
    </div>
  );
};
