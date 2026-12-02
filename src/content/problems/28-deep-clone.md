id: deep-clone
track: js
title: JS: deep clone
difficulty: Medium
time: 15
tags: recursion, objects, WeakMap
=== description ===
Export `deepClone(value)`. It returns a copy that shares **nothing** with the original: changing any nested part of the copy must not change the original.

Do not use `structuredClone` or `JSON.parse(JSON.stringify(...))`.

**Requirements, in the order you should build them**

1. Primitives (`number`, `string`, `boolean`, `null`, `undefined`) are returned as they are.
2. Arrays and plain objects are copied recursively.
3. `Date` objects become a new `Date` with the same time.
4. `Map` and `Set` become a new `Map` / `Set` with cloned contents.
5. **Circular references** do not cause infinite recursion, and the copy has the same shape: if `a.self === a`, then `copy.self === copy`.

```js
const original = { user: { tags: ['a'] } }
const copy = deepClone(original)
copy.user.tags.push('b')
original.user.tags   // still ['a']
```

No preview — run the tests.
=== starter ===
export function deepClone(value) {
  // TODO
}
=== tests ===
test('does not use structuredClone or JSON', () => {
  expect(source).not.toMatch(/structuredClone|JSON\s*\./)
})

test('returns primitives as they are', () => {
  expect(mod.deepClone(5)).toBe(5)
  expect(mod.deepClone('hi')).toBe('hi')
  expect(mod.deepClone(true)).toBe(true)
  expect(mod.deepClone(null)).toBeNull()
  expect(mod.deepClone(undefined)).toBeUndefined()
})

test('copies a nested object', () => {
  const original = { a: 1, b: { c: { d: 2 } } }
  const copy = mod.deepClone(original)
  expect(copy).toEqual(original)
  expect(copy === original).toBe(false)
  expect(copy.b === original.b).toBe(false)
  expect(copy.b.c === original.b.c).toBe(false)
})

test('changing the copy does not change the original', () => {
  const original = { user: { tags: ['a'] }, list: [{ n: 1 }] }
  const copy = mod.deepClone(original)
  copy.user.tags.push('b')
  copy.list[0].n = 99
  expect(original.user.tags).toEqual(['a'])
  expect(original.list[0].n).toBe(1)
})

test('arrays stay arrays', () => {
  const copy = mod.deepClone([1, [2, 3], { x: [4] }])
  expect(Array.isArray(copy)).toBe(true)
  expect(Array.isArray(copy[1])).toBe(true)
  expect(Array.isArray(copy[2].x)).toBe(true)
  expect(copy).toEqual([1, [2, 3], { x: [4] }])
})

test('keeps undefined values and functions', () => {
  const f = () => 1
  const copy = mod.deepClone({ missing: undefined, f })
  expect('missing' in copy).toBe(true)
  expect(copy.f === f).toBe(true)
})

test('clones a Date', () => {
  const original = { when: new Date(2024, 0, 15) }
  const copy = mod.deepClone(original)
  expect(copy.when instanceof Date).toBe(true)
  expect(copy.when === original.when).toBe(false)
  expect(copy.when.getTime()).toBe(original.when.getTime())
})

test('clones a Map and its values', () => {
  const inner = { n: 1 }
  const original = new Map([['k', inner]])
  const copy = mod.deepClone(original)
  expect(copy instanceof Map).toBe(true)
  expect(copy === original).toBe(false)
  expect(copy.get('k')).toEqual({ n: 1 })
  expect(copy.get('k') === inner).toBe(false)
})

test('clones a Set and its values', () => {
  const inner = { n: 1 }
  const original = new Set([1, inner])
  const copy = mod.deepClone(original)
  expect(copy instanceof Set).toBe(true)
  expect(copy.size).toBe(2)
  expect(copy.has(1)).toBe(true)
  expect(copy.has(inner)).toBe(false)
})

test('handles a circular reference', () => {
  const original = { name: 'loop', child: { n: 1 } }
  original.self = original
  original.child.parent = original
  const copy = mod.deepClone(original)
  expect(copy === original).toBe(false)
  expect(copy.self === copy).toBe(true)
  expect(copy.child.parent === copy).toBe(true)
  expect(copy.name).toBe('loop')
})

test('an object referenced twice is cloned once', () => {
  const shared = { n: 1 }
  const copy = mod.deepClone({ a: shared, b: shared })
  expect(copy.a === shared).toBe(false)
  expect(copy.a === copy.b).toBe(true)
})
=== solution ===
export function deepClone(value, seen = new WeakMap()) {
  // 1. primitives and functions
  if (value === null || typeof value !== 'object') return value

  // 5. already cloned (circular or shared reference)
  if (seen.has(value)) return seen.get(value)

  // 3. Date
  if (value instanceof Date) return new Date(value.getTime())

  // 4. Map and Set
  if (value instanceof Map) {
    const copy = new Map()
    seen.set(value, copy)
    for (const [k, v] of value) copy.set(deepClone(k, seen), deepClone(v, seen))
    return copy
  }
  if (value instanceof Set) {
    const copy = new Set()
    seen.set(value, copy)
    for (const v of value) copy.add(deepClone(v, seen))
    return copy
  }

  // 2. arrays and plain objects
  const copy = Array.isArray(value) ? [] : {}
  seen.set(value, copy) // register BEFORE recursing, or a cycle never terminates
  for (const key of Object.keys(value)) {
    copy[key] = deepClone(value[key], seen)
  }
  return copy
}
=== notes ===
**Build it in layers and say so.** Start with the six-line version — primitives, arrays, objects — get it passing, then add `Date`, `Map`/`Set`, then cycles. An interviewer wants to see the first version quickly and the rest as follow-ups.

```js
function deepClone(value) {
  if (value === null || typeof value !== 'object') return value
  const copy = Array.isArray(value) ? [] : {}
  for (const key of Object.keys(value)) copy[key] = deepClone(value[key])
  return copy
}
```

**The three details that matter**

- `value === null ||` comes first, because `typeof null === 'object'`.
- For cycles: a `WeakMap` from original to copy, and the copy is registered **before** recursing into its children. Registering after is the classic infinite loop.
- `WeakMap` rather than `Map`, so the bookkeeping does not keep the originals alive.

**"Why not `JSON.parse(JSON.stringify(x))`?"** It drops `undefined` and functions, turns `Date` into a string, `Map`/`Set` into `{}`, `NaN` into `null`, and throws on cycles.

**"Why not `structuredClone`?"** In real code, do use it. It handles all of the above except functions (it throws on them) and it loses class prototypes.

**Spread is shallow**: `{ ...obj }` copies one level, which is exactly why React state updates spread every level along the path being changed.
