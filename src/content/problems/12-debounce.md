id: debounce
title: JS: write debounce
difficulty: Easy
time: 8
tags: closures, timers
=== description ===
Asked on its own, and as the first half of every "search as you type" question.

Export a function `debounce(fn, ms)` that returns a new function. Calling the returned function repeatedly delays `fn` until `ms` milliseconds have passed **since the last call**.

**Requirements**

- `fn` is not called immediately.
- A burst of calls results in **one** call to `fn`, with the arguments of the **last** call.
- After the wait has passed, a new call starts a new wait.
- The returned function has a `.cancel()` method that cancels a pending call.

```js
const save = debounce(text => console.log('saving', text), 300)
save('h'); save('he'); save('hey')   // logs "saving hey" once, 300ms later
```

No preview — run the tests.
=== starter ===
export function debounce(fn, ms) {
  // TODO
}
=== tests ===
test('does not call fn immediately', () => {
  const spy = fn()
  const d = mod.debounce(spy, 50)
  d()
  expect(spy).toHaveBeenCalledTimes(0)
})

test('calls fn once after the wait', async () => {
  const spy = fn()
  const d = mod.debounce(spy, 50)
  d()
  await sleep(120)
  expect(spy).toHaveBeenCalledTimes(1)
})

test('a burst results in one call with the last arguments', async () => {
  const spy = fn()
  const d = mod.debounce(spy, 60)
  d('a')
  d('b', 1)
  d('c', 2)
  await sleep(150)
  expect(spy).toHaveBeenCalledTimes(1)
  expect(spy).toHaveBeenCalledWith('c', 2)
})

test('each call restarts the wait', async () => {
  const spy = fn()
  const d = mod.debounce(spy, 100)
  d(1)
  await sleep(60)
  d(2)
  await sleep(60)
  expect(spy).toHaveBeenCalledTimes(0)
  await sleep(100)
  expect(spy).toHaveBeenCalledTimes(1)
  expect(spy).toHaveBeenCalledWith(2)
})

test('works again after firing', async () => {
  const spy = fn()
  const d = mod.debounce(spy, 40)
  d('x')
  await sleep(100)
  d('y')
  await sleep(100)
  expect(spy).toHaveBeenCalledTimes(2)
})

test('cancel() prevents the pending call', async () => {
  const spy = fn()
  const d = mod.debounce(spy, 50)
  d()
  d.cancel()
  await sleep(120)
  expect(spy).toHaveBeenCalledTimes(0)
})
=== solution ===
export function debounce(fn, ms) {
  let timer

  function debounced(...args) {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), ms)
  }

  debounced.cancel = () => clearTimeout(timer)

  return debounced
}
=== notes ===
**Five lines, three ideas**

- `timer` lives in the **closure**, so every call to `debounced` sees the same variable.
- Each call **clears the previous timer** and starts a new one. Only the last timer in a burst survives.
- `...args` forwards whatever the caller passed.

**Debounce vs throttle** (a guaranteed follow-up): debounce waits for a *pause* (search boxes, autosave, resize end). Throttle runs at most once per interval *during* activity (scroll position, drag, analytics).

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

**In React**: do not create the debounced function in the render body — you get a new one (with a new `timer`) every render. Either debounce the *value* with a `useDebounce` hook (next problem), or create the function once with `useMemo` / `useRef`.
