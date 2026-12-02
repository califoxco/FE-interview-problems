id: use-local-storage
title: useLocalStorage hook
difficulty: Medium
time: 15
tags: custom hooks, lazy initial state, effects
=== description ===
"Write a custom hook" is a standard prompt, and this is the most common one after `useDebounce`.

Export `useLocalStorage(key, initialValue)`. It behaves like `useState`, but the value survives a reload.

**Requirements**

- Returns `[value, setValue]`.
- Initial value: if `localStorage` has an entry for `key`, parse it as JSON and use it. Otherwise use `initialValue`.
- If the stored text is **not valid JSON**, fall back to `initialValue` instead of crashing.
- `setValue` accepts a value **or an updater function**, like `useState`'s setter.
- Whenever the value changes, write it to `localStorage` under `key` as JSON.
- `localStorage` is read **once**, on the first render — not on every render.

The default-exported `App` in the starter uses the hook, so you can see it in the preview. (In this sandbox `localStorage` is an in-memory fake that resets on every run.)
=== starter ===
import { useEffect, useState } from 'react'

export function useLocalStorage(key, initialValue) {
  // TODO: replace this with a persisted version
  return useState(initialValue)
}

export default function App() {
  const [count, setCount] = useLocalStorage('count', 0)
  const [name, setName] = useLocalStorage('name', '')
  return (
    <div>
      <button onClick={() => setCount((c) => c + 1)}>Clicked {count} times</button>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
      <pre>{JSON.stringify({ count: localStorage.getItem('count'), name: localStorage.getItem('name') })}</pre>
    </div>
  )
}
=== tests ===
function Harness({ storageKey = 'k', initial = 0 }) {
  const [value, setValue] = mod.useLocalStorage(storageKey, initial)
  return (
    <div>
      <span data-testid="value">{JSON.stringify(value)}</span>
      <button onClick={() => setValue(value + 1)}>inc</button>
      <button
        onClick={() => {
          setValue((v) => v + 1)
          setValue((v) => v + 1)
        }}
      >
        inc2
      </button>
      <button onClick={() => setValue({ theme: 'dark' })}>object</button>
    </div>
  )
}
const value = () => screen.getByTestId('value').textContent

test('uses the initial value when storage is empty', () => {
  render(<Harness initial={5} />)
  expect(value()).toBe('5')
})

test('reads an existing stored value', () => {
  localStorage.setItem('k', '41')
  render(<Harness initial={0} />)
  expect(value()).toBe('41')
})

test('writes updates to localStorage as JSON', async () => {
  render(<Harness />)
  await user.click(screen.getByText('inc'))
  expect(value()).toBe('1')
  await waitFor(() => expect(localStorage.getItem('k')).toBe('1'))
  await user.click(screen.getByText('object'))
  await waitFor(() => expect(localStorage.getItem('k')).toBe('{"theme":"dark"}'))
})

test('supports updater functions', async () => {
  render(<Harness />)
  await user.click(screen.getByText('inc2'))
  expect(value()).toBe('2')
  await waitFor(() => expect(localStorage.getItem('k')).toBe('2'))
})

test('falls back to the initial value when stored JSON is corrupt', () => {
  localStorage.setItem('k', '{oops')
  render(<Harness initial={7} />)
  expect(value()).toBe('7')
})

test('a stored falsy value is still used', () => {
  localStorage.setItem('k', '0')
  render(<Harness initial={99} />)
  expect(value()).toBe('0')
})

test('different keys are independent', async () => {
  render(
    <>
      <Harness storageKey="a" />
    </>,
  )
  await user.click(screen.getByText('inc'))
  await waitFor(() => expect(localStorage.getItem('a')).toBe('1'))
  expect(localStorage.getItem('k')).toBeNull()
})

test('reads storage only on the first render', async () => {
  let reads = 0
  const original = localStorage.getItem
  localStorage.getItem = (key) => {
    if (key === 'k') reads++
    return original(key)
  }
  render(<Harness />)
  const afterMount = reads
  await user.click(screen.getByText('inc'))
  await user.click(screen.getByText('inc'))
  await user.click(screen.getByText('inc'))
  expect(value()).toBe('3')
  expect(afterMount).toBeGreaterThan(0)
  expect(reads).toBe(afterMount)
})
=== solution ===
import { useEffect, useState } from 'react'

export function useLocalStorage(key, initialValue) {
  // Lazy initialiser: runs on the first render only.
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored !== null ? JSON.parse(stored) : initialValue
    } catch {
      return initialValue
    }
  })

  // Synchronise an external system (storage) with React state.
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value))
  }, [key, value])

  return [value, setValue]
}

export default function App() {
  const [count, setCount] = useLocalStorage('count', 0)
  const [name, setName] = useLocalStorage('name', '')
  return (
    <div>
      <button onClick={() => setCount((c) => c + 1)}>Clicked {count} times</button>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
      <pre>{JSON.stringify({ count: localStorage.getItem('count'), name: localStorage.getItem('name') })}</pre>
    </div>
  )
}
=== notes ===
**Three details that separate a good answer from an average one**

1. **Lazy initial state** — `useState(() => ...)`. Without the arrow you would hit `localStorage` and `JSON.parse` on every render.
2. **`try/catch`** — storage can hold garbage, and `localStorage` itself throws in some privacy modes. `stored !== null` (not `stored ||`) so that stored `0`, `false` and `""` are respected.
3. **Returning React's own setter** — updater functions work for free because `setValue` *is* the `useState` setter. Persistence happens in the effect.

**Is this effect legitimate?** Yes: `localStorage` is an external system and the effect keeps it in sync with state. Compare with the cart problem, where the effects were only shuffling React state around.

**Follow-ups**

- *Sync across tabs*: subscribe to the window `storage` event in an effect (with cleanup) and call `setValue`.
- *Server rendering*: `localStorage` does not exist on the server, so guard with `typeof window !== 'undefined'` or read in an effect.
- *The modern primitive*: `useSyncExternalStore(subscribe, getSnapshot)` is designed for exactly this kind of external store. This app's own progress tracking uses it — see `src/lib/store.js`.
