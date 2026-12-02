id: call-apply-bind
track: js
title: JS: implement call, apply and bind
difficulty: Medium
time: 12
tags: this, closures
=== description ===
"Polyfill `Function.prototype.bind`" tests whether you understand how `this` is decided. Write the three as standalone functions, **without using the built-in `.call`, `.apply` or `.bind`**.

Export:

- `myCall(fn, thisArg, ...args)` — call `fn` with `this` set to `thisArg` and the given arguments; return its result.
- `myApply(fn, thisArg, argsArray)` — the same, with the arguments in an array (which may be omitted).
- `myBind(fn, thisArg, ...presetArgs)` — return a **new function** that calls `fn` with `this` fixed to `thisArg`, the preset arguments first, then whatever the new function is called with.

```js
function greet(greeting, mark) { return `${greeting}, ${this.name}${mark}` }
const mia = { name: 'Mia' }

myCall(greet, mia, 'Hi', '!')        // 'Hi, Mia!'
myApply(greet, mia, ['Hi', '!'])     // 'Hi, Mia!'
myBind(greet, mia, 'Hi')('?')        // 'Hi, Mia?'
```

Hint: the only other way to set `this` is to call the function **as a method** of the object. Do not leave anything behind on the object afterwards.

No preview — run the tests.
=== starter ===
export function myCall(fn, thisArg, ...args) {
  // TODO
}

export function myApply(fn, thisArg, argsArray) {
  // TODO
}

export function myBind(fn, thisArg, ...presetArgs) {
  // TODO
}
=== tests ===
function greet(greeting, mark) {
  return `${greeting}, ${this.name}${mark ?? ''}`
}
function whoAmI() {
  return this
}

test('does not use the built-in call, apply or bind', () => {
  expect(source).not.toMatch(/\.(call|apply|bind)\s*\(/)
})

test('myCall sets this and passes arguments', () => {
  const mia = { name: 'Mia' }
  expect(mod.myCall(greet, mia, 'Hi', '!')).toBe('Hi, Mia!')
  expect(mod.myCall(whoAmI, mia) === mia).toBe(true)
})

test('myCall leaves no extra property on the object', () => {
  const mia = { name: 'Mia' }
  mod.myCall(greet, mia, 'Hi')
  expect(Object.keys(mia)).toEqual(['name'])
  expect(Object.getOwnPropertySymbols(mia)).toHaveLength(0)
})

test('myCall cleans up even when fn throws', () => {
  const obj = { name: 'x' }
  expect(() =>
    mod.myCall(
      function () {
        throw new Error('boom')
      },
      obj,
    ),
  ).toThrow()
  expect(Object.keys(obj)).toEqual(['name'])
  expect(Object.getOwnPropertySymbols(obj)).toHaveLength(0)
})

test('myApply takes the arguments as an array', () => {
  const al = { name: 'Al' }
  expect(mod.myApply(greet, al, ['Hey', '?'])).toBe('Hey, Al?')
  expect(mod.myApply(greet, al)).toBe('undefined, Al')
  expect(mod.myApply(Math.max, null, [1, 5, 3])).toBe(5)
})

test('myBind returns a function with this fixed', () => {
  const zoe = { name: 'Zoe' }
  const bound = mod.myBind(greet, zoe)
  expect(typeof bound).toBe('function')
  expect(bound('Yo', '.')).toBe('Yo, Zoe.')
})

test('myBind keeps this even when called as a method of another object', () => {
  const zoe = { name: 'Zoe' }
  const other = { name: 'Other', hi: mod.myBind(greet, zoe, 'Hi') }
  expect(other.hi('!')).toBe('Hi, Zoe!')
})

test('myBind puts preset arguments first', () => {
  const add = (a, b, c) => [a, b, c].join(',')
  expect(mod.myBind(add, null, 1)(2, 3)).toBe('1,2,3')
  expect(mod.myBind(add, null, 1, 2)(3)).toBe('1,2,3')
})

test('a bound function can be called many times', () => {
  const counter = { n: 0 }
  const inc = mod.myBind(function (by) {
    this.n += by
    return this.n
  }, counter)
  inc(1)
  inc(2)
  expect(counter.n).toBe(3)
})
=== solution ===
export function myCall(fn, thisArg, ...args) {
  // Calling fn as a method of an object is what sets `this`.
  const target = thisArg == null ? globalThis : Object(thisArg)
  const key = Symbol('fn') // a symbol cannot clash with an existing property
  target[key] = fn
  try {
    return target[key](...args)
  } finally {
    delete target[key]
  }
}

export function myApply(fn, thisArg, argsArray = []) {
  return myCall(fn, thisArg, ...argsArray)
}

export function myBind(fn, thisArg, ...presetArgs) {
  return function (...laterArgs) {
    return myCall(fn, thisArg, ...presetArgs, ...laterArgs)
  }
}
=== notes ===
**The idea**

`this` is whatever is left of the dot at the call. So to force `this`, temporarily make the function a property of the object and call it as `obj.fn()`.

- A `Symbol` key cannot collide with a real property.
- `try / finally` removes the temporary property even when `fn` throws.
- `Object(thisArg)` wraps primitives (`myCall(fn, 5)`); `null` and `undefined` fall back to the global object, which is what non-strict functions get.

**`bind` is `call` plus a closure**: remember `fn`, `thisArg` and the preset arguments; return a function that combines them with the later arguments.

**In a real interview** you will be asked for `Function.prototype.myBind`. Same code, with `fn` replaced by `this`:

```js
Function.prototype.myBind = function (thisArg, ...preset) {
  const fn = this
  return function (...later) {
    return fn.apply(thisArg, [...preset, ...later])
  }
}
```

Most interviewers allow `apply` inside a `bind` polyfill. Ask.

**Follow-ups**: a bound function ignores later attempts to re-bind; arrow functions ignore `call`/`apply`/`bind` for `this` entirely; the real `bind` also supports `new boundFn()`.
