# @scriptless/react-dice

[![NPM Version][npm-image]][npm-url]
[![MIT License][license-image]][license-url]

A React dice component with inky rolling animations.

[Docs and live demos](https://docs.siteless.co/react-dice/)

![Dice Demo](./dice_demo.gif)

---

I designed this component to work a little bit like an input. When it's enabled, a click from a user is a request for a new dice roll. The component can handle coming up with a value - or in cases where cheating is a concern, it can make a call to your server to get a new value using `getNextValue`.

When a roll is done, the component will deliver its value to its `onChange`. If you want the dice to show a particular value before its first roll, pass that down with the `initialValue` prop.

## Installation

```bash
npm install @scriptless/react-dice --save
```

If you're coming from 1.x, there's no stylesheet to import anymore, so you'll need to remove the `@scriptless/react-dice/styles.css` import.

## Basic Usage

```jsx
import { Dice } from '@scriptless/react-dice';

function App() {
  return <Dice onChange={(value) => console.log('New value:', value)} />;
}
```

## Group Usage

```jsx
import { DiceGroup, Dice } from '@scriptless/react-dice';

function App() {
  const diceValueFromServer = useFetchValue();

  const [
    diceValue, // use me for other UI elements, no need to pass me to the dice component
    setDiceValue,
  ] = useState(undefined);

  return (
    <DiceGroup
      onChange={setDiceValue} // this will get called with an array of three values
    >
      <Dice />
      {/* dice will work with any arbitrary dom structure */}
      <div style={{ border: '1px solid black', padding: 40 }}>
        <Dice />
        <div style={{ position: 'absolute', top: 0 }}>
          <Dice />
        </div>
      </div>
    </DiceGroup>
  );
}
```

You can also tab to any of the dice in a group and roll all of them with enter or space, and a screen reader will read out all of the numbers once the last one lands.

If one of your dice gets its value from a server and the request fails, the group won't call `onChange` for that roll, but you can still click to roll again.

## Number Usage

`NumberDice` can show any number from 0 to 99. The main difference from `Dice` is that it doesn't roll itself - you pass it a `value`, and when that value changes, the old number melts down and turns into the new one. That means it's up to you to decide what triggers a change. Screen readers will read out the new number whenever it changes.

```jsx
import { useState } from 'react';
import { NumberDice } from '@scriptless/react-dice';

function App() {
  const [value, setValue] = useState(7);

  return (
    <>
      <NumberDice value={value} />
      <button onClick={() => setValue(Math.floor(Math.random() * 100))}>
        Roll
      </button>
    </>
  );
}
```

## How the pips move

The pips are supposed to feel like ink, and there are two props that change how that ink moves. You can use either one on its own or turn them both on.

`squash` is on by default. Each pip will stretch and squash as it moves, kind of like a drop of liquid would. With it off, the pips are closer to round dots that stick together when they get near each other.

`swing` is off by default. When you turn it on, the pips swing out on a curve before they spring into place, where normally they'd take a more direct route.

## API Reference

### Dice Component Props

| Prop              | Type                               | Default           | Description                                                                     |
| ----------------- | ---------------------------------- | ----------------- | ------------------------------------------------------------------------------- |
| `initialValue`    | `number`                           | `1`               | Initial value of the die (1-6)                                                  |
| `onChange`        | `(value?: number) => void`         | -                 | Callback fired when die value changes                                           |
| `getNextValue`    | `() => number \| Promise<number>`  | `random`          | Function to generate next die value, can be async                               |
| `disabled`        | `boolean`                          | `false`           | Disables die rolling                                                            |
| `label`           | `string`                           | `'Roll the die'`  | What a screen reader calls the die                                              |
| `size`            | `number`                           | `66`              | Size of the die in pixels                                                       |
| `pipSize`         | `number`                           | `12`              | Size of the pips in pixels                                                      |
| `borderColor`     | `string`                           | `'black'`         | Color of die border                                                             |
| `borderRadius`    | `number`                           | `8`               | Border radius in pixels                                                         |
| `borderWidth`     | `number`                           | `3`               | Border width in pixels                                                          |
| `backgroundColor` | `string`                           | `'white'`         | Die background color                                                            |
| `pipColor`        | `string`                           | `'black'`         | Color of the pips                                                               |
| `squash`          | `boolean`                          | `true`            | Pips stretch and squash as they move                                            |
| `swing`           | `boolean`                          | `false`           | Pips swing out on a curve before they spring into place                         |
| `speed`           | `number`                           | `1`               | Speed of the roll, 2 is twice as fast                                           |
| `look`            | `diceLooks.basic \| diceLooks.ink` | `diceLooks.basic` | Look of the die, ink has thicker corners and walls that bend away from the pips |
| `outline`         | `string`                           | -                 | SVG path for the shape of the die, with coordinates from 0 to 1                 |
| `focusStyle`      | `CSSProperties`                    | -                 | CSS for the ring around the die when it has keyboard focus                      |

### NumberDice Component Props

| Prop        | Type                                           | Default                 | Description                                                   |
| ----------- | ---------------------------------------------- | ----------------------- | ------------------------------------------------------------- |
| `value`     | `number`                                       | -                       | Number to show (0-99), melts into the new one when it changes |
| `lettering` | `diceLetterings.smooth \| diceLetterings.inky` | `diceLetterings.smooth` | Style of the numbers, smooth or inky                          |

It also takes `size`, `speed`, `borderColor`, `borderRadius`, `borderWidth`, `backgroundColor` and `pipColor`, which work the same way they do on `Dice`.

### DiceGroup Component Props

| Prop        | Type                         | Default                            | Description                              |
| ----------- | ---------------------------- | ---------------------------------- | ---------------------------------------- |
| `onChange`  | `(values: number[]) => void` | -                                  | Callback fired when all dice have landed |
| `disabled`  | `boolean`                    | `false`                            | Disables rolling for all dice            |
| `className` | `string`                     | -                                  | Additional CSS class                     |
| `style`     | `CSSProperties`              | `{ display: 'flex', gap: '10px' }` | Inline styles                            |

## Advanced Usage

### Get your dice values from a server

In cases where cheating is a concern, you can pass an async `getNextValue` that asks your server for the number. The die will start rolling as soon as it's clicked, and it'll keep rolling until your server responds.

If the request fails, the die will show an X and go back to the number it had before, and `onChange` won't get called. The die doesn't have a timeout of its own, so if there's a chance that your server never responds, you'll want to add one to your request.

```jsx
const CustomDice = () => {
  const diceValueFromServer = useFetchFromServer();

  const [
    diceValue, // use me for other UI elements, no need to pass me to the dice component
    setDiceValue,
  ] = useState(undefined);

  const getNextValue = async () => {
    const response = await fetch('https://api.random.org/v1/dice');
    const data = await response.json();
    return data.value;
  };

  return (
    <Dice
      initialValue={diceValueFromServer}
      onChange={setDiceValue}
      getNextValue={getNextValue}
    />
  );
};
```

### Keyboards, screen readers and reduced motion

You can tab to a die and roll it with enter or space. Screen readers will read out the number it has, and they'll read out the new one when a roll is done. They'll call it "Roll the die" unless you pass down something else with the `label` prop.

If someone has reduced motion turned on in their system settings, the pips won't travel around the die. The old ones will shrink away and the new ones will grow in where they belong.

### Styled Dice

```jsx
const StyledDice = () => (
  <Dice borderWidth={2} borderRadius={20} size={80} pipSize={14} />
);
```

### Focus ring

When someone tabs to a die, it gets the browser's focus ring with a little space around it. If your site has its own styles for `:focus-visible`, the die will use those, and you can also pass CSS to `focusStyle` to change the color, the thickness or the gap.

```jsx
<Dice focusStyle={{ outline: '2px solid hotpink', outlineOffset: 6 }} />
```

### Ink look

There's also an ink look, where the corners are thicker and the walls bend away from the pips when they get close. I tuned this one with `swing` on and `squash` off.

```jsx
import { Dice, diceLooks } from '@scriptless/react-dice';

const InkDice = () => <Dice look={diceLooks.ink} swing squash={false} />;
```

## License

MIT © Gus Nordhielm

[npm-image]: https://img.shields.io/npm/v/@scriptless/react-dice.svg
[npm-url]: https://npmjs.org/package/@scriptless/react-dice
[license-image]: https://img.shields.io/badge/license-MIT-blue.svg
[license-url]: LICENSE
