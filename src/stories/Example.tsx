import { ReactNode } from 'react';

export const comparisonStyle = { display: 'flex', gap: 56, cursor: 'pointer' };

type ExamplePropType = { label: string; children: ReactNode };

export const Example = ({ label, children }: ExamplePropType) => (
  <figure
    style={{ display: 'grid', justifyItems: 'center', gap: 16, margin: 0 }}
  >
    {children}
    <figcaption>
      <code style={{ fontSize: 13 }}>{label}</code>
    </figcaption>
  </figure>
);
