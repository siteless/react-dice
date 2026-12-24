import { ReactNode, useState } from 'react';

const slowSpeed = 0.25;

type SlowMotionPropType = { children: (speed: number) => ReactNode };

export const SlowMotion = ({ children }: SlowMotionPropType) => {
  const [isSlow, setIsSlow] = useState(false);

  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 28 }}>
      {children(isSlow ? slowSpeed : 1)}
      <label style={{ fontFamily: 'sans-serif', fontSize: 14 }}>
        <input
          type="checkbox"
          checked={isSlow}
          onChange={() => setIsSlow(!isSlow)}
        />{' '}
        Slow motion
      </label>
    </div>
  );
};
