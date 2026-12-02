id: js-utilities
title: JavaScript from scratch: timers, closures, promises
minutes: 20
=== body ===
## Why this lesson exists

"Implement `debounce`." "Write `Promise.all`." "Polyfill `bind`." These are asked in front-end interviews as often as React questions, usually with **no documentation allowed**. Nothing here is hard; all of it must come out of your fingers without looking anything up. Read this once, then do the JavaScript problems in order.

## The four timer functions — memorise the signatures

```js
const id = setTimeout(callback, delayMs, ...argsForCallback)   // run once, later
clearTimeout(id)                                               // cancel it

const id2 = setInterval(callback, everyMs)                     // run repeatedly
clearInterval(id2)                                             // stop it
```

- `setTimeout` **returns an id** (a number in browsers). That id is the only handle you have for cancelling.
- `clearTimeout(undefined)` and clearing an id that already fired are both harmless. So you never need an `if (timer)` check before clearing.
- The delay is a **minimum**, not a guarantee. `setTimeout(fn, 0)` means "after the current code and all pending promise callbacks".
- The callback runs later, on an empty call stack. A `try/catch` around `setTimeout(...)` does not catch errors thrown inside the callback.
- `Date.now()` gives the current time in milliseconds. `performance.now()` is the same idea with higher precision.

## The event loop in four lines

1. Run all **synchronous** code to the end.
2. Run **every microtask**: promise `.then` / `.catch` / `.finally` callbacks, the code after an `await`, `queueMicrotask`. Microtasks queued by microtasks run in the same pass.
3. Run **one macrotask**: a `setTimeout` / `setInterval` callback, a DOM event, a message.
4. Go to 2.

```js
console.log('1')
setTimeout(() => console.log('2'), 0)
Promise.resolve().then(() => console.log('3')).then(() => console.log('4'))
;(async () => {
  console.log('5')
  await null
  console.log('6')
})()
console.log('7')
// 1 5 7 3 6 4 2
```

Read it like this: `1`, `5` and `7` are synchronous (an async function runs synchronously **up to its first `await`**). Then microtasks in the order they were queued: `3`, then `6`; `4` was queued when `3` ran, so it comes after `6`. The timeout is last.

## The wrapper template

Almost every "implement X" utility is **a function that takes a function and returns a new function, with some private state in between**. Type this skeleton until it is automatic:

```js
function wrap(fn) {
  let state                       // private, shared by every call of the wrapper
  return function (...args) {     // a normal function, so `this` is the caller's
    // decide whether / when to call fn, using state
    return fn.apply(this, args)
  }
}
```

| Utility | The private state | The decision |
| --- | --- | --- |
| `debounce` | a timer id | clear the old timer, start a new one |
| `throttle` | "am I waiting?" and the latest args | run now if not waiting; otherwise remember the args |
| `once` | "have I run?" and the result | run the first time, return the stored result after |
| `memoize` | a `Map` from arguments to results | return the cached result or compute and store it |
| `curry` | the arguments collected so far | call `fn` when there are enough, otherwise return a collector |

```js
function debounce(fn, ms) {
  let timer
  return function (...args) {
    clearTimeout(timer)
    timer = setTimeout(() => fn.apply(this, args), ms)
  }
}
```

**Debounce vs throttle.** Debounce waits for a *pause* and runs once at the end (search box, autosave, window resize finished). Throttle runs *at most once per interval* while activity continues (scroll position, drag, mouse move). Interviewers ask this as the follow-up every time.

## `this` in one table

| How the function is called | What `this` is |
| --- | --- |
| `obj.method()` | `obj` — whatever is left of the dot **at the call** |
| `fn()` (plain call) | `undefined` in strict mode and modules, the global object otherwise |
| `fn.call(x, a, b)` / `fn.apply(x, [a, b])` | `x` |
| `const g = fn.bind(x)` then `g()` | `x`, permanently |
| `new Fn()` | the new object |
| arrow function | no `this` of its own — it uses the one from where it was **written** |

