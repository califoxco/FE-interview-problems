id: counter
title: Counter with a step
difficulty: Easy
time: 8
tags: useState, events, controlled input
=== description ===
The warm-up every platform starts with. Type it from an empty file, imports included.

**Requirements**

- Show the current count, starting at `0`, in an element with `data-testid="count"`.
- A number input with `data-testid="step"`, starting at `1`.
- A button with `data-testid="increment"` adds the step to the count.
- A button with `data-testid="decrement"` subtracts the step, but the count **never goes below 0**.
- A button with `data-testid="reset"` sets the count back to `0` (the step stays as it is).
=== starter ===
export default function App() {
  return <div>Build the counter here</div>
}
=== tests ===
const count = () => screen.getByTestId('count').textContent.trim()
const setStep = async (n) => {
  const step = screen.getByTestId('step')
  await user.clear(step)
  await user.type(step, String(n))
}

test('starts at 0 with a step of 1', () => {
  render(<App />)
  expect(count()).toBe('0')
  expect(screen.getByTestId('step')).toHaveValue(1)
})

test('increments and decrements by 1 by default', async () => {
  render(<App />)
  await user.click(screen.getByTestId('increment'))
  await user.click(screen.getByTestId('increment'))
  expect(count()).toBe('2')
  await user.click(screen.getByTestId('decrement'))
  expect(count()).toBe('1')
})

test('uses the step value', async () => {
  render(<App />)
  await setStep(5)
  await user.click(screen.getByTestId('increment'))
  await user.click(screen.getByTestId('increment'))
  expect(count()).toBe('10')
  await user.click(screen.getByTestId('decrement'))
  expect(count()).toBe('5')
})

test('never goes below 0', async () => {
  render(<App />)
  await user.click(screen.getByTestId('increment'))
  await setStep(5)
  await user.click(screen.getByTestId('decrement'))
  expect(count()).toBe('0')
  await user.click(screen.getByTestId('decrement'))
  expect(count()).toBe('0')
})

test('reset returns to 0 and keeps the step', async () => {
  render(<App />)
  await setStep(3)
  await user.click(screen.getByTestId('increment'))
  await user.click(screen.getByTestId('reset'))
  expect(count()).toBe('0')
  await user.click(screen.getByTestId('increment'))
  expect(count()).toBe('3')
})
=== solution ===
import { useState } from 'react'

export default function App() {
  const [count, setCount] = useState(0)
  const [step, setStep] = useState(1)

  return (
    <div>
      <h1 data-testid="count">{count}</h1>
      <button data-testid="decrement" onClick={() => setCount((c) => Math.max(0, c - step))}>
        -
      </button>
      <button data-testid="increment" onClick={() => setCount((c) => c + step)}>
        +
      </button>
      <button data-testid="reset" onClick={() => setCount(0)}>
        Reset
      </button>
      <label>
        Step
        <input data-testid="step" type="number" value={step} onChange={(e) => setStep(Number(e.target.value))} />
      </label>
    </div>
  )
}
=== notes ===
**What interviewers look for**

- `Number(e.target.value)` — without it, the step is a string and `count + step` concatenates (`"05"`, `"055"`).
- Updater functions (`c => c + step`). Not strictly required here, but it is the habit that prevents bugs later and costs nothing.
- The clamp lives in the handler. There is no "if count < 0, fix it" effect.
