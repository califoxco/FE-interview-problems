id: curry
track: js
title: JS: write curry
difficulty: Medium
time: 12
tags: closures, recursion, fn.length
=== description ===
Export two functions.

**`curry(fn)`** returns a curried version of `fn`. It keeps collecting arguments, across any number of calls, until it has as many as `fn` declares (`fn.length`), then calls `fn`.

```js
const add = curry((a, b, c) => a + b + c)
add(1)(2)(3)   // 6
add(1, 2)(3)   // 6
add(1)(2, 3)   // 6
add(1, 2, 3)   // 6
```

A partially applied function must be **reusable**: `const add1 = add(1)` can be called many times, and the calls do not affect each other.

**`sum`** is the "infinite currying" variant: it accepts one number per call and returns the total when called with **no arguments**.

```js
sum(1)(2)(3)()   // 6
sum(5)()         // 5
```

No preview — run the tests.
=== starter ===
export function curry(fn) {
  // TODO
}

export function sum(n) {
  // TODO
}
=== tests ===
const add3 = (a, b, c) => a + b + c

test('one argument at a time', () => {
  expect(mod.curry(add3)(1)(2)(3)).toBe(6)
})

test('all arguments at once', () => {
  expect(mod.curry(add3)(1, 2, 3)).toBe(6)
})

test('any grouping of arguments', () => {
  const add = mod.curry(add3)
  expect(add(1, 2)(3)).toBe(6)
  expect(add(1)(2, 3)).toBe(6)
})

test('returns a function until it has enough arguments', () => {
  const add = mod.curry(add3)
  expect(typeof add(1)).toBe('function')
  expect(typeof add(1)(2)).toBe('function')
  expect(typeof add(1, 2)).toBe('function')
})

test('partial applications are reusable and independent', () => {
  const add = mod.curry(add3)
  const add1 = add(1)
  expect(add1(2)(3)).toBe(6)
  expect(add1(10)(10)).toBe(21)
  const add1and2 = add1(2)
  expect(add1and2(3)).toBe(6)
  expect(add1and2(4)).toBe(7)
})

test('works for other arities', () => {
  expect(mod.curry((a) => a * 2)(4)).toBe(8)
  expect(mod.curry((a, b) => `${a}${b}`)('x')('y')).toBe('xy')
})

test('sum adds until called with no arguments', () => {
  expect(mod.sum(1)(2)(3)()).toBe(6)
  expect(mod.sum(5)()).toBe(5)
  expect(mod.sum(1)(1)(1)(1)(1)()).toBe(5)
})

test('sum chains are independent', () => {
  const from10 = mod.sum(10)
  expect(from10(1)()).toBe(11)
  expect(from10(5)()).toBe(15)
})
=== solution ===
export function curry(fn) {
  return function curried(...args) {
    if (args.length >= fn.length) return fn(...args)
    return (...more) => curried(...args, ...more)
  }
}

export function sum(n) {
  return (next) => (next === undefined ? n : sum(n + next))
}
=== notes ===
**How `curry` works**

- `fn.length` is the number of parameters the function declares. That is the target.
- `curried` either has enough arguments and calls `fn`, or returns a function that waits for more and calls `curried` again with **everything so far**.
- Nothing is stored in a shared variable. Each partial application holds its own `args` in its own closure, which is why `add1` can be reused. A version that pushes into one shared array fails that test — the most common mistake.

**Limits worth mentioning**: `fn.length` ignores rest parameters and parameters with default values, so `curry((...xs) => ...)` has a target of 0 and runs immediately.

**`sum`** has no arity to count, so it needs a different stop signal: the empty call. Each call returns a new function that closes over the running total.

**Curry vs partial application**: `fn.bind(null, 1)` fixes some arguments once. Currying turns the function into a chain where every step can fix more.
