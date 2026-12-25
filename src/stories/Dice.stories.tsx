import type { Meta, StoryObj } from '@storybook/react-vite';
import { ComponentProps } from 'react';

import { Dice, DiceGroup, diceLooks } from '@scriptless/react-dice';
import { Example, comparisonStyle } from './Example';
import { SlowMotion } from './SlowMotion';

type StoryType = ComponentProps<typeof Dice>;

const handDrawnOutline =
  'M 0.163 0.023 C 0.209 0.005 0.27 0.026 0.324 0.029 C 0.377 0.032 0.43 0.035 0.483 0.039 C 0.537 0.044 0.59 0.053 0.644 0.056 C 0.697 0.06 0.752 0.056 0.804 0.061 C 0.855 0.067 0.923 0.056 0.953 0.086 C 0.982 0.117 0.976 0.191 0.979 0.244 C 0.983 0.297 0.973 0.35 0.974 0.404 C 0.975 0.457 0.985 0.51 0.986 0.563 C 0.988 0.617 0.984 0.671 0.981 0.724 C 0.979 0.777 0.993 0.843 0.972 0.883 C 0.95 0.923 0.9 0.953 0.853 0.964 C 0.807 0.975 0.747 0.949 0.693 0.951 C 0.64 0.953 0.587 0.969 0.534 0.976 C 0.479 0.983 0.426 0.992 0.373 0.993 C 0.32 0.995 0.265 0.993 0.213 0.983 C 0.162 0.972 0.092 0.965 0.065 0.931 C 0.037 0.895 0.051 0.826 0.049 0.773 C 0.046 0.72 0.051 0.667 0.05 0.613 C 0.049 0.56 0.041 0.507 0.042 0.453 C 0.043 0.4 0.055 0.346 0.056 0.293 C 0.057 0.24 0.031 0.179 0.049 0.135 C 0.067 0.089 0.118 0.04 0.163 0.023 Z';

const closeUpArgs = {
  initialValue: 5,
  size: 132,
  pipSize: 24,
  borderWidth: 6,
  borderRadius: 16,
};

const wait = (duration: number) =>
  new Promise((resolve) => setTimeout(resolve, duration));

const meta: Meta<StoryType> = {
  title: 'Dice',
  component: Dice,
  parameters: {
    layout: 'centered',
  },
  args: { squash: true, swing: false },
  argTypes: {
    initialValue: {
      description: 'Initial value of the die (1-6)',
      control: { type: 'number', min: 1, max: 6 },
      table: { category: 'Rolling' },
    },
    getNextValue: {
      description: 'Function to generate next die value, can be async',
      table: {
        category: 'Rolling',
        type: { summary: '() => number | Promise<number>' },
        defaultValue: { summary: 'random, 1 to 6' },
      },
    },
    onChange: {
      description: 'Callback fired when die value changes',
      action: 'onChange',
      table: { category: 'Rolling', type: { summary: '(value) => void' } },
    },
    disabled: {
      description: 'Disables die rolling',
      table: { category: 'Rolling', defaultValue: { summary: 'false' } },
    },
    label: {
      description: 'What a screen reader calls the die',
      table: {
        category: 'Rolling',
        defaultValue: { summary: "'Roll the die'" },
      },
    },
    squash: {
      description: 'Pips stretch and squash as they move',
      table: { category: 'Motion' },
    },
    swing: {
      description: 'Pips swing out on a curve before they spring into place',
      table: { category: 'Motion' },
    },
    speed: {
      description: 'Speed of the roll, 2 is twice as fast',
      control: { type: 'range', min: 0.25, max: 3, step: 0.25 },
      table: { category: 'Motion' },
    },
    look: {
      description:
        'Look of the die, ink has thicker corners and walls that bend away from the pips',
      control: 'select',
      options: Object.keys(diceLooks),
      mapping: diceLooks,
      table: {
        category: 'Looks',
        type: { summary: 'diceLooks.basic | diceLooks.ink' },
        defaultValue: { summary: 'diceLooks.basic' },
      },
    },
    outline: {
      description:
        'SVG path for the shape of the die, with coordinates from 0 to 1',
      table: { category: 'Looks' },
    },
    focusStyle: {
      description: 'CSS for the ring around the die when it has keyboard focus',
      table: { category: 'Looks', type: { summary: 'CSSProperties' } },
    },
    size: {
      description: 'Size of the die in pixels',
      table: { category: 'Looks' },
    },
    pipSize: {
      description: 'Size of the pips in pixels',
      table: { category: 'Looks' },
    },
    backgroundColor: {
      description: 'Die background color',
      table: { category: 'Looks' },
    },
    pipColor: {
      description: 'Color of the pips',
      table: { category: 'Looks' },
    },
    borderColor: {
      description: 'Color of die border',
      table: { category: 'Looks' },
    },
    borderWidth: {
      description: 'Border width in pixels, scales with size in the ink look',
      table: { category: 'Looks', defaultValue: { summary: '3' } },
    },
    borderRadius: {
      description: 'Border radius in pixels, scales with size in the ink look',
      table: { category: 'Looks', defaultValue: { summary: '8' } },
    },
  },
  decorators: [(Story, { args }) => <Story key={args.initialValue} />],
};

