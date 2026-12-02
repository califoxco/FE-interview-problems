id: array-polyfills
track: js
title: JS: map, filter and reduce from scratch
difficulty: Easy
time: 12
tags: arrays, callbacks, loops
=== description ===
You use these every day; interviewers check that you know what they actually do. Write them as standalone functions with plain loops — **no built-in `.map`, `.filter`, `.reduce` or `.forEach`**.

Export:

- `myMap(array, callback)` — a new array of `callback(item, index, array)` results.
- `myFilter(array, callback)` — a new array of the items for which the callback returns a truthy value.
- `myReduce(array, callback, initialValue)` — fold the array into one value with `callback(accumulator, item, index, array)`.
  - With an initial value: start from it and visit every item.
  - **Without** one: the first item is the starting accumulator and the loop starts at index 1.
  - Without one **and** an empty array: throw a `TypeError`.

None of them may change the input array.

```js
myReduce([1, 2, 3], (sum, n) => sum + n, 0)   // 6
myReduce([1, 2, 3], (sum, n) => sum + n)      // 6
myReduce([], (sum, n) => sum + n)             // TypeError
```

No preview — run the tests.
=== starter ===
export function myMap(array, callback) {
  // TODO
}

export function myFilter(array, callback) {
  // TODO
}

export function myReduce(array, callback, initialValue) {
  // TODO
}
=== tests ===
test('does not use the built-in methods', () => {
  expect(source).not.toMatch(/\.(map|filter|reduce|reduceRight|forEach|flatMap)\s*\(/)
})

test('myMap transforms every item into a new array', () => {
  const input = [1, 2, 3]
  const out = mod.myMap(input, (n) => n * 2)
  expect(out).toEqual([2, 4, 6])
  expect(input).toEqual([1, 2, 3])
  expect(out === input).toBe(false)
})

test('myMap passes item, index and array', () => {
  const input = ['a', 'b']
  const spy = fn()
  mod.myMap(input, spy)
  expect(spy.mock.calls).toEqual([
    ['a', 0, input],
    ['b', 1, input],
  ])
})

test('myMap of an empty array is an empty array', () => {
  expect(mod.myMap([], (x) => x)).toEqual([])
})

test('myFilter keeps items with a truthy result', () => {
  const input = [1, 2, 3, 4, 5]
  expect(mod.myFilter(input, (n) => n % 2 === 1)).toEqual([1, 3, 5])
  expect(mod.myFilter(input, () => false)).toEqual([])
  expect(mod.myFilter(['', 'a', 0, 2, null], (x) => x)).toEqual(['a', 2])
  expect(input).toEqual([1, 2, 3, 4, 5])
})

test('myFilter passes item, index and array', () => {
  const input = ['a', 'b', 'c']
  expect(mod.myFilter(input, (item, index, arr) => index !== 1 && arr === input)).toEqual(['a', 'c'])
})

test('myReduce with an initial value', () => {
  expect(mod.myReduce([1, 2, 3], (sum, n) => sum + n, 10)).toBe(16)
  expect(mod.myReduce(['a', 'b'], (acc, s) => ({ ...acc, [s]: true }), {})).toEqual({ a: true, b: true })
  expect(mod.myReduce([], (sum, n) => sum + n, 7)).toBe(7)
})

test('myReduce with an initial value visits every item with its index', () => {
  const spy = fn((acc) => acc)
  const input = ['x', 'y']
  mod.myReduce(input, spy, 0)
  expect(spy.mock.calls).toEqual([
    [0, 'x', 0, input],
    [0, 'y', 1, input],
  ])
})

test('myReduce without an initial value starts from the first item', () => {
  const spy = fn((acc, n) => acc + n)
  const input = [5, 1, 2]
  expect(mod.myReduce(input, spy)).toBe(8)
  expect(spy.mock.calls).toEqual([
    [5, 1, 1, input],
    [6, 2, 2, input],
  ])
  expect(mod.myReduce([9], (a, b) => a + b)).toBe(9)
})

test('myReduce of an empty array without an initial value throws', () => {
  expect(() => mod.myReduce([], (a, b) => a + b)).toThrow()
  expect(mod.myReduce([], (a, b) => a + b, 0)).toBe(0)
})
=== solution ===
export function myMap(array, callback) {
  const out = []
  for (let i = 0; i < array.length; i++) {
    out.push(callback(array[i], i, array))
  }
  return out
}

export function myFilter(array, callback) {
  const out = []
  for (let i = 0; i < array.length; i++) {
    if (callback(array[i], i, array)) out.push(array[i])
  }
  return out
}

export function myReduce(array, callback, ...rest) {
  const hasInitial = rest.length > 0
  if (!hasInitial && array.length === 0) {
    throw new TypeError('Reduce of empty array with no initial value')
  }
  let acc = hasInitial ? rest[0] : array[0]
  for (let i = hasInitial ? 0 : 1; i < array.length; i++) {
    acc = callback(acc, array[i], i, array)
  }
  return acc
}
=== notes ===
**`reduce` is the one with the trap**

- No initial value → the accumulator starts as `array[0]` and the loop starts at **index 1**.
- No initial value and nothing in the array → `TypeError`. This is the bug behind every "Reduce of empty array with no initial value" error you have seen in production; always pass an initial value in real code.
- "Was an initial value passed?" is not the same as `initialValue !== undefined`, because `undefined` is a legal initial value. The solution uses a rest parameter and checks its length; `arguments.length >= 3` is the classic way. For the tests here either works; say the difference out loud.

**As prototype methods** (the usual interview phrasing), the array is `this`:

```js
Array.prototype.myMap = function (callback, thisArg) {
  const out = []
  for (let i = 0; i < this.length; i++) {
    if (i in this) out[i] = callback.call(thisArg, this[i], i, this)
  }
  return out
}
```

`i in this` skips holes in sparse arrays, which the real methods do. Mentioning it is a bonus; nobody fails for leaving it out.

**Everything is a reduce**: `map` and `filter` can both be written with `reduce`. A common follow-up — try it.
