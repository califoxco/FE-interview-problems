id: retry
track: js
title: JS: retry with backoff
difficulty: Medium
time: 15
tags: promises, async/await, timers
=== description ===
"The API is flaky — make this call retry." Export an async function:

`retry(task, retries = 3, delay = 0)`

- `task` is a function that returns a promise. Call it. If it fulfils, resolve with its value.
- If it rejects, wait and call it again, up to `retries` **additional** attempts. So `retries = 3` means at most 4 calls in total.
- If every attempt fails, reject with the error of the **last** attempt.
- Do not call `task` again after a success.
- **Backoff**: wait `delay` ms before the first retry, and double the wait before each later one (`delay`, `2 × delay`, `4 × delay`, …).
- `task` is called with the attempt number, starting at `1`.

```js
const user = await retry(() => fetch('/api/user').then((r) => r.json()), 3, 200)
// waits 200ms, 400ms, 800ms between attempts
```

No preview — run the tests.
=== starter ===
export async function retry(task, retries = 3, delay = 0) {
  // TODO
}
=== tests ===
const outcome = async (promise) => {
  try {
    return { ok: await promise }
  } catch (error) {
    return { error }
  }
}
// A task that fails `failures` times, then succeeds.
const flaky = (failures) => {
  let calls = 0
  return fn(async () => {
    calls += 1
    if (calls <= failures) throw new Error(`fail ${calls}`)
    return `ok after ${calls}`
  })
}

test('resolves immediately when the task succeeds', async () => {
  const task = flaky(0)
  expect(await mod.retry(task, 3, 0)).toBe('ok after 1')
  expect(task).toHaveBeenCalledTimes(1)
})

test('retries until the task succeeds', async () => {
  const task = flaky(2)
  expect(await mod.retry(task, 3, 0)).toBe('ok after 3')
  expect(task).toHaveBeenCalledTimes(3)
})

test('does not call the task again after a success', async () => {
  const task = flaky(1)
  await mod.retry(task, 5, 0)
  await sleep(50)
  expect(task).toHaveBeenCalledTimes(2)
})

test('gives up after the given number of retries and rejects with the last error', async () => {
  const task = flaky(10)
  const result = await outcome(mod.retry(task, 2, 0))
  expect(task).toHaveBeenCalledTimes(3)
  expect(result.error.message).toBe('fail 3')
})

test('retries = 0 means a single attempt', async () => {
  const task = flaky(10)
  const result = await outcome(mod.retry(task, 0, 0))
  expect(task).toHaveBeenCalledTimes(1)
  expect(result.error.message).toBe('fail 1')
})

test('succeeding on the last allowed attempt still resolves', async () => {
  const task = flaky(2)
  expect(await mod.retry(task, 2, 0)).toBe('ok after 3')
})

test('passes the attempt number to the task', async () => {
  const seen = []
  await outcome(
    mod.retry(
      async (attempt) => {
        seen.push(attempt)
        throw new Error('always')
      },
      2,
      0,
    ),
  )
  expect(seen).toEqual([1, 2, 3])
})

test('waits before retrying', async () => {
  const task = flaky(1)
  const promise = mod.retry(task, 3, 150)
  await sleep(40)
  expect(task).toHaveBeenCalledTimes(1)
  await promise
  expect(task).toHaveBeenCalledTimes(2)
})

test('doubles the wait each time', async () => {
  const task = flaky(2)
  const started = Date.now()
  await mod.retry(task, 3, 50)
  // 50ms + 100ms of waiting
  expect(Date.now() - started).toBeGreaterThanOrEqual(140)
})

test('does not wait after the final failure', async () => {
  const task = flaky(10)
  const started = Date.now()
  await outcome(mod.retry(task, 1, 60))
  // one wait of 60ms, not 60 + 120
  expect(Date.now() - started).toBeLessThan(175)
})
=== solution ===
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export async function retry(task, retries = 3, delay = 0) {
  let wait = delay
  for (let attempt = 1; ; attempt++) {
    try {
      return await task(attempt)
    } catch (error) {
      if (attempt > retries) throw error // out of attempts: the last error
      await sleep(wait)
      wait *= 2
    }
  }
}
=== notes ===
**`async/await` makes this a loop.** `try` the call and `return` its value; in `catch`, either give up or wait and go round again.

- `return await task()` — the `await` is required here. A plain `return task()` leaves the `try` block before the promise settles, so the `catch` never sees the rejection.
- The attempt count is the stop condition: attempt 1 is the first call; `attempt > retries` means all additional tries are used up.
- Throw **before** sleeping on the final failure, so the caller does not wait for nothing.

**The recursive version** is just as acceptable:

```js
function retry(task, retries = 3, delay = 0, attempt = 1) {
  return task(attempt).catch((error) => {
    if (attempt > retries) throw error
    return sleep(delay).then(() => retry(task, retries, delay * 2, attempt + 1))
  })
}
```

**Follow-ups**

- "Why exponential backoff?" Retrying instantly hammers a server that is already struggling. Doubling the wait gives it room. Production systems add **jitter** (a random part of the delay) so that many clients do not retry in lockstep.
- "Should every error be retried?" No. Retry network errors and 5xx / 429 responses; a 400 or 404 will fail the same way every time. Take a `shouldRetry(error)` predicate.
- "Cap the delay" — `Math.min(wait * 2, maxDelay)`.
- "Make it cancellable" — accept an `AbortSignal` and check it before each attempt.
