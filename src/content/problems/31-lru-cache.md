id: lru-cache
track: js
title: JS: LRU cache
difficulty: Medium
time: 15
tags: classes, Map, data structures
=== description ===
Export a class `LRUCache`. It holds at most `capacity` entries; when a new entry would exceed that, it evicts the **least recently used** one.

**API**

- `new LRUCache(capacity)`
- `get(key)` — returns the value, or `undefined` if the key is not present. A successful `get` counts as a use.
- `set(key, value)` — adds or updates an entry. Both count as a use. If adding makes the cache larger than `capacity`, evict the least recently used entry.
- `has(key)` — `true` / `false`. Does **not** count as a use.
- `size` — the current number of entries (a property or a getter).

```js
const cache = new LRUCache(2)
cache.set('a', 1)
cache.set('b', 2)
cache.get('a')       // 1 — 'a' is now the most recently used
cache.set('c', 3)    // evicts 'b'
cache.has('b')       // false
```

`get` and `set` should both be O(1). Hint: a `Map` remembers the order in which keys were inserted.

No preview — run the tests.
=== starter ===
export class LRUCache {
  constructor(capacity) {
    // TODO
  }

  get(key) {
    // TODO
  }

  set(key, value) {
    // TODO
  }

  has(key) {
    // TODO
  }
}
=== tests ===
test('stores and returns values', () => {
  const cache = new mod.LRUCache(2)
  cache.set('a', 1)
  cache.set('b', 2)
  expect(cache.get('a')).toBe(1)
  expect(cache.get('b')).toBe(2)
  expect(cache.size).toBe(2)
})

test('get returns undefined for a missing key', () => {
  const cache = new mod.LRUCache(2)
  expect(cache.get('nope')).toBeUndefined()
  expect(cache.has('nope')).toBe(false)
  expect(cache.size).toBe(0)
})

test('evicts the oldest entry when over capacity', () => {
  const cache = new mod.LRUCache(2)
  cache.set('a', 1)
  cache.set('b', 2)
  cache.set('c', 3)
  expect(cache.has('a')).toBe(false)
  expect(cache.get('b')).toBe(2)
  expect(cache.get('c')).toBe(3)
  expect(cache.size).toBe(2)
})

test('get makes an entry the most recently used', () => {
  const cache = new mod.LRUCache(2)
  cache.set('a', 1)
  cache.set('b', 2)
  cache.get('a')
  cache.set('c', 3)
  expect(cache.has('a')).toBe(true)
  expect(cache.has('b')).toBe(false)
  expect(cache.has('c')).toBe(true)
})

test('updating a key changes its value and makes it most recently used', () => {
  const cache = new mod.LRUCache(2)
  cache.set('a', 1)
  cache.set('b', 2)
  cache.set('a', 10)
  expect(cache.size).toBe(2)
  cache.set('c', 3)
  expect(cache.get('a')).toBe(10)
  expect(cache.has('b')).toBe(false)
})

test('has does not count as a use', () => {
  const cache = new mod.LRUCache(2)
  cache.set('a', 1)
  cache.set('b', 2)
  cache.has('a')
  cache.set('c', 3)
  expect(cache.has('a')).toBe(false)
})

test('falsy values are stored and found', () => {
  const cache = new mod.LRUCache(2)
  cache.set('zero', 0)
  cache.set('empty', '')
  cache.get('zero') // must count as a use even though the value is falsy
  cache.set('x', 1)
  expect(cache.has('zero')).toBe(true)
  expect(cache.get('zero')).toBe(0)
  expect(cache.has('empty')).toBe(false)
})

test('works with capacity 1', () => {
  const cache = new mod.LRUCache(1)
  cache.set('a', 1)
  cache.set('b', 2)
  expect(cache.has('a')).toBe(false)
  expect(cache.get('b')).toBe(2)
  expect(cache.size).toBe(1)
})

test('a longer sequence', () => {
  const cache = new mod.LRUCache(3)
  cache.set(1, 'one')
  cache.set(2, 'two')
  cache.set(3, 'three')
  cache.get(1)
  cache.get(2)
  cache.set(4, 'four') // evicts 3
  cache.get(1)
  cache.set(5, 'five') // evicts 2
  expect([1, 2, 3, 4, 5].filter((k) => cache.has(k))).toEqual([1, 4, 5])
})
=== solution ===
export class LRUCache {
  constructor(capacity) {
    this.capacity = capacity
    this.map = new Map() // insertion order = oldest first
  }

  get size() {
    return this.map.size
  }

  has(key) {
    return this.map.has(key)
  }

  get(key) {
    if (!this.map.has(key)) return undefined
    const value = this.map.get(key)
    // Re-insert to move it to the end (most recently used).
    this.map.delete(key)
    this.map.set(key, value)
    return value
  }

  set(key, value) {
    this.map.delete(key) // so an update also moves to the end
    this.map.set(key, value)
    if (this.map.size > this.capacity) {
      const oldest = this.map.keys().next().value
      this.map.delete(oldest)
    }
  }
}
=== notes ===
**The JavaScript shortcut**

A `Map` iterates in insertion order, and delete + set moves a key to the end. So:

- "use" a key = delete it and set it again
- least recently used = the **first** key: `map.keys().next().value`

Both are O(1).

**Easy mistakes**

- `if (!value) return undefined` in `get` — breaks for stored `0`, `''`, `false`. Test presence with `map.has`.
- Updating an existing key with a plain `map.set`: the value changes but the key keeps its old position, so it gets evicted too early.
- Forgetting that `get` reorders.

**The follow-up you should expect**: "now do it without relying on Map's ordering." The classic answer is a hash map plus a **doubly linked list**: the map gives O(1) lookup of a node, the list gives O(1) move-to-front and remove-from-back. Know how to describe it; you are rarely asked to type the whole thing.

**Where it shows up**: bounding a `memoize` cache, an in-memory cache of API responses, image caches.
