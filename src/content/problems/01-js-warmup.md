id: js-warmup
title: JS warm-up: immutable array helpers
difficulty: Easy
time: 12
tags: map, filter, reduce, sort, spread
=== description ===
No React yet. These five helpers are the array and object operations you will type inside every `setState` call for the next two days. Write them **without mutating the inputs**.

Export each function by name:

- `toggleInList(list, value)` — if `value` is in `list`, return a new array without it; otherwise return a new array with it appended.
- `updateById(items, id, patch)` — return a new array where the item with that `id` is replaced by a copy merged with `patch`. Other items keep their identity (same object reference).
- `removeById(items, id)` — new array without that item.
- `sortBy(items, key, direction = 'asc')` — new sorted array. Numbers sort numerically, strings alphabetically (`localeCompare`). `direction` is `'asc'` or `'desc'`.
- `groupBy(items, getKey)` — an object mapping each key to the array of items with that key, in original order.

```js
groupBy([{ n: 'a', t: 'x' }, { n: 'b', t: 'y' }, { n: 'c', t: 'x' }], i => i.t)
// { x: [{ n: 'a', t: 'x' }, { n: 'c', t: 'x' }], y: [{ n: 'b', t: 'y' }] }
```

There is no preview for this one — run the tests.
=== starter ===
export function toggleInList(list, value) {
  // TODO
}

export function updateById(items, id, patch) {
  // TODO
}

export function removeById(items, id) {
  // TODO
}

export function sortBy(items, key, direction = 'asc') {
  // TODO
}

export function groupBy(items, getKey) {
  // TODO
}
=== tests ===
const people = () => [
  { id: 1, name: 'Mia', age: 30, team: 'red' },
  { id: 2, name: 'Al', age: 9, team: 'blue' },
  { id: 3, name: 'Zoe', age: 25, team: 'red' },
]

test('toggleInList adds a missing value and removes an existing one', () => {
  const list = [1, 2, 3]
  expect(mod.toggleInList(list, 4)).toEqual([1, 2, 3, 4])
  expect(mod.toggleInList(list, 2)).toEqual([1, 3])
  expect(list).toEqual([1, 2, 3])
})

test('updateById merges the patch into a copy', () => {
  const items = people()
  const first = items[0]
  const out = mod.updateById(items, 2, { age: 10 })
  expect(out[1]).toEqual({ id: 2, name: 'Al', age: 10, team: 'blue' })
  expect(items[1].age).toBe(9)
  expect(out === items).toBe(false)
  expect(out[0] === first).toBe(true)
})

test('removeById returns a new array without the item', () => {
  const items = people()
  expect(mod.removeById(items, 1).map((p) => p.id)).toEqual([2, 3])
  expect(items).toHaveLength(3)
})

test('sortBy sorts strings alphabetically, both directions', () => {
  const items = people()
  expect(mod.sortBy(items, 'name').map((p) => p.name)).toEqual(['Al', 'Mia', 'Zoe'])
  expect(mod.sortBy(items, 'name', 'desc').map((p) => p.name)).toEqual(['Zoe', 'Mia', 'Al'])
})

test('sortBy sorts numbers numerically', () => {
  expect(mod.sortBy(people(), 'age').map((p) => p.age)).toEqual([9, 25, 30])
  expect(mod.sortBy(people(), 'age', 'desc').map((p) => p.age)).toEqual([30, 25, 9])
})

test('sortBy does not mutate its input', () => {
  const items = people()
  mod.sortBy(items, 'age')
  expect(items.map((p) => p.id)).toEqual([1, 2, 3])
})

test('groupBy groups in original order', () => {
  const out = mod.groupBy(people(), (p) => p.team)
  expect(Object.keys(out).sort()).toEqual(['blue', 'red'])
  expect(out.red.map((p) => p.id)).toEqual([1, 3])
  expect(out.blue.map((p) => p.id)).toEqual([2])
})
=== solution ===
export function toggleInList(list, value) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}

export function updateById(items, id, patch) {
  return items.map((item) => (item.id === id ? { ...item, ...patch } : item))
}

export function removeById(items, id) {
  return items.filter((item) => item.id !== id)
}

export function sortBy(items, key, direction = 'asc') {
  const sign = direction === 'asc' ? 1 : -1
  return [...items].sort((a, b) => {
    const x = a[key]
    const y = b[key]
    const cmp = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))
    return cmp * sign
  })
}

export function groupBy(items, getKey) {
  return items.reduce((groups, item) => {
    const key = getKey(item)
    ;(groups[key] ??= []).push(item)
    return groups
  }, {})
}
=== notes ===
**What to take away**

- `map` to update, `filter` to remove, spread to add. Those three cover nearly every state update on a list.
- `sort` mutates — always copy first (`[...items]`), or use `toSorted`.
- The comparator returns negative / zero / positive. `a - b` for numbers, `a.localeCompare(b)` for strings. Multiply by `-1` to reverse rather than writing a second comparator.
- Mutating the accumulator inside `reduce` is fine: it is a fresh object you created in that call, not shared state.
- Modern runtimes have `Object.groupBy(items, getKey)` built in. Worth mentioning; still be able to write the `reduce`.
