id: promise-all
track: js
title: JS: Promise.all, allSettled and race
difficulty: Medium
time: 18
tags: promises, async
=== description ===
The most common promise question. Write the three combinators yourself, **without using `Promise.all`, `Promise.allSettled`, `Promise.race` or `Promise.any`**. You may use `new Promise`, `Promise.resolve` and `.then`.

Each takes an array whose items may be promises **or plain values**.

**`promiseAll(items)`**
- Resolves with an array of the values, **in the same order as the input**, no matter which finished first.
- Rejects as soon as any item rejects, with that reason.
- An empty array resolves with `[]`.

**`promiseAllSettled(items)`**
- Never rejects. Resolves when everything has settled, with one entry per item, in input order:
  `{ status: 'fulfilled', value }` or `{ status: 'rejected', reason }`.

**`promiseRace(items)`**
- Settles the same way as the **first** item to settle, whether that is a fulfilment or a rejection.

```js
await promiseAll([fetchUser(), 42, fetchPosts()])   // [user, 42, posts]
```

No preview — run the tests.
=== starter ===
export function promiseAll(items) {
  // TODO
}

export function promiseAllSettled(items) {
  // TODO
}

export function promiseRace(items) {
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

test('does not use the built-in combinators', () => {
  expect(source).not.toMatch(/Promise\s*\.\s*(all|allSettled|race|any)\b/)
})

test('promiseAll returns a promise', () => {
  expect(mod.promiseAll([]) instanceof Promise).toBe(true)
})

test('promiseAll resolves with all values', async () => {
  expect(await mod.promiseAll([later('a', 10), later('b', 20)])).toEqual(['a', 'b'])
})

test('promiseAll keeps input order regardless of timing', async () => {
  expect(await mod.promiseAll([later('slow', 80), later('fast', 10), later('mid', 40)])).toEqual(['slow', 'fast', 'mid'])
})

test('promiseAll accepts plain values', async () => {
  expect(await mod.promiseAll([1, later(2, 10), 'three'])).toEqual([1, 2, 'three'])
})

test('promiseAll of an empty array resolves with []', async () => {
  const result = await Promise.race([mod.promiseAll([]), later('never settled', 300)])
  expect(result).toEqual([])
})

test('promiseAll rejects with the first rejection', async () => {
  const result = await outcome(mod.promiseAll([later('a', 60), fail('boom', 10), fail('later boom', 40)]))
  expect(result.error.message).toBe('boom')
})

test('promiseAll rejects without waiting for slow items', async () => {
  const started = Date.now()
  const result = await outcome(mod.promiseAll([later('slow', 1500), fail('quick', 10)]))
  expect(result.error.message).toBe('quick')
  expect(Date.now() - started).toBeLessThan(1000)
})

test('promiseAllSettled reports every outcome in order', async () => {
  const result = await mod.promiseAllSettled([later('a', 40), fail('bad', 10), 7])
  expect(result).toHaveLength(3)
  expect(result[0]).toEqual({ status: 'fulfilled', value: 'a' })
  expect(result[1].status).toBe('rejected')
  expect(result[1].reason.message).toBe('bad')
  expect(result[2]).toEqual({ status: 'fulfilled', value: 7 })
})

test('promiseAllSettled never rejects, and handles an empty array', async () => {
  const all = await outcome(mod.promiseAllSettled([fail('x', 5), fail('y', 10)]))
  expect(all.ok.map((r) => r.status)).toEqual(['rejected', 'rejected'])
  const empty = await Promise.race([mod.promiseAllSettled([]), later('never settled', 300)])
  expect(empty).toEqual([])
})

test('promiseRace resolves with the first to fulfil', async () => {
  expect(await mod.promiseRace([later('slow', 80), later('fast', 10)])).toBe('fast')
})

test('promiseRace rejects when the first to settle is a rejection', async () => {
  const result = await outcome(mod.promiseRace([later('slow', 80), fail('fast fail', 10)]))
  expect(result.error.message).toBe('fast fail')
})

test('promiseRace ignores a later rejection', async () => {
  const result = await outcome(mod.promiseRace([fail('late', 60), later('winner', 10)]))
  expect(result.ok).toBe('winner')
  await sleep(80)
})

test('promiseRace accepts plain values', async () => {
  expect(await mod.promiseRace([later('slow', 50), 'now'])).toBe('now')
})
=== solution ===
export function promiseAll(items) {
  return new Promise((resolve, reject) => {
    const results = new Array(items.length)
    let remaining = items.length
    if (remaining === 0) {
      resolve(results)
      return
    }
    items.forEach((item, index) => {
      // Promise.resolve lets plain values through the same path.
      Promise.resolve(item).then((value) => {
        results[index] = value // by index: input order, not completion order
        remaining -= 1
        if (remaining === 0) resolve(results)
      }, reject) // first rejection wins; later ones are ignored
    })
  })
}

export function promiseAllSettled(items) {
  // Turn every item into a promise that always fulfils, then reuse promiseAll.
  return promiseAll(
    items.map((item) =>
      Promise.resolve(item).then(
        (value) => ({ status: 'fulfilled', value }),
        (reason) => ({ status: 'rejected', reason }),
      ),
    ),
  )
}

export function promiseRace(items) {
  return new Promise((resolve, reject) => {
    for (const item of items) {
      Promise.resolve(item).then(resolve, reject)
    }
  })
}
=== notes ===
**`promiseAll`, piece by piece**

- Wrap everything in **one** `new Promise`. You resolve it yourself when the count reaches zero.
- `Promise.resolve(item)` so that plain values and promises take the same path.
- `results[index] = value`, never `push` — the fast item must not jump the queue.
- A **counter**, not `results.length`: assigning `results[2]` first makes the length 3 with two holes.
- Pass `reject` as the second argument of `.then`. A promise settles only once, so the first rejection wins and you need no "already rejected" flag.
- The empty array: with nothing to wait for, no `.then` ever runs, so resolve immediately or the promise hangs forever.

**`promiseAllSettled`** is `promiseAll` over promises that cannot fail. Showing that reuse is worth more than writing a second loop.

**`promiseRace`** is three lines because settling is one-shot: attach `resolve` and `reject` to everything; only the first call has any effect. `promiseRace([])` never settles — the same as the real one.

**`Promise.any`** (follow-up) is the mirror image of `all`: resolve on the first fulfilment, count the **rejections**, and reject with an `AggregateError` when all have failed.

**With async/await?** `for (const p of items) results.push(await p)` gives the right values in the right order, but it attaches handlers one at a time, so a rejection in a later item goes unnoticed (and unhandled) until every earlier item has finished. Say that if you are tempted to write it.