Two consequences you will be asked about:

```js
const user = { name: 'Mia', hi() { return this.name } }
const hi = user.hi
hi()                         // TypeError or undefined: nothing left of the dot
setTimeout(user.hi, 0)       // same problem: the method was passed as a plain function
setTimeout(() => user.hi(), 0)   // fine
```

`call` takes arguments **c**omma-separated, `apply` takes an **a**rray.

## Promises from scratch

```js
const p = new Promise((resolve, reject) => {
  // start the work; call resolve(value) or reject(error) exactly once
})
```

- A promise settles **once**. Later calls to `resolve` or `reject` are ignored. This is why `Promise.race` can simply attach `resolve` and `reject` to every input.
- `p.then(onOk, onFail)` returns a **new** promise. Returning a value from `onOk` resolves it; throwing rejects it.
- `Promise.resolve(x)` turns a plain value into a promise and leaves a promise alone. Use it when inputs may be either.
- `await p` is `.then` with nicer syntax; a rejected promise becomes a `throw`, so use `try/catch`.

The three you write most often:

```js
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function promiseAll(items) {
  return new Promise((resolve, reject) => {
    const results = []
    let done = 0
    if (items.length === 0) resolve(results)
    items.forEach((item, i) => {
      Promise.resolve(item).then((value) => {
        results[i] = value                 // by index, not push: order must match the input
        if (++done === items.length) resolve(results)
      }, reject)
    })
  })
}
```

| Combinator | Resolves when | Rejects when |
| --- | --- | --- |
| `Promise.all` | all fulfilled → array of values | **any** rejects (fail fast) |
| `Promise.allSettled` | all settled → `{ status, value }` / `{ status, reason }` | never |
| `Promise.race` | the first one **settles** (either way) | the first one settles with a rejection |
| `Promise.any` | the first one **fulfils** | all reject |

The two mistakes that fail `Promise.all` questions: using `push` (results come out in completion order), and forgetting the empty array (the promise never settles).

## Copies and equality

- `===` compares objects **by reference**. Two different `{}` are never equal.
- Spread and `Object.assign` copy **one level**. Nested objects are shared.
- `typeof null === 'object'`. Every deep-clone or deep-equal answer needs a `value === null` check before treating something as an object.
- `Array.isArray(x)` tells arrays from objects; `typeof []` is `'object'`.
- `NaN !== NaN`. `Object.is(NaN, NaN)` is `true`.
- Recursion shape for both problems: handle primitives, then special objects (`Date`, `Map`, `Set`), then arrays, then plain objects key by key.

## Practise in this order

