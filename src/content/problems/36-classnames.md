id: classnames
track: js
title: JS: classNames
difficulty: Easy
time: 10
tags: recursion, typeof, strings
=== description ===
The `classnames` / `clsx` helper is in almost every React codebase, and "write it" is a popular warm-up because it tests `typeof` checks and recursion in ten lines.

Export `classNames(...args)`. It returns one string of class names separated by single spaces.

Each argument can be:

- a **string** or a **number** — included as it is (`0` is skipped, like every falsy value)
- any **falsy** value (`false`, `null`, `undefined`, `0`, `''`) — skipped
- an **object** — every key whose value is truthy is included
- an **array** — its items are handled by the same rules, at any depth

```js
classNames('btn', { active: true, disabled: false }, ['lg', null])   // 'btn active lg'
classNames('tab', isSelected && 'tab-selected')                      // 'tab' or 'tab tab-selected'
```

No preview — run the tests.
=== starter ===
export function classNames(...args) {
  // TODO
}
=== tests ===
test('joins strings with spaces', () => {
  expect(mod.classNames('a', 'b', 'c')).toBe('a b c')
  expect(mod.classNames('only')).toBe('only')
})

test('returns an empty string for no arguments', () => {
  expect(mod.classNames()).toBe('')
})

test('skips falsy values', () => {
  expect(mod.classNames('a', false, null, undefined, 0, '', 'b')).toBe('a b')
  expect(mod.classNames(false, null)).toBe('')
})

test('includes numbers', () => {
  expect(mod.classNames('col', 3)).toBe('col 3')
})

test('includes object keys with truthy values', () => {
  expect(mod.classNames({ active: true, disabled: false, big: 1, small: 0 })).toBe('active big')
  expect(mod.classNames({})).toBe('')
})

test('mixes strings and objects', () => {
  expect(mod.classNames('btn', { primary: true }, 'wide', { hidden: null })).toBe('btn primary wide')
})

test('handles arrays', () => {
  expect(mod.classNames(['a', 'b'])).toBe('a b')
  expect(mod.classNames('x', ['a', false, { b: true, c: false }])).toBe('x a b')
})

test('handles nested arrays', () => {
  expect(mod.classNames(['a', ['b', ['c', { d: true }]]])).toBe('a b c d')
})

test('never produces extra spaces', () => {
  const out = mod.classNames('a', [], {}, [[]], 'b', [null, ['', false]])
  expect(out).toBe('a b')
})

test('the conditional pattern used in JSX', () => {
  const isOpen = true
  const isError = false
  expect(mod.classNames('menu', isOpen && 'menu-open', isError && 'menu-error')).toBe('menu menu-open')
})
=== solution ===
export function classNames(...args) {
  const classes = []

  for (const arg of args) {
    if (!arg) continue // false, null, undefined, 0, ''

    if (typeof arg === 'string' || typeof arg === 'number') {
      classes.push(arg)
    } else if (Array.isArray(arg)) {
      const inner = classNames(...arg) // same rules, one level down
      if (inner) classes.push(inner)
    } else if (typeof arg === 'object') {
      for (const [key, value] of Object.entries(arg)) {
        if (value) classes.push(key)
      }
    }
  }

  return classes.join(' ')
}
=== notes ===
**Structure**: collect into an array, `join(' ')` at the end. Building the string with `+=` forces you to manage separators and is where the extra-space bugs come from.

**The order of checks matters**

1. Falsy first — this removes `null` before the `typeof arg === 'object'` branch could trip over it.
2. Strings and numbers.
3. `Array.isArray` **before** the object branch, because arrays are objects too.
4. Plain objects.

**Recursion for arrays**: spread the array back into the same function. Only push the result if it is non-empty, or an empty array leaves a stray space.

**What you would use without the library**:

```jsx
<li className={`tab ${selected ? 'tab-selected' : ''}`}>
<li className={['tab', selected && 'tab-selected'].filter(Boolean).join(' ')}>
```

`.filter(Boolean)` — keep the truthy items — is worth having in your fingers; it comes up in many small tasks.
