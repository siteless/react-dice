import { CSSProperties, ReactNode, useId } from 'react';
import { TintType } from './tints';

const coverStyle: CSSProperties = { position: 'absolute', inset: 0 };

export const Goo = ({
  tints,
  contrast,
  children,
}: {
  tints?: TintType[];
  contrast: number;
  children: ReactNode;
}) => {
  const filterId = useId();
  const alphaContrast = `0 0 0 ${contrast} ${(1 - contrast) / 2}`;

  return (
    <>
      {!tints && (
        <svg width={0} height={0} style={{ position: 'absolute' }}>
          <filter id={filterId} colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values={`1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 ${alphaContrast}`}
            />
          </filter>
        </svg>
      )}
      <div
        style={{
          ...coverStyle,
          background: tints && 'white',
          filter: tints ? `contrast(${contrast})` : `url("#${filterId}")`,
        }}
      >
        {children}
      </div>
      {tints?.map(({ mode, color }) => (
        <div
          key={mode}
          style={{ ...coverStyle, background: color, mixBlendMode: mode }}
        />
      ))}
    </>
  );
};