Start with the three that come up most: [throttle](#/practice/throttle), [Promise.all](#/practice/promise-all), [memoize](#/practice/memoize). Then [curry](#/practice/curry), [deep clone](#/practice/deep-clone), [event emitter](#/practice/event-emitter). The rest of the JavaScript track is on the [problems page](#/practice). Redo [debounce](#/practice/debounce) from an empty editor first — it should now take two minutes.
=== quiz ===
### Q: What does this log?

```js
console.log('a')
setTimeout(() => console.log('b'), 0)
Promise.resolve().then(() => console.log('c'))
queueMicrotask(() => console.log('d'))
console.log('e')
```
- [ ] a e b c d
- [x] a e c d b
- [ ] a c d e b
- [ ] a e d c b
> Synchronous code first (a, e). Then all microtasks in the order they were queued (c, d). The timeout is a macrotask and runs last.

### Q: What does this log?

```js
async function run() {
  console.log(1)
  await null
  console.log(2)
}
run()
console.log(3)
```
- [ ] 1 2 3
- [x] 1 3 2
- [ ] 3 1 2
- [ ] 2 1 3
> An async function runs synchronously until its first `await`. Everything after the `await` is a microtask, so it runs after the rest of the synchronous code.

### Q: What does `setTimeout` return?
- [ ] A promise that resolves when the timer fires
- [ ] `undefined`
- [x] An id you pass to `clearTimeout` to cancel the timer
- [ ] The return value of the callback
> The id is the only way to cancel. Debounce works by keeping that id in a closure and clearing it on every call.

### Q: In `debounce`, what happens if you declare `let timer` *inside* the returned function instead of outside it?
- [ ] Nothing changes
- [ ] It throws a ReferenceError
- [x] Every call gets its own `timer`, so nothing is ever cancelled and `fn` runs once per call
- [ ] `fn` never runs
> The timer id must live in the closure of the outer function so that all calls share it. A fresh variable per call means `clearTimeout` always clears `undefined`.

### Q: What does this log?

```js
const user = {
  name: 'Mia',
  hi() { return this.name },
  bye: () => this?.name,
}
const hi = user.hi
console.log(user.hi(), typeof user.bye())
```
- [ ] `Mia string`
- [x] `Mia undefined`
- [ ] `undefined undefined`
- [ ] It throws
> `user.hi()` has `user` left of the dot. The arrow function `bye` has no `this` of its own; it uses the `this` of the surrounding module scope, which is `undefined`. (Calling the detached `hi()` would throw in strict mode.)

### Q: A scroll handler must update a progress bar while the user scrolls, at most every 100ms. Which one?
- [ ] Debounce
- [x] Throttle
- [ ] Memoize
- [ ] `setInterval`
> Throttle runs during the activity at a limited rate. Debounce would update only after the user stops scrolling.

### Q: Your `promiseAll` collects values with `results.push(value)`. Which test fails?
- [ ] The empty array test
- [ ] The rejection test
- [x] The order test: results come out in completion order instead of input order
- [ ] None
> Store by index (`results[i] = value`) and count completions separately. `results.length` is not a valid counter either, because assigning index 2 first makes the length 3.

### Q: What does this log?

```js
const p = new Promise((resolve, reject) => {
  resolve('first')
  reject(new Error('second'))
  resolve('third')
})
p.then(console.log, console.error)
```
- [x] `first`
- [ ] `first`, then the error
- [ ] `third`
- [ ] The error only
> A promise settles once. Every later `resolve` or `reject` call is ignored.

### Q: What does this log?

```js
function makeCounter() {
  let count = 0
  return () => ++count
}
const a = makeCounter()
const b = makeCounter()
a(); a()
console.log(a(), b())
```
- [ ] 3 3
- [ ] 1 1
- [x] 3 1
- [ ] 3 4
> Each call to `makeCounter` creates a new `count`. `a` and `b` close over different variables.

### Q: `Promise.race([slowSuccess, fastFailure])` — what happens?
- [ ] It resolves with the slow value, because race ignores failures
- [x] It rejects with the fast failure
- [ ] It waits for both
- [ ] It resolves with `undefined`
> `race` settles with whichever input settles first, fulfilled or rejected. `Promise.any` is the one that ignores rejections until all have failed.

### Q: Which line is a correct deep-clone guard for "this is an object I should recurse into"?
- [ ] `if (typeof value === 'object')`
- [x] `if (value !== null && typeof value === 'object')`
- [ ] `if (value instanceof Object === false)`
- [ ] `if (value.constructor === Object)`
> `typeof null` is `'object'`, so the null check is required. The last option throws on `null` and `undefined`.

### Q: What does `[1, 2, 3].map(parseInt)` return?
- [ ] `[1, 2, 3]`
- [x] `[1, NaN, NaN]`
- [ ] `[NaN, NaN, NaN]`
- [ ] It throws
> `map` calls the callback with `(item, index, array)`, so this runs `parseInt(1, 0)`, `parseInt(2, 1)`, `parseInt(3, 2)`. The index is used as the radix. Your own `map` polyfill must pass the same three arguments.
