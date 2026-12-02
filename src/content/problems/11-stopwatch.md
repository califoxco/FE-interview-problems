id: stopwatch
title: Stopwatch
difficulty: Medium
time: 15
tags: setInterval, cleanup, stale closures
=== description ===
Timers are where stale closures and missing cleanups show up. Build a stopwatch.

**Requirements**

- `data-testid="time"` shows elapsed seconds with one decimal: `0.0`, `0.1`, … `12.3`. It starts at `0.0` and is not running.
- `data-testid="start"` starts (or resumes) the stopwatch.
- `data-testid="stop"` pauses it; the displayed time stays.
- `data-testid="reset"` stops it and returns to `0.0`.
- Pressing Start while already running must **not** make it run faster.
- The interval must be cleared when the component unmounts.

Format with `(ms / 1000).toFixed(1)`.
=== starter ===
import { useEffect, useRef, useState } from 'react'

export default function App() {
  return (
    <div>
      <h1 data-testid="time">0.0</h1>
    </div>
  )
}
=== tests ===
const time = () => parseFloat(screen.getByTestId('time').textContent)
const press = (id) => user.click(screen.getByTestId(id))

test('starts at 0.0 and does not run by itself', async () => {
  render(<App />)
  expect(screen.getByTestId('time').textContent.trim()).toBe('0.0')
  await sleep(250)
  expect(time()).toBe(0)
})

test('start makes the time advance', async () => {
  render(<App />)
  await press('start')
  await sleep(450)
  expect(time()).toBeGreaterThanOrEqual(0.3)
  expect(time()).toBeLessThanOrEqual(0.7)
})

test('stop freezes the time', async () => {
  render(<App />)
  await press('start')
  await sleep(300)
  await press('stop')
  const frozen = time()
  expect(frozen).toBeGreaterThan(0)
  await sleep(300)
  expect(time()).toBe(frozen)
})

test('start resumes from where it stopped', async () => {
  render(<App />)
  await press('start')
  await sleep(300)
  await press('stop')
  const first = time()
  await press('start')
  await sleep(300)
  await press('stop')
  expect(time()).toBeGreaterThan(first + 0.1)
})

test('pressing start twice does not double the speed', async () => {
  render(<App />)
  await press('start')
  await press('start')
  await sleep(500)
  await press('stop')
  expect(time()).toBeLessThanOrEqual(0.8)
  await sleep(250)
  expect(time()).toBeLessThanOrEqual(0.8)
})

test('reset stops and returns to 0.0', async () => {
  render(<App />)
  await press('start')
  await sleep(250)
  await press('reset')
  expect(time()).toBe(0)
  await sleep(250)
  expect(time()).toBe(0)
})
=== solution ===
import { useEffect, useState } from 'react'

export default function App() {
  const [elapsed, setElapsed] = useState(0) // milliseconds
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return

    let last = Date.now()
    const id = setInterval(() => {
      const now = Date.now()
      const delta = now - last
      last = now
      setElapsed((e) => e + delta) // updater: never reads a stale `elapsed`
    }, 50)

    return () => clearInterval(id)
  }, [running])

  function reset() {
    setRunning(false)
    setElapsed(0)
  }

  return (
    <div>
      <h1 data-testid="time">{(elapsed / 1000).toFixed(1)}</h1>
      <button data-testid="start" onClick={() => setRunning(true)}>
        Start
      </button>
      <button data-testid="stop" onClick={() => setRunning(false)}>
        Stop
      </button>
      <button data-testid="reset" onClick={reset}>
        Reset
      </button>
    </div>
  )
}
=== notes ===
**Why `running` is state and the interval lives in an effect**

The interval is an external system; "is the stopwatch running" is the state it synchronises with. `running` true → set up an interval. `running` false or unmount → cleanup clears it. Pressing Start twice sets `true` to `true`: no re-render, no second interval. The double-speed bug cannot happen.

The other common approach — `intervalRef.current = setInterval(...)` in the click handler — works, but you must remember to guard against double start and to clear on unmount with a separate effect. More places to get it wrong.

**Stale closure**: `setElapsed(elapsed + delta)` inside the interval would read the `elapsed` from the render in which the effect ran. The updater form `e => e + delta` always gets the latest.

**Accuracy**: intervals drift and are throttled in background tabs, so add the *measured* time difference (`Date.now()`) rather than assuming each tick is exactly 50 ms. Mentioning this is a strong signal.

**Keep the updater pure**: note that `last = now` is outside the updater function. StrictMode calls updaters twice; side effects inside them would run twice.
