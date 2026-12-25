import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { ComponentProps } from 'react';

import { NumberDice, diceLetterings } from '@scriptless/react-dice';
import { Example, comparisonStyle } from './Example';

type StoryType = ComponentProps<typeof NumberDice>;

const meta: Meta<StoryType> = {
  title: 'NumberDice',
  component: NumberDice,
  parameters: {
    layout: 'centered',
  },
  args: { value: 7 },
  argTypes: {
    value: {
      description:
        'Number to show (0-99), melts into the new one when it changes',
      control: { type: 'number', min: 0, max: 99 },
    },
    lettering: {
      description: 'Style of the numbers, smooth or inky',
      control: 'select',
      options: Object.keys(diceLetterings),
      mapping: diceLetterings,
      table: {
        type: { summary: 'diceLetterings.smooth | diceLetterings.inky' },
        defaultValue: { summary: 'diceLetterings.smooth' },
      },
    },
    speed: {
      description: 'Speed of the change, 2 is twice as fast',
      control: { type: 'range', min: 0.25, max: 3, step: 0.25 },
    },
    size: { description: 'Size of the die in pixels' },
    borderColor: { description: 'Color of die border' },
    borderRadius: {
      description: 'Border radius in pixels',
      table: { defaultValue: { summary: '8' } },
    },
    borderWidth: {
      description: 'Border width in pixels',
      table: { defaultValue: { summary: '3' } },
    },
    backgroundColor: { description: 'Die background color' },
    pipColor: { description: 'Color of the number' },
  },
  decorators: [
    function ClickToRoll(Story, { args }) {
      const [, updateArgs] = useArgs<StoryType>();

      const handleRoll = () => {
        const steps = 1 + Math.floor(Math.random() * 99);
        updateArgs({ value: (args.value + steps) % 100 });
      };

      return (
        <button
          type="button"
          style={{
            display: 'flex',
            padding: 0,
            border: 0,
            background: 'none',
            color: 'inherit',
            cursor: 'pointer',
            borderRadius: args.borderRadius ?? 8,
            outlineOffset: 4,
          }}
          onClick={handleRoll}
        >
          <Story />
        </button>
      );
    },
  ],
};

export default meta;

type Story = StoryObj<StoryType>;

export const Basic: Story = {
  args: {},
};

export const Lettering: Story = {
  render: (args) => (
    <div style={comparisonStyle}>
      <Example label="lettering={diceLetterings.smooth}">
        <NumberDice {...args} lettering={diceLetterings.smooth} />
      </Example>
      <Example label="lettering={diceLetterings.inky}">
        <NumberDice {...args} lettering={diceLetterings.inky} />
      </Example>
    </div>
  ),
};

export const CustomStyles: Story = {
  args: {
    borderColor: '#1d0b51',
    backgroundColor: '#3c138b',
    borderWidth: 2,
    borderRadius: 20,
    pipColor: '#de7ac7',
  },
};
