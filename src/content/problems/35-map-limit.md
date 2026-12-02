id: map-limit
track: js
title: JS: run async tasks with a concurrency limit
difficulty: Hard
time: 20
tags: promises, async/await, concurrency
=== description ===
"You have 500 URLs to fetch, and the server allows 5 requests at a time." A favourite senior-level question.

Export `mapLimit(items, limit, worker)`:

- `worker(item, index)` returns a promise.
- Run the worker for every item, with **at most `limit` workers running at the same time**.
- As soon as one worker finishes, start the next waiting item. Do **not** process in fixed batches that wait for the whole batch to finish.
- Resolve with the array of results **in the same order as `items`**.
- If any worker rejects, reject with that error, and do not start any further items.
- An empty `items` array resolves with `[]`.

```js
const pages = await mapLimit(urls, 5, (url) => fetch(url).then((r) => r.text()))
```

No preview — run the tests.
=== starter ===
export function mapLimit(items, limit, worker) {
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
// A worker that records how many run at once. Each item is the time it takes, in ms.
const tracker = () => {
  const running = new Set()
  const t = { max: 0, started: [], runningAtStart: {} }
  t.worker = async (ms, index) => {
    t.runningAtStart[index] = [...running]
    running.add(index)
    t.started.push(index)
    t.max = Math.max(t.max, running.size)
    await sleep(ms)
    running.delete(index)
    return `item ${index}`
  }
  return t
}

test('returns a promise of the results', async () => {
  const promise = mod.mapLimit([1, 2, 3], 2, async (n) => n * 10)
  expect(promise instanceof Promise).toBe(true)
  expect(await promise).toEqual([10, 20, 30])
})

test('passes item and index to the worker', async () => {
  const seen = []
  await mod.mapLimit(['a', 'b'], 1, async (item, index) => {
    seen.push([item, index])
  })
  expect(seen).toEqual([
    ['a', 0],
    ['b', 1],
  ])
})

test('results are in input order even when later items finish first', async () => {
  const result = await mod.mapLimit([90, 10, 40], 3, async (ms, index) => {
    await sleep(ms)
    return `item ${index}`
  })
  expect(result).toEqual(['item 0', 'item 1', 'item 2'])
})

test('never runs more than the limit at once', async () => {
  const t = tracker()
  await mod.mapLimit([30, 30, 30, 30, 30, 30, 30], 3, t.worker)
  expect(t.max).toBe(3)
  expect(t.started).toHaveLength(7)
})

test('a limit of 1 runs one at a time, in order', async () => {
  const t = tracker()
  await mod.mapLimit([20, 5, 10], 1, t.worker)
  expect(t.max).toBe(1)
  expect(t.started).toEqual([0, 1, 2])
})

test('a limit larger than the list runs everything at once', async () => {
  const t = tracker()
  const result = await mod.mapLimit([20, 20, 20], 10, t.worker)
  expect(t.max).toBe(3)
  expect(result).toHaveLength(3)
})

test('starts the next item as soon as a slot frees up (no fixed batches)', async () => {
  const t = tracker()
  // Item 0 is slow. Item 2 must start when item 1 finishes, while item 0 is still running.
  await mod.mapLimit([400, 20, 20, 20], 2, t.worker)
  expect(t.runningAtStart[2]).toContain(0)
  expect(t.runningAtStart[3]).toContain(0)
  expect(t.max).toBe(2)
})

test('an empty list resolves with []', async () => {
  const result = await Promise.race([mod.mapLimit([], 3, async () => 1), sleep(300).then(() => 'never settled')])
  expect(result).toEqual([])
})

test('rejects when a worker rejects', async () => {
  const result = await outcome(
    mod.mapLimit([1, 2, 3], 2, async (n) => {
      await sleep(10)
      if (n === 2) throw new Error('item 2 failed')
      return n
    }),
  )
  expect(result.error.message).toBe('item 2 failed')
})

test('does not start more items after a failure', async () => {
  const started = []
  const result = await outcome(
    mod.mapLimit([1, 2, 3, 4, 5, 6], 2, async (n) => {
      started.push(n)
      await sleep(20)
      if (n === 1) throw new Error('stop')
      return n
    }),
  )
  await sleep(150)
  expect(result.error.message).toBe('stop')
  expect(started.length).toBeLessThanOrEqual(3)
})
=== solution ===
export function mapLimit(items, limit, worker) {
  return new Promise((resolve, reject) => {
    const results = new Array(items.length)
    let next = 0 // index of the next item to start
    let finished = 0
    let failed = false

    if (items.length === 0) {
      resolve(results)
      return
    }

    function startNext() {
      if (failed || next >= items.length) return
      const index = next++
      Promise.resolve()
        .then(() => worker(items[index], index))
        .then(
          (value) => {
            results[index] = value
            finished += 1
            if (finished === items.length) resolve(results)
            else startNext() // this slot is free: pull the next item
          },
          (error) => {
            failed = true
            reject(error)
          },
        )
    }

    // Open `limit` slots. Each one keeps pulling items until none are left.
    for (let i = 0; i < Math.min(limit, items.length); i++) startNext()
  })
}
=== notes ===
**The mental model: `limit` lanes, one shared queue.** Each lane takes the next item, runs it, and when it finishes takes another. Nothing waits for a "batch".

- `next` is the shared cursor. `const index = next++` claims an item; JavaScript is single-threaded, so two lanes can never claim the same one.
- Results are stored by index, completions are counted — the same two rules as `Promise.all`.
- A `failed` flag stops lanes from starting new work after a rejection. Work already in flight cannot be stopped without an `AbortSignal`.

**The async/await version** many people find easier to write under pressure:

```js
async function mapLimit(items, limit, worker) {
  const results = new Array(items.length)
  let next = 0

  async function lane() {
    while (next < items.length) {
      const index = next++
      results[index] = await worker(items[index], index)
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane))
  return results
}
```

Each `lane` is a loop; `Promise.all` waits for all lanes and rejects on the first failure. (To also stop the other lanes after a failure, set a flag in a `catch` and check it in the `while`.)

**The wrong answer** interviewers are checking for: chunk the list into groups of `limit` and `await Promise.all(chunk)` for each. It respects the limit but one slow item holds up its whole batch — the "no fixed batches" test fails.

**Follow-ups**: a reusable `limiter(fn)` wrapper (the `p-limit` library); per-item retry (combine with the [retry](#/practice/retry) problem); reporting progress; adding items while it runs (a task queue class with `add()`).
