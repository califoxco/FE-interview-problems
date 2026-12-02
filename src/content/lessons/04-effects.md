id: effects
title: useEffect — when you need it, and when you don't
minutes: 20
=== body ===
This is the lesson to spend the most time on. Stacked effects were the source of the UI bugs in your old codebase, and "refactor this component" / "what is wrong with this effect" is one of the most common senior React interview prompts.

## What an effect is for

> An effect **synchronises your component with something outside React** — the network, a timer, a DOM API, a subscription, a third-party widget — for as long as the component is on screen.

That is the whole job. An effect is not a "when X changes, do Y" hook, and it is not a lifecycle method.

## Four things that are *not* effects

### 1. Computing a value from props or state → do it in render

```jsx
// ❌ extra state, extra render, a frame of stale UI
const [fullName, setFullName] = useState('')
useEffect(() => { setFullName(first + ' ' + last) }, [first, last])

// ✅
const fullName = first + ' ' + last
```

If the calculation is slow (measure first), wrap it in `useMemo`. Still no effect.

### 2. Responding to a user action → put it in the event handler

```jsx
// ❌ "submitted" flag whose only purpose is to trigger an effect
useEffect(() => { if (submitted) post('/api/order', cart) }, [submitted])

// ✅ the click caused it, so the click handler does it
function handleBuy() { post('/api/order', cart) }
```

Ask: *why* does this code run? "Because the user did something" → handler. "Because the component is visible" → effect.

### 3. Resetting state when a prop changes → use a key

```jsx
// ❌
useEffect(() => { setComment('') }, [userId])
// ✅ different key = different component instance = fresh state
<Profile key={userId} userId={userId} />
```

### 4. Chains of effects → one handler, or derived values

```jsx
// ❌ each effect sets state that triggers the next: four renders, fragile ordering
useEffect(() => { setSubtotal(sum(items)) }, [items])
useEffect(() => { setTax(subtotal * 0.1) }, [subtotal])
useEffect(() => { setTotal(subtotal + tax) }, [subtotal, tax])

// ✅
const subtotal = sum(items)
const tax = subtotal * 0.1
const total = subtotal + tax
```

