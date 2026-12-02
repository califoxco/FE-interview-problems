id: use-suspense
title: React 19: read a promise with use and Suspense
difficulty: Medium
time: 15
tags: React 19, use, Suspense, error boundaries
=== description ===
Data fetching with **no `useEffect`, no loading state and no error state**: the component just reads the data, and `<Suspense>` plus an error boundary handle the waiting and failing.

The starter gives you `fetchUser(id)`, which returns a promise for `{ id, name, email }`, and an `ErrorBoundary` class (still the only way to write one).

**Requirements**

- A component `UserCard({ userPromise })` that reads the promise with **`use`** and renders the user's name in `data-testid="name"`.
- `App` renders `UserCard` inside `<Suspense>`, with a fallback element `data-testid="loading"`, all inside the provided `ErrorBoundary` (which renders `data-testid="error"`).
- User 1 is loaded initially.
- A button `data-testid="next"` loads the next user (2, then 3, …).
- No `useEffect` anywhere.

**The trap to avoid**

The promise must be created **outside the render of the component that calls `use`** and must be the *same* promise across re-renders. Calling `fetchUser(...)` inside `UserCard`'s body — or directly in `App`'s body — creates a new promise on every render and you will suspend forever. Keep the promise in state.
=== starter ===
import { Component, Suspense, use, useState } from 'react'

function fetchUser(id) {
  return fetch(`/api/users/${id}`).then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res.json()
  })
}

class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (this.state.error) return <p data-testid="error">Something went wrong: {this.state.error.message}</p>
    return this.props.children
  }
}

function UserCard({ userPromise }) {
  // TODO: read the promise
  return <h2 data-testid="name">???</h2>
}

export default function App() {
  return (
    <div>
      <button data-testid="next">Next user</button>
    </div>
  )
}
=== tests ===
const api = (delay = 60) => mockFetch((url) => ({ json: { id: Number(url.split('/').pop()), name: 'User ' + url.split('/').pop() }, delay }))

test('uses use() and no useEffect', () => {
  expect(source).toMatch(/\buse\s*\(\s*\w/)
  expect(source).toMatch(/<Suspense/)
  expect(source).not.toMatch(/useEffect/)
})

test('shows the fallback, then user 1', async () => {
  api()
  render(<App />)
  expect(screen.getByTestId('loading')).toBeInTheDocument()
  expect(screen.queryByTestId('name')).toBeNull()
  expect(await screen.findByTestId('name')).toHaveTextContent('User 1')
  expect(screen.queryByTestId('loading')).toBeNull()
})

test('does not refetch in a loop', async () => {
  const urls = []
  mockFetch((url) => (urls.push(url), { json: { id: 1, name: 'User 1' }, delay: 20 }))
  render(<App />)
  await screen.findByTestId('name')
  await sleep(300)
  expect(urls.length).toBeLessThanOrEqual(2)
})

test('next loads the following users', async () => {
  api()
  render(<App />)
  await screen.findByTestId('name')
  await user.click(screen.getByTestId('next'))
  await waitFor(() => expect(screen.getByTestId('name')).toHaveTextContent('User 2'))
  await user.click(screen.getByTestId('next'))
  await waitFor(() => expect(screen.getByTestId('name')).toHaveTextContent('User 3'))
})

test('a rejected promise is caught by the error boundary', async () => {
  mockFetch(() => ({ ok: false, status: 500, json: {}, delay: 20 }))
  render(<App />)
  expect(await screen.findByTestId('error')).toHaveTextContent('HTTP 500')
  expect(screen.queryByTestId('name')).toBeNull()
})
=== solution ===
import { Component, Suspense, use, useState } from 'react'

function fetchUser(id) {
  return fetch(`/api/users/${id}`).then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res.json()
  })
}

class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (this.state.error) return <p data-testid="error">Something went wrong: {this.state.error.message}</p>
    return this.props.children
  }
}

function UserCard({ userPromise }) {
  const user = use(userPromise) // suspends until resolved; throws to the boundary if rejected
  return <h2 data-testid="name">{user.name}</h2>
}

export default function App() {
  // The promise lives in state, above the Suspense boundary, so it is stable across renders.
  const [request, setRequest] = useState(() => ({ id: 1, promise: fetchUser(1) }))

  function next() {
    const id = request.id + 1
    setRequest({ id, promise: fetchUser(id) }) // start fetching in the event handler
  }

  return (
    <div>
      <button data-testid="next" onClick={next}>
        Next user
      </button>
      <ErrorBoundary>
        <Suspense fallback={<p data-testid="loading">Loading...</p>}>
          <UserCard userPromise={request.promise} />
        </Suspense>
      </ErrorBoundary>
    </div>
  )
}
=== notes ===
**What changed compared with the effect version**

| | `useEffect` fetch | `use` + Suspense |
| --- | --- | --- |
| Loading UI | `status` state + `if` | `<Suspense fallback>` |
| Error UI | `error` state + `if` | error boundary |
| Race conditions | cleanup flag / abort | none — each render reads *its* promise |
| When the request starts | after the first render commits | when you create the promise (earlier) |

`UserCard` has no branches at all: by the time the line after `use(...)` runs, the data exists.

**Why the promise is created in `App`, not in `UserCard`**

Two reasons. First, the stability rule: a promise created during `UserCard`'s render would be new on every render. Second, and subtler: when a component suspends during its *first* render, React discards its state. A `useState(() => fetchUser(1))` inside `UserCard` itself would be re-initialised on every retry. The promise has to be owned by something **above the Suspense boundary**.

**"Fetch on event", not "fetch on render"**: the Next button starts the request in the click handler and stores the promise. No effect reacts to an id changing.

**Keeping the old user visible while the next one loads**: wrap the update in a transition — `startTransition(() => setRequest(...))` — and React keeps showing the current UI instead of the fallback, with `isPending` for a subtle indicator.

**In practice** you rarely create these promises by hand: a framework (Next.js, React Router) or a library (TanStack Query's `useSuspenseQuery`) provides cached promises. And a Server Component can simply `await` the data, or pass the un-awaited promise to a Client Component that calls `use` — which is the case `use` was designed for.
