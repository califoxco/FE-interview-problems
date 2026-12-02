id: promise-helpers
track: js
title: JS: sleep, timeout and promisify
difficulty: Easy
time: 12
tags: promises, timers, callbacks
=== description ===
Three small helpers that all practise the same skill: **wrapping something in `new Promise`**.

Export:

**`sleep(ms)`** — returns a promise that resolves (with `undefined`) after `ms` milliseconds.

```js
await sleep(500)
```

**`withTimeout(promise, ms)`** — returns a promise that settles the same way as `promise` if that happens within `ms` milliseconds. Otherwise it rejects with an `Error` whose message is `'Timeout'`.

```js
const user = await withTimeout(fetchUser(), 3000)
```

**`promisify(fn)`** — converts a Node-style callback function into one that returns a promise. `fn` takes its normal arguments followed by a callback `(error, value) => void`. The returned function takes the same arguments **without** the callback.

```js
function readConfig(name, callback) { /* later: callback(null, data) or callback(error) */ }

const readConfigAsync = promisify(readConfig)
const data = await readConfigAsync('app')
```

No preview — run the tests.
=== starter ===
export function sleep(ms) {
  // TODO
}

export function withTimeout(promise, ms) {
  // TODO
}

export function promisify(fn) {
  // TODO
}
=== tests ===
const later = (value, ms) => new Promise((resolve) => setTimeout(() => resolve(value), ms))
const fail = (message, ms) => new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms))
const outcome = async (promise) => {
  try {
    return { ok: await promise }
  } catch (error) {
    return { error }
  }
}

test('sleep returns a promise', () => {
  expect(mod.sleep(1) instanceof Promise).toBe(true)
})

test('sleep resolves after roughly the given time', async () => {
  const started = Date.now()
  const result = await mod.sleep(80)
  expect(Date.now() - started).toBeGreaterThanOrEqual(70)
  expect(result).toBeUndefined()
})

test('sleep does not resolve early', async () => {
  let done = false
  mod.sleep(150).then(() => (done = true))
  await sleep(40)
  expect(done).toBe(false)
  await sleep(300)
  expect(done).toBe(true)
})

test('withTimeout resolves with the value when the promise is fast enough', async () => {
  expect(await mod.withTimeout(later('ok', 20), 500)).toBe('ok')
})

test('withTimeout rejects with "Timeout" when the promise is too slow', async () => {
  const started = Date.now()
  const result = await outcome(mod.withTimeout(later('too late', 1500), 60))
  expect(result.error instanceof Error).toBe(true)
  expect(result.error.message).toBe('Timeout')
  expect(Date.now() - started).toBeLessThan(1000)
})

test('withTimeout passes a rejection through', async () => {
  const result = await outcome(mod.withTimeout(fail('broken', 20), 500))
  expect(result.error.message).toBe('broken')
})

test('promisify resolves with the callback value', async () => {
  const double = (n, callback) => setTimeout(() => callback(null, n * 2), 10)
  const doubleAsync = mod.promisify(double)
  const promise = doubleAsync(21)
  expect(promise instanceof Promise).toBe(true)
  expect(await promise).toBe(42)
})

test('promisify rejects with the callback error', async () => {
  const broken = (callback) => setTimeout(() => callback(new Error('nope')), 10)
  const result = await outcome(mod.promisify(broken)())
  expect(result.error.message).toBe('nope')
})

test('promisify passes all arguments before the callback', async () => {
  const join = (a, b, c, callback) => callback(null, [a, b, c].join('-'))
  expect(await mod.promisify(join)('x', 'y', 'z')).toBe('x-y-z')
})

test('promisify works with a synchronous callback and falsy values', async () => {
  const zero = (callback) => callback(null, 0)
  expect(await mod.promisify(zero)()).toBe(0)
})
=== solution ===
export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timeout')), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

export function promisify(fn) {
  return function (...args) {
    return new Promise((resolve, reject) => {
      fn.call(this, ...args, (error, value) => {
        if (error) reject(error)
        else resolve(value)
      })
    })
  }
}
=== notes ===
**One pattern, three times**: create a promise, start the work inside it, call `resolve` or `reject` from the callback.

**`sleep`** — the one-liner to know by heart. `setTimeout(resolve, ms)` passes `resolve` itself as the callback. You will use it inside `retry`, polling and animation questions.

**`withTimeout`**

- Whoever settles first wins, because a promise settles once. The short version is `Promise.race([promise, timeoutPromise])`.
- Clear the timer when the real promise finishes. Without it the code still works, but a pending timer per call keeps running — in Node that keeps the process alive.
- This does **not** cancel the underlying work. For `fetch`, real cancellation needs an `AbortController`: `fetch(url, { signal: AbortSignal.timeout(3000) })`.

**`promisify`**

- The callback convention is **error first**: `(error, value)`.
- `if (error) reject(error) else resolve(value)` — check the error, not the value, so falsy results such as `0` still resolve.
- Going the other way, from a DOM-style API, is the same move: `new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject })`.