export default meta;

type Story = StoryObj<StoryType>;

export const Basic: Story = {
  args: {},
};

export const Squash: Story = {
  args: closeUpArgs,
  argTypes: { speed: { control: false } },
  render: (args) => (
    <SlowMotion>
      {(speed) => (
        <DiceGroup style={comparisonStyle}>
          <Example label="squash">
            <Dice {...args} speed={speed} squash />
          </Example>
          <Example label="squash={false}">
            <Dice {...args} speed={speed} squash={false} />
          </Example>
        </DiceGroup>
      )}
    </SlowMotion>
  ),
};

export const Swing: Story = {
  args: closeUpArgs,
  argTypes: { speed: { control: false } },
  render: (args) => (
    <SlowMotion>
      {(speed) => (
        <DiceGroup style={comparisonStyle}>
          <Example label="swing">
            <Dice {...args} speed={speed} swing />
          </Example>
          <Example label="swing={false}">
            <Dice {...args} speed={speed} swing={false} />
          </Example>
        </DiceGroup>
      )}
    </SlowMotion>
  ),
};

export const Speed: Story = {
  args: { initialValue: 5 },
  render: (args) => (
    <DiceGroup style={comparisonStyle}>
      {[0.5, 1, 2].map((speed) => (
        <Example key={speed} label={`speed={${speed}}`}>
          <Dice {...args} speed={speed} />
        </Example>
      ))}
    </DiceGroup>
  ),
};

export const Look: Story = {
  args: { initialValue: 5, squash: false, swing: true },
  render: (args) => (
    <DiceGroup style={comparisonStyle}>
      <Example label="look={diceLooks.ink}">
        <Dice {...args} look={diceLooks.ink} />
      </Example>
      <Example label="look={diceLooks.basic}">
        <Dice {...args} look={diceLooks.basic} />
      </Example>
    </DiceGroup>
  ),
};

export const Outline: Story = {
  args: { initialValue: 5, outline: handDrawnOutline },
};

export const CustomStyles: Story = {
  args: {
    borderColor: '#1d0b51',
    backgroundColor: '#3c138b',
    borderWidth: 2,
    borderRadius: 20,
    pipColor: '#de7ac7',
    focusStyle: { outline: '2px solid #de7ac7' },
    initialValue: 5,
  },
};

export const AsyncGetNextValue: Story = {
  args: { initialValue: 5 },
  render: (args) => (
    <div style={comparisonStyle}>
      <Example label="answers after 3 seconds">
        <Dice
          {...args}
          getNextValue={async () => {
            await wait(3000);
            return Math.floor(Math.random() * 6) + 1;
          }}
        />
      </Example>
      <Example label="fails after 2 seconds">
        <Dice
          {...args}
          getNextValue={async () => {
            await wait(2000);
            throw new Error('The request failed');
          }}
        />
      </Example>
    </div>
  ),
};
