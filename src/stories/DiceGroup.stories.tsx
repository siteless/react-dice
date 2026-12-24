import type { Meta, StoryObj } from '@storybook/react-vite';
import { ComponentProps, useState } from 'react';

import { Dice, DiceGroup } from '@scriptless/react-dice';

type StoryType = ComponentProps<typeof DiceGroup>;

const totalStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 16,
  fontFamily: 'sans-serif',
  fontSize: 24,
};

const DiceTotal = ({ onChange, ...props }: StoryType) => {
  const [total, setTotal] = useState(6);

  return (
    <DiceGroup
      {...props}
      style={totalStyle}
      onChange={(values) => {
        setTotal(values[0] + values[1]);
        onChange?.(values);
      }}
    >
      <Dice initialValue={2} />
      <span>+</span>
      <Dice initialValue={4} />
      <span style={{ width: 48 }}>= {total}</span>
    </DiceGroup>
  );
};

const meta: Meta<StoryType> = {
  title: 'DiceGroup',
  component: DiceGroup,
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    onChange: {
      description: 'Callback fired when all of the dice have landed',
      action: 'onChange',
    },
    disabled: {
      description: 'Disables rolling for all dice',
      table: { defaultValue: { summary: 'false' } },
    },
    className: { description: 'Additional CSS class' },
    style: {
      description: 'Inline styles',
      table: { defaultValue: { summary: "{ display: 'flex', gap: '10px' }" } },
    },
    children: {
      description: 'Your dice, plus anything else you want in the group',
      control: false,
    },
  },
  render: (args) => (
    <DiceGroup {...args}>
      <Dice initialValue={2} />
      <Dice initialValue={4} />
    </DiceGroup>
  ),
};

export default meta;

type Story = StoryObj<StoryType>;

export const Basic: Story = {
  args: {},
};

export const Total: Story = {
  render: (args) => <DiceTotal {...args} />,
};
