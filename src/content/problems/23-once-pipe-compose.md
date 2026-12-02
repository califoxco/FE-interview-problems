id: once-pipe-compose
track: js
title: JS: once, pipe and compose
difficulty: Easy
time: 10
tags: closures, higher-order functions, reduce
=== description ===
Three small higher-order functions. Each is a two-minute warm-up question on its own.

Export:

- `once(fn)` — returns a function that runs `fn` only on its **first** call. Every later call returns the first result without running `fn` again.
- `pipe(...fns)` — returns a function that passes its input through the functions **left to right**. `pipe(f, g, h)(x)` is `h(g(f(x)))`. The first function receives **all** the arguments; the others receive the previous result. `pipe()` with no functions returns its first argument unchanged.
- `compose(...fns)` — the same, **right to left**. `compose(f, g, h)(x)` is `f(g(h(x)))`.

```js
const slug = pipe(
  (s) => s.trim(),
  (s) => s.toLowerCase(),
  (s) => s.replaceAll(' ', '-'),
)
slug('  Hello World ')   // 'hello-world'
```

No preview — run the tests.
=== starter ===
export function once(fn) {
  // TODO
}

export function pipe(...fns) {
  // TODO
}

export function compose(...fns) {
  // TODO
}
=== tests ===
const inc = (n) => n + 1
const double = (n) => n * 2
const square = (n) => n * n

test('once runs fn a single time', () => {
  const spy = fn(() => 'done')
  const init = mod.once(spy)
  init()
  init()
  init()
  expect(spy).toHaveBeenCalledTimes(1)
})

test('once returns the first result every time', () => {
  let n = 0
  const next = mod.once(() => ++n)
  expect(next()).toBe(1)
  expect(next()).toBe(1)
  expect(n).toBe(1)
})

test('once passes arguments through on the first call', () => {
  const add = mod.once((a, b) => a + b)
  expect(add(2, 3)).toBe(5)
  expect(add(10, 10)).toBe(5)
})

test('pipe applies functions left to right', () => {
  expect(mod.pipe(inc, double)(3)).toBe(8)
  expect(mod.pipe(double, inc)(3)).toBe(7)
  expect(mod.pipe(inc, double, square)(1)).toBe(16)
})

test('pipe gives all arguments to the first function', () => {
  const add = (a, b) => a + b
  expect(mod.pipe(add, double)(2, 3)).toBe(10)
})

test('pipe with no functions returns the input', () => {
  expect(mod.pipe()(42)).toBe(42)
})

test('compose applies functions right to left', () => {
  expect(mod.compose(inc, double)(3)).toBe(7)
  expect(mod.compose(double, inc)(3)).toBe(8)
  expect(mod.compose(square, double, inc)(1)).toBe(16)
})

test('compose with no functions returns the input', () => {
  expect(mod.compose()('x')).toBe('x')
})
=== solution ===
export function once(fn) {
  let called = false
  let result

  return function (...args) {
    if (!called) {
      called = true
      result = fn.apply(this, args)
    }
    return result
  }
}

export function pipe(...fns) {
  return function (...args) {
    if (fns.length === 0) return args[0]
    const [first, ...rest] = fns
    return rest.reduce((value, f) => f(value), first(...args))
  }
}

export function compose(...fns) {
  return pipe(...fns.toReversed())
}
=== notes ===
**`once`**: two variables in the closure — a flag and the stored result. Do not use `result === undefined` as the flag: a function that returns `undefined` would run again.

**`pipe`** is `reduce` where the accumulator is the value flowing through and each item is the next function to apply. The short version, when every function takes one argument:

```js
const pipe = (...fns) => (x) => fns.reduce((value, f) => f(value), x)
const compose = (...fns) => (x) => fns.reduceRight((value, f) => f(value), x)
```

**Which direction is which?** `compose` matches how you would nest the calls by hand: `f(g(h(x)))`. `pipe` matches reading order. Redux's `compose` and middleware chains are the usual real-world examples.

`toReversed()` returns a copy; `reverse()` would mutate the caller's array.
