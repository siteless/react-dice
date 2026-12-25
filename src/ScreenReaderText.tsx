import { CSSProperties, ReactNode } from 'react';

const hiddenStyle: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
};

export const ScreenReaderText = ({
  id,
  isAnnounced = true,
  children,
}: {
  id?: string;
  isAnnounced?: boolean;
  children: ReactNode;
}) => (
  <span id={id} role={isAnnounced ? 'status' : undefined} style={hiddenStyle}>
    {children}
  </span>
);
