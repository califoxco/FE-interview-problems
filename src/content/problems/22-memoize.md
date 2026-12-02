id: memoize
track: js
title: JS: write memoize
difficulty: Easy
time: 8
tags: closures, Map, caching
=== description ===
Export `memoize(fn, resolver)`. It returns a function that caches results: calling it twice with the same arguments runs `fn` only once.

**Requirements**

- The cache key is built from **all** arguments. By default use `JSON.stringify(args)`.
- If a `resolver` function is given, the key is `resolver(...args)` instead.
- A cached result of `undefined` (or any falsy value) still counts as cached — `fn` must not run again.
- Each memoized function has its own cache.

```js
const slowSquare = (n) => { /* expensive */ return n * n }
const square = memoize(slowSquare)
square(4)   // computes
square(4)   // cached
```

No preview — run the tests.
=== starter ===
export function memoize(fn, resolver) {
  // TODO
}
=== tests ===
test('returns the same result as the original function', () => {
  const add = mod.memoize((a, b) => a + b)
  expect(add(2, 3)).toBe(5)
  expect(add(2, 3)).toBe(5)
})

test('runs fn once for repeated arguments', () => {
  const spy = fn((n) => n * 2)
  const double = mod.memoize(spy)
  double(4)
  double(4)
  double(4)
  expect(spy).toHaveBeenCalledTimes(1)
})

test('different arguments are cached separately', () => {
  const spy = fn((n) => n * 2)
  const double = mod.memoize(spy)
  expect(double(1)).toBe(2)
  expect(double(2)).toBe(4)
  expect(double(1)).toBe(2)
  expect(spy).toHaveBeenCalledTimes(2)
})

test('all arguments are part of the key', () => {
  const spy = fn((a, b) => `${a}-${b}`)
  const join = mod.memoize(spy)
  expect(join(1, 2)).toBe('1-2')
  expect(join(1, 3)).toBe('1-3')
  expect(join(12)).toBe('12-undefined')
  expect(spy).toHaveBeenCalledTimes(3)
})

test('falsy results are cached too', () => {
  const spy = fn(() => undefined)
  const m = mod.memoize(spy)
  m('x')
  m('x')
  expect(spy).toHaveBeenCalledTimes(1)
  const zero = fn(() => 0)
  const z = mod.memoize(zero)
  z()
  z()
  expect(zero).toHaveBeenCalledTimes(1)
})

test('uses the resolver for the key when given', () => {
  const spy = fn((user) => user.name.toUpperCase())
  const upper = mod.memoize(spy, (user) => user.id)
  expect(upper({ id: 1, name: 'mia' })).toBe('MIA')
  expect(upper({ id: 1, name: 'changed' })).toBe('MIA')
  expect(upper({ id: 2, name: 'al' })).toBe('AL')
  expect(spy).toHaveBeenCalledTimes(2)
})

test('each memoized function has its own cache', () => {
  const spy = fn((n) => n)
  const a = mod.memoize(spy)
  const b = mod.memoize(spy)
  a(1)
  b(1)
  expect(spy).toHaveBeenCalledTimes(2)
})
=== solution ===
export function memoize(fn, resolver) {
  const cache = new Map()

  return function memoized(...args) {
    const key = resolver ? resolver(...args) : JSON.stringify(args)
    if (cache.has(key)) return cache.get(key)
    const result = fn(...args)
    cache.set(key, result)
    return result
  }
}
=== notes ===
**The one bug everyone writes**

```js
if (cache[key]) return cache[key]   // wrong: recomputes when the result is 0, '', false, null or undefined
```

Check for *presence* (`cache.has(key)`), not for a truthy value.

**Talking points**

- `JSON.stringify(args)` is a cheap default key. It fails for functions, `undefined` inside objects, circular structures, and objects whose key order differs. That is why real libraries accept a resolver, or key by reference with nested `Map` / `WeakMap`.
- The cache grows without limit. Follow-up: "bound it" — that is the [LRU cache](#/practice/lru-cache) problem.
- Only memoize **pure** functions. A function that reads the clock or the network returns stale answers.
- This is not what `useMemo` does: `useMemo` keeps only the **latest** result for one component instance, compared by dependency identity.
