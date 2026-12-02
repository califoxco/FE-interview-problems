id: user-list
title: Fetch users (loading, error, retry, filter)
difficulty: Medium
time: 20
tags: useEffect, fetch, cleanup, derived state
=== description ===
The second most-asked exercise: fetch data on mount and handle every state.

`fetch('/api/users')` works in this sandbox. It resolves with a JSON array like:

```json
[{ "id": 1, "name": "Ada Lovelace", "email": "ada@example.com" }]
```

**Requirements**

- On mount, request `/api/users`.
- While the request is in flight, render an element with `data-testid="loading"`.
- If the request fails — a network error **or** a non-OK HTTP status — render `data-testid="error"` and a button `data-testid="retry"` that requests again (showing loading while it does).
- On success, render each user's name in an `<li data-testid="user">`.
- A text input `data-testid="search"` filters the visible users by name, case-insensitively.
- If the list loaded but nothing matches the search, render `data-testid="empty"`.
- Loading, error and the list are mutually exclusive.
=== starter ===
import { useEffect, useState } from 'react'

export default function App() {
  return (
    <div>
      <h1>Users</h1>
    </div>
  )
}
=== tests ===
const USERS = [
  { id: 1, name: 'Ada Lovelace', email: 'ada@example.com' },
  { id: 2, name: 'Grace Hopper', email: 'grace@example.com' },
  { id: 3, name: 'Alan Turing', email: 'alan@example.com' },
]

test('shows loading, then the users', async () => {
  mockFetch(() => ({ json: USERS, delay: 60 }))
  render(<App />)
  expect(screen.getByTestId('loading')).toBeInTheDocument()
  expect(screen.queryAllByTestId('user')).toHaveLength(0)
  const items = await screen.findAllByTestId('user')
  expect(items).toHaveLength(3)
  expect(items[1]).toHaveTextContent('Grace Hopper')
  expect(screen.queryByTestId('loading')).toBeNull()
  expect(screen.queryByTestId('error')).toBeNull()
})

test('requests /api/users', async () => {
  const urls = []
  mockFetch((url) => (urls.push(url), { json: USERS }))
  render(<App />)
  await screen.findAllByTestId('user')
  expect(urls[0]).toContain('/api/users')
})

test('shows an error for a non-OK response', async () => {
  mockFetch(() => ({ ok: false, status: 500, json: { message: 'Server error' }, delay: 20 }))
  render(<App />)
  expect(await screen.findByTestId('error')).toBeInTheDocument()
  expect(screen.queryByTestId('loading')).toBeNull()
  expect(screen.queryAllByTestId('user')).toHaveLength(0)
})

test('shows an error for a network failure', async () => {
  mockFetch(() => ({ error: 'Failed to fetch', delay: 20 }))
  render(<App />)
  expect(await screen.findByTestId('error')).toBeInTheDocument()
})

test('retry requests again and recovers', async () => {
  let failing = true
  mockFetch(() => (failing ? { ok: false, status: 503, delay: 20 } : { json: USERS, delay: 60 }))
  render(<App />)
  await screen.findByTestId('error')
  failing = false
  await user.click(screen.getByTestId('retry'))
  expect(screen.getByTestId('loading')).toBeInTheDocument()
  expect(screen.queryByTestId('error')).toBeNull()
  expect(await screen.findAllByTestId('user')).toHaveLength(3)
  expect(screen.queryByTestId('error')).toBeNull()
})

test('filters by name, case-insensitively', async () => {
  mockFetch(() => ({ json: USERS }))
  render(<App />)
  await screen.findAllByTestId('user')
  await user.type(screen.getByTestId('search'), 'aL')
  const items = screen.getAllByTestId('user')
  expect(items).toHaveLength(1)
  expect(items[0]).toHaveTextContent('Alan Turing')
  expect(screen.queryByTestId('empty')).toBeNull()
})

test('shows the empty state when nothing matches', async () => {
  mockFetch(() => ({ json: USERS }))
  render(<App />)
  await screen.findAllByTestId('user')
  await user.type(screen.getByTestId('search'), 'zzz')
  expect(screen.queryAllByTestId('user')).toHaveLength(0)
  expect(screen.getByTestId('empty')).toBeInTheDocument()
})
=== solution ===
import { useEffect, useState } from 'react'

export default function App() {
  const [users, setUsers] = useState([])
  const [status, setStatus] = useState('loading') // 'loading' | 'error' | 'success'
  const [query, setQuery] = useState('')
  const [attempt, setAttempt] = useState(0) // bumping this re-runs the effect

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const res = await fetch('/api/users')
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        if (!ignore) {
          setUsers(data)
          setStatus('success')
        }
      } catch {
        if (!ignore) setStatus('error')
      }
    }

    load()
    return () => {
      ignore = true
    }
  }, [attempt])

  function retry() {
    setStatus('loading')
    setAttempt((a) => a + 1)
  }

  // Derived: no "filteredUsers" state.
  const q = query.trim().toLowerCase()
  const visible = users.filter((u) => u.name.toLowerCase().includes(q))

  return (
    <div>
      <h1>Users</h1>
      <input data-testid="search" placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} />

      {status === 'loading' && <p data-testid="loading">Loading...</p>}

      {status === 'error' && (
        <p data-testid="error">
          Could not load users.{' '}
          <button data-testid="retry" onClick={retry}>
            Retry
          </button>
        </p>
      )}

      {status === 'success' &&
        (visible.length === 0 ? (
          <p data-testid="empty">No users match.</p>
        ) : (
          <ul>
            {visible.map((u) => (
              <li key={u.id} data-testid="user">
                {u.name}
              </li>
            ))}
          </ul>
        ))}
    </div>
  )
}
=== notes ===
**Checklist for any fetch-on-mount question**

1. **One `status`** value instead of `isLoading` + `isError` booleans → loading, error and data cannot overlap.
2. **`res.ok`** — `fetch` resolves on 404/500. Throw so one `catch` handles both failure kinds.
3. **Cleanup with an `ignore` flag** — required for correctness when dependencies change, and it makes the StrictMode double-invocation harmless.
4. **The effect callback is not `async`.** Define `load` inside and call it.
5. **Filtering is derived.** `visible` is computed from `users` and `query` on every render. No effect, no second array in state.

**Retry**: the event handler sets status to loading and bumps a counter; the counter is the effect's dependency. The alternative is to extract `load` and call it from both the effect and the handler — also fine, but then you manage the race flag yourself.

**What to say afterwards**: "In a production app I'd use TanStack Query or the framework's data loading — this hand-rolled version has no caching, deduplication or revalidation."
