id: debounced-search
title: Debounced search (useDebounce)
difficulty: Medium
time: 25
tags: custom hooks, useEffect, fetch, race conditions
=== description ===
"Build an autocomplete" is a top-three live-interview task. It combines a custom hook, an effect with cleanup, and a fetch.

`fetch('/api/search?q=ap')` works in this sandbox and resolves with a JSON array of strings, e.g. `["apple", "apricot", "grape", ...]`.

**Part 1 — the hook**

Export `useDebounce(value, delay)`. It returns `value`, but only updates after `value` has stopped changing for `delay` milliseconds. On the first render it returns the initial value immediately.

**Part 2 — the component (default export)**

- A text input `data-testid="search"`.
- 300 ms after the user stops typing, request `/api/search?q={query}` (URL-encode the query) and render each result in an `<li data-testid="result">`.
- **One request per pause** — typing `ap` quickly must not request `q=a`.
- When the query is empty: make no request and show no results.
- Responses that arrive out of order must not show stale results.
=== starter ===
import { useEffect, useState } from 'react'

export function useDebounce(value, delay) {
  // TODO
  return value
}

export default function App() {
  return (
    <div>
      <input data-testid="search" placeholder="Search fruit..." />
    </div>
  )
}
=== tests ===
function Harness({ value, delay }) {
  const debounced = mod.useDebounce(value, delay)
  return <span data-testid="debounced">{debounced}</span>
}
const debounced = () => screen.getByTestId('debounced').textContent

test('useDebounce returns the initial value immediately', () => {
  render(<Harness value="first" delay={200} />)
  expect(debounced()).toBe('first')
})

test('useDebounce updates after the delay', async () => {
  const { rerender } = render(<Harness value="a" delay={150} />)
  rerender(<Harness value="b" delay={150} />)
  expect(debounced()).toBe('a')
  await waitFor(() => expect(debounced()).toBe('b'))
})

test('useDebounce restarts the wait on every change (last value wins)', async () => {
  const { rerender } = render(<Harness value="a" delay={200} />)
  rerender(<Harness value="b" delay={200} />)
  await sleep(120)
  rerender(<Harness value="c" delay={200} />)
  await sleep(120)
  expect(debounced()).toBe('a')
  await waitFor(() => expect(debounced()).toBe('c'))
})

test('typing quickly sends one request for the final text', async () => {
  const urls = []
  mockFetch((url) => (urls.push(url), { json: ['apple', 'apricot'], delay: 10 }))
  render(<App />)
  await user.type(screen.getByTestId('search'), 'ap')
  expect(urls).toHaveLength(0)
  const items = await screen.findAllByTestId('result')
  expect(items).toHaveLength(2)
  expect(items[0]).toHaveTextContent('apple')
  expect(urls).toHaveLength(1)
  expect(urls[0]).toContain('/api/search?q=ap')
})

test('the query is URL-encoded', async () => {
  const urls = []
  mockFetch((url) => (urls.push(url), { json: ['x'], delay: 10 }))
  render(<App />)
  await user.type(screen.getByTestId('search'), 'a&b')
  await screen.findAllByTestId('result')
  expect(urls[0]).toContain('q=a%26b')
})

test('an empty query makes no request and shows no results', async () => {
  const urls = []
  mockFetch((url) => (urls.push(url), { json: ['apple'], delay: 10 }))
  render(<App />)
  await sleep(450)
  expect(urls).toHaveLength(0)
  await user.type(screen.getByTestId('search'), 'a')
  await screen.findAllByTestId('result')
  await user.clear(screen.getByTestId('search'))
  await waitFor(() => expect(screen.queryAllByTestId('result')).toHaveLength(0))
  await sleep(450)
  expect(urls).toHaveLength(1)
})

test('a slow earlier response does not replace newer results', async () => {
  mockFetch((url) => (url.endsWith('q=a') ? { json: ['OLD'], delay: 600 } : { json: ['NEW'], delay: 10 }))
  render(<App />)
  const input = screen.getByTestId('search')
  await user.type(input, 'a')
  await sleep(350)
  await user.type(input, 'b')
  await waitFor(() => expect(screen.getByTestId('result')).toHaveTextContent('NEW'))
  await sleep(500)
  expect(screen.getByTestId('result')).toHaveTextContent('NEW')
})
=== solution ===
import { useEffect, useState } from 'react'

export function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id) // value changed again before the delay: cancel
  }, [value, delay])

  return debounced
}

export default function App() {
  const [query, setQuery] = useState('')
  const [data, setData] = useState({ query: '', results: [] })
  const debouncedQuery = useDebounce(query.trim(), 300)

  useEffect(() => {
    if (!debouncedQuery) return

    let ignore = false
    fetch(`/api/search?q=${encodeURIComponent(debouncedQuery)}`)
      .then((res) => res.json())
      .then((results) => {
        if (!ignore) setData({ query: debouncedQuery, results })
      })
      .catch(() => {})

    return () => {
      ignore = true
    }
  }, [debouncedQuery])

  // Derived: with an empty query there is nothing to show, whatever is cached.
  const results = debouncedQuery ? data.results : []

  return (
    <div>
      <input data-testid="search" placeholder="Search fruit..." value={query} onChange={(e) => setQuery(e.target.value)} />
      <ul>
        {results.map((r) => (
          <li key={r} data-testid="result">
            {r}
          </li>
        ))}
      </ul>
    </div>
  )
}
=== notes ===
**How `useDebounce` works**

Every time `value` changes, the effect re-runs: the **cleanup clears the previous timeout**, the setup starts a new one. Only when `value` stays the same for `delay` ms does a timeout survive long enough to call `setDebounced`. It is the `debounce` function from the previous problem, expressed as setup/cleanup.

**The component**

- `query` updates on every keystroke (the input must stay responsive). `debouncedQuery` lags behind. The **fetch effect depends on the debounced value**, so it runs once per pause.
- The `ignore` flag handles the race: when `debouncedQuery` changes, cleanup marks the old request stale.
- "Empty query → no results" is derived at render time instead of calling `setData([])` in the effect.

**Debounce the value, not the handler.** Wrapping `onChange` in `debounce(...)` inside the component creates a new debounced function per render unless you memoise it, and makes the input laggy if you debounce `setQuery` itself.

**Follow-ups to expect**

- *Loading and error states* — add a `status`, as in the Fetch users problem.
- *Cancel the request* — `AbortController` in the cleanup.
- *Keyboard navigation* — an `activeIndex` state, `onKeyDown` for ArrowUp/ArrowDown/Enter, `aria-activedescendant`.
- *Cache results* — a `Map` in a ref keyed by query.
- *Highlight the match* — split the string around the query and wrap the middle in `<mark>`.
