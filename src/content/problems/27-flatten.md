id: flatten
track: js
title: JS: flatten an array and an object
difficulty: Medium
time: 12
tags: recursion, arrays, objects
=== description ===
Two recursion classics. Do not use the built-in `.flat()` or `.flatMap()`.

**`flatten(array, depth = Infinity)`** returns a new array with nested arrays unpacked, up to `depth` levels. With no depth given, flatten completely.

```js
flatten([1, [2, [3, [4]]]])       // [1, 2, 3, 4]
flatten([1, [2, [3, [4]]]], 1)    // [1, 2, [3, [4]]]
```

**`flattenObject(object)`** returns a new one-level object whose keys are the dot-separated paths to every value.

```js
flattenObject({ a: 1, b: { c: 2, d: { e: 3 } } })
// { a: 1, 'b.c': 2, 'b.d.e': 3 }
```

- Only **plain nested objects** are unpacked. Arrays, `null` and everything else are values and stay as they are.
- Neither function may change its input.

No preview — run the tests.
=== starter ===
export function flatten(array, depth = Infinity) {
  // TODO
}

export function flattenObject(object) {
  // TODO
}
=== tests ===
test('does not use the built-in flat', () => {
  expect(source).not.toMatch(/\.(flat|flatMap)\s*\(/)
})

test('flatten unpacks every level by default', () => {
  expect(mod.flatten([1, [2, [3, [4, [5]]]]])).toEqual([1, 2, 3, 4, 5])
  expect(mod.flatten([[1, 2], [3], [], [[4]]])).toEqual([1, 2, 3, 4])
})

test('flatten leaves a flat array alone and returns a new array', () => {
  const input = [1, 2, 3]
  const out = mod.flatten(input)
  expect(out).toEqual([1, 2, 3])
  expect(out === input).toBe(false)
  expect(mod.flatten([])).toEqual([])
})

test('flatten respects depth', () => {
  const input = [1, [2, [3, [4]]]]
  expect(mod.flatten(input, 1)).toEqual([1, 2, [3, [4]]])
  expect(mod.flatten(input, 2)).toEqual([1, 2, 3, [4]])
  expect(mod.flatten(input, 0)).toEqual([1, [2, [3, [4]]]])
})

test('flatten does not mutate its input', () => {
  const inner = [2, [3]]
  const input = [1, inner]
  mod.flatten(input)
  expect(input).toEqual([1, [2, [3]]])
  expect(input[1] === inner).toBe(true)
})

test('flatten keeps non-array values as they are', () => {
  const obj = { a: [1] }
  expect(mod.flatten(['a', [null, [undefined, obj]]])).toEqual(['a', null, undefined, obj])
})

test('flattenObject builds dot-separated keys', () => {
  expect(mod.flattenObject({ a: 1, b: { c: 2, d: { e: 3 } } })).toEqual({ a: 1, 'b.c': 2, 'b.d.e': 3 })
})

test('flattenObject returns a flat object unchanged but new', () => {
  const input = { x: 1, y: 'two' }
  const out = mod.flattenObject(input)
  expect(out).toEqual({ x: 1, y: 'two' })
  expect(out === input).toBe(false)
})

test('flattenObject treats arrays and null as values', () => {
  const list = [1, { z: 2 }]
  const out = mod.flattenObject({ a: { list, nothing: null }, b: 0 })
  expect(Object.keys(out).sort()).toEqual(['a.list', 'a.nothing', 'b'])
  expect(out['a.list'] === list).toBe(true)
  expect(out['a.nothing']).toBeNull()
  expect(out.b).toBe(0)
})

test('flattenObject does not mutate its input', () => {
  const input = { a: { b: 1 } }
  mod.flattenObject(input)
  expect(input).toEqual({ a: { b: 1 } })
})
=== solution ===
export function flatten(array, depth = Infinity) {
  const out = []
  for (const item of array) {
    if (Array.isArray(item) && depth > 0) out.push(...flatten(item, depth - 1))
    else out.push(item)
  }
  return out
}

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

export function flattenObject(object, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(object)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (isPlainObject(value)) flattenObject(value, path, out)
    else out[path] = value
  }
  return out
}
=== notes ===
**Both follow the same recursion shape**: loop over the children; if a child is a container, recurse into it; otherwise record it.

**`flatten`**

- `Array.isArray(item)` is the test. `typeof` cannot tell arrays from objects.
- `depth - 1` on the way down, stop unpacking at 0. `Infinity - 1` is still `Infinity`, which is why it works as the default.
- The `reduce` one-liner interviewers like: `arr.reduce((acc, x) => acc.concat(Array.isArray(x) ? flatten(x) : x), [])`.
- Follow-up: "do it without recursion" — use a stack: pop an item, push its children back if it is an array, otherwise prepend it to the result.

**`flattenObject`**

- The guard is `value !== null && typeof value === 'object' && !Array.isArray(value)` — the same null check as deep clone.
- The path travels down as an argument; one result object is shared by every level.
- Follow-up: "also index into arrays" (`'a.list.0'`) — drop the `Array.isArray` exclusion. Reverse follow-up: `unflatten`, which splits each key on `.` and builds nested objects.