Practise exactly this in [Untangle the effects](#/practice/cart-refactor).

## Anatomy of a real effect

```jsx
useEffect(() => {
  const id = setInterval(tick, 1000)     // setup: start synchronising
  return () => clearInterval(id)         // cleanup: stop synchronising
}, [])                                    // dependencies
```

- **Setup** runs after the component commits to the screen.
- **Cleanup** runs before the next setup (when dependencies changed) and on unmount.
- **Dependencies**: every reactive value (props, state, anything derived from them) that the effect reads. No array = runs after every render. `[]` = runs once per mount.

Dependencies are compared with `Object.is`. An object, array or function created during render is new every time, so it re-runs the effect on every render — create it inside the effect, or depend on the primitive fields you actually need.

**Do not lie about dependencies.** If the linter wants a dependency you do not want to react to, the fix is to change the code (updater function, move the value inside the effect, a ref, or `useEffectEvent`), not to silence the warning.

## The fetch pattern — memorise this one

```jsx
function UserProfile({ userId }) {
  const [user, setUser] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError(null)

    fetch(`/api/users/${userId}`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then(data => { if (!ignore) setUser(data) })
      .catch(err => { if (!ignore) setError(err.message) })
      .finally(() => { if (!ignore) setLoading(false) })

    return () => { ignore = true }
  }, [userId])

  if (loading) return <p>Loading...</p>
  if (error) return <p>Error: {error}</p>
  return <h1>{user.name}</h1>
}
```

Why the `ignore` flag: if `userId` goes 1 → 2 quickly and the response for 1 arrives *after* the response for 2, you would show user 1 under user 2's id. That is a **race condition**. Cleanup marks the old request as stale. The same cleanup also makes the StrictMode double-run harmless.

`AbortController` does the same and also cancels the request:

```jsx
useEffect(() => {
  const controller = new AbortController()
  fetch(url, { signal: controller.signal })
    .then(res => res.json())
    .then(setData)
    .catch(err => { if (err.name !== 'AbortError') setError(err.message) })
  return () => controller.abort()
}, [url])
```

With `async/await`: the effect callback itself cannot be `async` (it would return a promise instead of a cleanup function). Define an async function inside and call it:

```jsx
useEffect(() => {
  let ignore = false
  async function load() {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      if (!ignore) setData(data)
    } catch (err) {
      if (!ignore) setError(err.message)
    }
  }
  load()
  return () => { ignore = true }
}, [url])
```

Worth saying in an interview: in a real app you would use TanStack Query, SWR, or a framework loader (and in React 19, `use` with Suspense) — hand-rolled fetch effects lack caching and deduplication. Then write the effect anyway, because that is what they asked for.

## Stale closures in timers

```jsx
// ❌ `count` is 0 forever inside this closure; the display sticks at 1
useEffect(() => {
  const id = setInterval(() => setCount(count + 1), 1000)
  return () => clearInterval(id)
}, [])

// ✅ updater reads the latest value; no dependency on count needed
useEffect(() => {
  const id = setInterval(() => setCount(c => c + 1), 1000)
  return () => clearInterval(id)
}, [])
```

## Other legitimate effects

```jsx
// subscribe to a browser event
useEffect(() => {
  function onKeyDown(e) { if (e.key === 'Escape') onClose() }
  window.addEventListener('keydown', onKeyDown)
  return () => window.removeEventListener('keydown', onKeyDown)
}, [onClose])

// keep something outside React in sync
useEffect(() => { document.title = `${count} unread` }, [count])
useEffect(() => { localStorage.setItem('theme', theme) }, [theme])
```

`useLayoutEffect` has the same API but runs **before the browser paints**. Use it only to measure the DOM and re-position something (tooltips) without a visible flicker.

## `useEffectEvent` (React 19.2)

Sometimes an effect needs to *read* the latest value of something without *re-running* when it changes. `useEffectEvent` gives you a function that always sees current props and state, and is not a dependency:

```jsx
const onConnected = useEffectEvent(() => {
  showNotification('Connected!', theme)   // reads latest theme
})

useEffect(() => {
  const conn = createConnection(roomId)
  conn.on('connected', () => onConnected())
  conn.connect()
  return () => conn.disconnect()
}, [roomId])                               // theme changes do NOT reconnect
```

Before 19.2 the workaround was a "latest value" ref. Only call effect events from inside effects.

## Decision checklist

1. Can I calculate it during render? → plain variable (or `useMemo`).
2. Is it caused by a specific user interaction? → event handler.
3. Should state reset when some id changes? → `key`.
4. Am I connecting to something outside React while the component is visible? → **effect, with cleanup**.

If you cannot name the external system, you probably do not need the effect.
=== quiz ===
### Q: Which of these genuinely needs `useEffect`?
- [ ] Computing a filtered list from `items` and `query`
- [ ] Sending analytics when the user clicks "Buy"
- [x] Subscribing to `window` resize events while the component is mounted
- [ ] Clearing a form's fields when a different `userId` prop arrives
> Only the resize subscription synchronises with an external system. The others are, in order: derived state, an event handler, and a `key` reset.

### Q: `userId` changes from 1 to 2 quickly. The request for user 1 is slow and resolves last. With no cleanup in the effect, what does the user see?
- [ ] User 2, because React cancels the stale request
- [x] User 1's data, even though user 2 is selected
- [ ] An error
- [ ] A permanent loading spinner
> Nothing cancels the first promise. Whichever `.then` runs last wins. An `ignore` flag set in cleanup (or `AbortController`) discards the stale response.

### Q: The counter shows 1 and then never changes. Why?

```jsx
useEffect(() => {
  const id = setInterval(() => setCount(count + 1), 1000)
  return () => clearInterval(id)
}, [])
```
- [ ] `setInterval` only fires once inside effects
- [ ] The cleanup clears the interval too early
- [x] The callback closed over `count` from the first render (0), so it sets 1 every second
- [ ] StrictMode stops the interval
> Stale closure. Use the updater `setCount(c => c + 1)`. Adding `count` to the dependencies also works but tears down and recreates the interval every second.

### Q: What is wrong here?

```jsx
useEffect(async () => {
  const res = await fetch(url)
  setData(await res.json())
}, [url])
```
- [ ] Nothing
- [ ] `await` is not allowed inside effects at all
- [x] An async function returns a promise, but React expects the effect to return nothing or a cleanup function
- [ ] `url` should not be a dependency
> React warns, and you have no way to return a cleanup, so the race condition cannot be handled. Declare an async function inside the effect and call it.

### Q: This effect runs after every single render. Why?

```jsx
const options = { roomId, serverUrl }
useEffect(() => {
  const conn = connect(options)
  return () => conn.disconnect()
}, [options])
```
- [ ] Effects with objects in their dependencies are always ignored
- [x] `options` is a new object on each render, so `Object.is` says it changed
- [ ] `connect` is missing from the dependencies
- [ ] Cleanup functions force a re-run
> Create the object inside the effect and depend on `[roomId, serverUrl]`, the primitives that actually matter.

### Q: A response comes back with HTTP 500. What does `fetch` do?
- [ ] Rejects the promise, so `.catch` runs
- [x] Resolves normally; you must check `res.ok` yourself
- [ ] Retries automatically
- [ ] Returns `null`
> `fetch` only rejects on network failure (or abort). 4xx and 5xx responses resolve with `res.ok === false`. Forgetting this check is a very common interview miss.

### Q: When does an effect's cleanup function run?
- [ ] Only when the component unmounts
- [ ] Immediately after setup
- [x] Before the effect re-runs with changed dependencies, and on unmount
- [ ] Only in StrictMode
> Each setup is paired with a cleanup. Dependencies change → clean up the old one, set up the new one. That pairing is what makes the `ignore` flag pattern work.

### Q: A reviewer sees `useEffect(() => { setTotal(price * qty) }, [price, qty])`. What should they suggest?
- [ ] Add `total` to the dependency array
- [ ] Switch to `useLayoutEffect` to avoid the flicker
- [x] Delete the state and the effect; write `const total = price * qty`
- [ ] Wrap `setTotal` in `useCallback`
> `total` is derived. Storing it means an extra render and a moment where `total` disagrees with `price` and `qty`.
