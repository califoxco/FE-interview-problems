id: throttle
track: js
title: JS: write throttle
difficulty: Medium
time: 12
tags: closures, timers
=== description ===
The standard follow-up to debounce. Where debounce waits for a pause, throttle lets calls through **at most once per interval** while activity continues.

Export `throttle(fn, ms)`. It returns a new function with these rules:

- The **first** call runs `fn` immediately.
- For the next `ms` milliseconds, further calls do **not** run `fn` right away.
- If there were calls during that wait, `fn` runs **once** when the wait ends, with the arguments of the **last** of them. That run starts a new wait.
- If there were no calls during the wait, nothing runs at the end, and the next call runs immediately again.

```js
const log = throttle((x) => console.log(x), 100)
log(1)   // logs 1 now
log(2)   // ignored for now
log(3)   // ignored for now; remembered as the latest
// 100ms later: logs 3
```

You may use `setTimeout` and `clearTimeout`. No preview — run the tests.
=== starter ===
export function throttle(fn, ms) {
  // TODO
}
=== tests ===
test('the first call runs immediately', () => {
  const spy = fn()
  const t = mod.throttle(spy, 100)
  t('a')
  expect(spy).toHaveBeenCalledTimes(1)
  expect(spy).toHaveBeenCalledWith('a')
})

test('calls during the wait do not run immediately', () => {
  const spy = fn()
  const t = mod.throttle(spy, 100)
  t(1)
  t(2)
  t(3)
  expect(spy).toHaveBeenCalledTimes(1)
})

test('the last call made during the wait runs once when the wait ends', async () => {
  const spy = fn()
  const t = mod.throttle(spy, 100)
  t(1)
  t(2)
  t(3)
  await sleep(170)
  expect(spy).toHaveBeenCalledTimes(2)
  expect(spy).toHaveBeenCalledWith(3)
  expect(spy).not.toHaveBeenCalledWith(2)
})

test('nothing runs at the end of a wait with no calls in it', async () => {
  const spy = fn()
  const t = mod.throttle(spy, 80)
  t(1)
  await sleep(200)
  expect(spy).toHaveBeenCalledTimes(1)
})

test('after a quiet wait the next call runs immediately again', async () => {
  const spy = fn()
  const t = mod.throttle(spy, 80)
  t(1)
  await sleep(200)
  t(2)
  expect(spy).toHaveBeenCalledTimes(2)
  expect(spy).toHaveBeenCalledWith(2)
})

test('a steady stream of calls is limited to the interval', async () => {
  const spy = fn()
  const t = mod.throttle(spy, 100)
  for (let i = 0; i < 10; i++) {
    t(i)
    await sleep(20)
  }
  // about 200ms of calls: one leading run plus one or two trailing runs
  expect(spy.mock.calls.length).toBeGreaterThanOrEqual(2)
  expect(spy.mock.calls.length).toBeLessThanOrEqual(4)
})
=== solution ===
export function throttle(fn, ms) {
  let waiting = false
  let pending = null // arguments of the latest call made while waiting

  function run(args) {
    fn(...args)
    waiting = true
    setTimeout(() => {
      waiting = false
      if (pending) {
        const args = pending
        pending = null
        run(args) // runs fn and starts the next wait
      }
    }, ms)
  }

  return function throttled(...args) {
    if (waiting) pending = args
    else run(args)
  }
}
=== notes ===
**The shape**

Two pieces of closure state: `waiting` (are we inside an interval?) and `pending` (the newest arguments that arrived during it). Every call either runs now or overwrites `pending`.

**The simplest version** an interviewer will usually accept first, with no trailing call:

```js
function throttle(fn, ms) {
  let last = 0
  return (...args) => {
    const now = Date.now()
    if (now - last >= ms) {
      last = now
      fn(...args)
    }
  }
}
```

Say out loud what it loses: the final call of a burst is dropped, so a scroll handler would miss the final position. That is why the trailing run exists.

**Follow-ups**

- "Preserve `this`": return a normal `function`, capture `this` alongside the arguments, call `fn.apply(context, args)`.
- "Add `cancel()`": keep the timer id, `clearTimeout` it and reset `waiting` and `pending`.
- "When would you use `requestAnimationFrame` instead?" For visual updates: it throttles to the display's refresh rate for free.
