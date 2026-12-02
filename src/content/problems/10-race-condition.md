id: race-condition
title: Fix the race condition (debugging)
difficulty: Medium
time: 15
tags: useEffect, dependencies, cleanup, race conditions
=== description ===
A user switcher that fetches `/api/users/{id}`. The starter "works on my machine" for the first user only, and has the kind of effect bugs interviewers love to plant. Find and fix them all.

`/api/users/1` … `/api/users/6` exist in this sandbox, with random latency — click between users quickly in the preview and watch what happens.

**Required behaviour**

- Buttons `data-testid="user-1"`, `"user-2"`, `"user-3"` select a user. User 1 is selected initially.
- The selected user's name is shown in `data-testid="name"`.
- While a request for the selected user is in flight, `data-testid="loading"` is shown **and `name` is not rendered** (no stale name from the previous user).
- If the response is not OK, show `data-testid="error"` (and no name). Selecting another user clears the error.
- **The name on screen always belongs to the currently selected user**, no matter in which order responses arrive.
=== starter ===
import { useEffect, useState } from 'react'

export default function App() {
  const [userId, setUserId] = useState(1)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/users/${userId}`)
      .then((res) => res.json())
      .then((data) => {
        setUser(data)
        setLoading(false)
      })
  }, [])

  return (
    <div>
      {[1, 2, 3].map((id) => (
        <button key={id} data-testid={`user-${id}`} onClick={() => setUserId(id)} style={{ fontWeight: id === userId ? 'bold' : 'normal' }}>
          User {id}
        </button>
      ))}
      {loading && <p data-testid="loading">Loading...</p>}
      {user && <h2 data-testid="name">{user.name}</h2>}
    </div>
  )
}
=== tests ===
const api = (delays = {}, failing = []) =>
  mockFetch((url) => {
    const id = Number(url.split('/').pop())
    if (failing.includes(id)) return { ok: false, status: 404, json: { message: 'Not found' }, delay: delays[id] ?? 20 }
    return { json: { id, name: 'User ' + id }, delay: delays[id] ?? 20 }
  })

test('loads user 1 on mount', async () => {
  api()
  render(<App />)
  expect(await screen.findByTestId('name')).toHaveTextContent('User 1')
  expect(screen.queryByTestId('loading')).toBeNull()
})

test('selecting another user loads that user', async () => {
  api()
  render(<App />)
  await screen.findByTestId('name')
  await user.click(screen.getByTestId('user-2'))
  await waitFor(() => expect(screen.getByTestId('name')).toHaveTextContent('User 2'))
})

test('shows loading and hides the stale name while switching', async () => {
  api({ 2: 150 })
  render(<App />)
  await screen.findByTestId('name')
  await user.click(screen.getByTestId('user-2'))
  expect(screen.getByTestId('loading')).toBeInTheDocument()
  expect(screen.queryByTestId('name')).toBeNull()
  await waitFor(() => expect(screen.getByTestId('name')).toHaveTextContent('User 2'))
  expect(screen.queryByTestId('loading')).toBeNull()
})

test('a slow earlier response never overwrites a newer one', async () => {
  api({ 1: 10, 2: 250, 3: 30 })
  render(<App />)
  await screen.findByTestId('name')
  await user.click(screen.getByTestId('user-2'))
  await user.click(screen.getByTestId('user-3'))
  await waitFor(() => expect(screen.getByTestId('name')).toHaveTextContent('User 3'))
  await sleep(350)
  expect(screen.getByTestId('name')).toHaveTextContent('User 3')
  expect(screen.queryByTestId('loading')).toBeNull()
})

test('shows an error for a failed response, and recovers', async () => {
  api({}, [3])
  render(<App />)
  await screen.findByTestId('name')
  await user.click(screen.getByTestId('user-3'))
  expect(await screen.findByTestId('error')).toBeInTheDocument()
  expect(screen.queryByTestId('name')).toBeNull()
  expect(screen.queryByTestId('loading')).toBeNull()
  await user.click(screen.getByTestId('user-1'))
  await waitFor(() => expect(screen.getByTestId('name')).toHaveTextContent('User 1'))
  expect(screen.queryByTestId('error')).toBeNull()
})
=== solution ===
import { useEffect, useState } from 'react'

export default function App() {
  const [userId, setUserId] = useState(1)
  // Remember which id the result belongs to, so "loading" can be derived.
  const [result, setResult] = useState({ id: null, user: null, error: null })

  useEffect(() => {
    const controller = new AbortController()

    fetch(`/api/users/${userId}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((user) => setResult({ id: userId, user, error: null }))
      .catch((err) => {
        if (err.name === 'AbortError') return // we cancelled it on purpose
        setResult({ id: userId, user: null, error: err.message })
      })

    return () => controller.abort()
  }, [userId])

  const loading = result.id !== userId
  const { user, error } = result

  return (
    <div>
      {[1, 2, 3].map((id) => (
        <button key={id} data-testid={`user-${id}`} onClick={() => setUserId(id)} style={{ fontWeight: id === userId ? 'bold' : 'normal' }}>
          User {id}
        </button>
      ))}
      {loading && <p data-testid="loading">Loading...</p>}
      {!loading && error && <p data-testid="error">Could not load user: {error}</p>}
      {!loading && user && <h2 data-testid="name">{user.name}</h2>}
    </div>
  )
}
=== notes ===
**The four bugs in the starter**

1. **Missing dependency.** The effect reads `userId` but has `[]`, so it never re-runs. The buttons do nothing.
2. **Race condition.** Once (1) is fixed: click User 2 then User 3 — if 2's response arrives last, you see User 2 while User 3 is selected. There is no cleanup to discard the stale response.
3. **No `res.ok` check and no `.catch`.** A 404 is rendered as if it were a user (`undefined` name), and a network error leaves `loading` true forever.
4. **Stale UI while loading.** The previous user's name stays on screen under "Loading...".

**The fix**

- `[userId]` as the dependency.
- Cleanup that cancels the previous request. `AbortController` (shown) actually cancels it and you must ignore the resulting `AbortError`. The `let ignore = false` flag is equally acceptable and slightly less code.
- Check `res.ok`, add `.catch`.

**The neat part: `loading` is derived.** The solution stores *which id the result is for*. If that differs from the selected `userId`, we are loading. That removes the `setLoading(true)` call inside the effect, and makes "show a stale name" impossible rather than something to remember.

A simpler variant that also passes: keep `loading`/`error`/`user` as state, and in the click handler do `setUserId(id); setUser(null); setError(null); setLoading(true)` — resetting in the *event handler*, not in the effect.
