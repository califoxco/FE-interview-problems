id: deep-equal
track: js
title: JS: deep equal
difficulty: Medium
time: 12
tags: recursion, objects, equality
=== description ===
Export `deepEqual(a, b)`. It returns `true` when the two values have the same structure and the same contents, and `false` otherwise. It always returns a boolean.

**Requirements**

- Primitives compare by value. `NaN` equals `NaN`.
- Arrays are equal when they have the same length and every element is deep-equal, in order.
- Plain objects are equal when they have the same set of keys and every value is deep-equal. Key order does not matter.
- An array never equals a plain object, even when the keys match (`[1]` vs `{ 0: 1 }`).
- `null` only equals `null`.
- `Date` objects are equal when they hold the same time.

```js
deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] })   // true
deepEqual({ a: 1 }, { a: 1, b: undefined })             // false
```

No preview — run the tests.
=== starter ===
export function deepEqual(a, b) {
  // TODO
}
=== tests ===
test('primitives compare by value', () => {
  expect(mod.deepEqual(1, 1)).toBe(true)
  expect(mod.deepEqual('a', 'a')).toBe(true)
  expect(mod.deepEqual(1, 2)).toBe(false)
  expect(mod.deepEqual(1, '1')).toBe(false)
  expect(mod.deepEqual(true, false)).toBe(false)
  expect(mod.deepEqual(undefined, undefined)).toBe(true)
})

test('NaN equals NaN', () => {
  expect(mod.deepEqual(NaN, NaN)).toBe(true)
  expect(mod.deepEqual({ n: NaN }, { n: NaN })).toBe(true)
})

test('null and undefined', () => {
  expect(mod.deepEqual(null, null)).toBe(true)
  expect(mod.deepEqual(null, undefined)).toBe(false)
  expect(mod.deepEqual(null, {})).toBe(false)
  expect(mod.deepEqual({}, null)).toBe(false)
  expect(mod.deepEqual(0, null)).toBe(false)
})

test('flat objects', () => {
  expect(mod.deepEqual({ a: 1, b: 2 }, { a: 1, b: 2 })).toBe(true)
  expect(mod.deepEqual({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true)
  expect(mod.deepEqual({ a: 1, b: 2 }, { a: 1, b: 3 })).toBe(false)
  expect(mod.deepEqual({}, {})).toBe(true)
})

test('a different number of keys is not equal', () => {
  expect(mod.deepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false)
  expect(mod.deepEqual({ a: 1, b: 2 }, { a: 1 })).toBe(false)
  expect(mod.deepEqual({ a: 1 }, { a: 1, b: undefined })).toBe(false)
  expect(mod.deepEqual({ a: undefined }, { b: undefined })).toBe(false)
})

test('arrays', () => {
  expect(mod.deepEqual([1, 2, 3], [1, 2, 3])).toBe(true)
  expect(mod.deepEqual([1, 2, 3], [1, 3, 2])).toBe(false)
  expect(mod.deepEqual([1, 2], [1, 2, 3])).toBe(false)
  expect(mod.deepEqual([], [])).toBe(true)
})

test('nested structures', () => {
  const make = () => ({ user: { name: 'Mia', tags: ['a', { deep: [1, 2] }] }, n: 1 })
  expect(mod.deepEqual(make(), make())).toBe(true)
  const changed = make()
  changed.user.tags[1].deep[1] = 3
  expect(mod.deepEqual(make(), changed)).toBe(false)
})

test('an array is not equal to an object with the same keys', () => {
  expect(mod.deepEqual([1, 2], { 0: 1, 1: 2 })).toBe(false)
  expect(mod.deepEqual([], {})).toBe(false)
})

test('dates compare by time', () => {
  expect(mod.deepEqual(new Date(2024, 0, 1), new Date(2024, 0, 1))).toBe(true)
  expect(mod.deepEqual(new Date(2024, 0, 1), new Date(2024, 0, 2))).toBe(false)
  expect(mod.deepEqual({ d: new Date(5) }, { d: new Date(5) })).toBe(true)
})

test('the same reference is equal', () => {
  const obj = { a: [1] }
  expect(mod.deepEqual(obj, obj)).toBe(true)
})
=== solution ===
export function deepEqual(a, b) {
  // Same reference, same primitive, or both NaN.
  if (Object.is(a, b)) return true

  // From here both must be non-null objects.
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false

  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime()
  }

  if (Array.isArray(a) !== Array.isArray(b)) return false

  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false

  // Works for arrays too: their keys are '0', '1', ...
  return keysA.every((key) => Object.hasOwn(b, key) && deepEqual(a[key], b[key]))
}
=== notes ===
**The order of the checks is the answer**

1. `Object.is(a, b)` — covers identical references, equal primitives and `NaN`. (`===` is fine if you add `a !== a && b !== b` for `NaN`.)
2. If either is not a non-null object, they are different — step 1 would already have returned `true` otherwise.
3. Special objects (`Date`).
4. Array vs non-array mismatch.
5. Same number of keys, then every key of `a` exists in `b` with a deep-equal value.

**Two bugs to avoid**

- Comparing only the keys of `a`: `{ a: 1 }` vs `{ a: 1, b: 2 }` looks equal. Compare the key **counts** first.
- Skipping `Object.hasOwn(b, key)`: `{ a: undefined }` vs `{ b: undefined }` have one key each and `a.a === b.a`, so they look equal.

**Where React fits**: React never does this. `useEffect` dependencies, `memo` props and `useState` bail-outs all use `Object.is` on each value — reference equality. That is why a new object literal in a dependency array re-runs the effect every render, and why the fix is stable references, not deep comparison.

**Follow-ups**: `Map` / `Set` support; cycles (keep a set of visited pairs); "why not compare `JSON.stringify` output?" — key order, `undefined`, `Date`, and cost.
