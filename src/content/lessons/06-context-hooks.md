id: context-hooks
title: Context and custom hooks
minutes: 12
=== body ===
## Context: passing data without threading props

Three steps: create, provide, read.

```jsx
import { createContext, useContext, useState } from 'react'

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('light')
  const toggle = () => setTheme(t => (t === 'light' ? 'dark' : 'light'))
  return <ThemeContext value={{ theme, toggle }}>{children}</ThemeContext>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>')
  return ctx
}

function ThemeButton() {
  const { theme, toggle } = useTheme()
  return <button onClick={toggle}>Theme: {theme}</button>
}
```

React 19 lets you render `<ThemeContext value={...}>` directly. Before 19 it was `<ThemeContext.Provider value={...}>`, which still works.

### The performance trap

**Every component that reads a context re-renders whenever the provider's `value` changes identity.** `value={{ theme, toggle }}` is a new object on every render of the provider, so every consumer re-renders every time, even when nothing changed.

Fixes, in the order you would mention them:

1. **Memoise the value**: `const value = useMemo(() => ({ theme, toggle }), [theme])` (the compiler does this for you).
2. **Split contexts** — one for state that changes, one for the dispatch/setters that never change. Components that only dispatch never re-render.
3. **Keep context for low-frequency, app-wide data**: theme, current user, locale. For high-frequency or large state, use a store (Zustand, Redux Toolkit) with selectors, or `useSyncExternalStore`.

Context is not a state manager; it is a transport. The state still lives in a `useState`/`useReducer` somewhere.

### Context + reducer: the standard "global state without a library" answer

```jsx
const TodosContext = createContext(null)
const TodosDispatchContext = createContext(null)

function TodosProvider({ children }) {
  const [todos, dispatch] = useReducer(todosReducer, [])
  return (
    <TodosContext value={todos}>
      <TodosDispatchContext value={dispatch}>{children}</TodosDispatchContext>
    </TodosContext>
  )
}
```

`dispatch` has a stable identity, so that context never triggers re-renders.

### Before reaching for context

Prop drilling through two or three levels is fine and more explicit. And **composition** often removes the need: instead of passing `user` through `Layout` → `Header` → `Avatar`, have the top level pass `<Avatar user={user} />` as a prop or child.

## Custom hooks: reusing stateful logic

A custom hook is just a function whose name starts with `use` and that calls other hooks. Each component that calls it gets its **own** independent state — hooks share logic, not data.

These five come up constantly. Be able to write each in under three minutes.

```jsx
function useToggle(initial = false) {
  const [on, setOn] = useState(initial)
  const toggle = useCallback(() => setOn(v => !v), [])
  return [on, toggle]
}
```

```jsx
function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)          // value changed again → cancel the pending update
  }, [value, delay])
  return debounced
}
```

```jsx
function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored !== null ? JSON.parse(stored) : initialValue
    } catch {
      return initialValue
    }
  })
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value))
  }, [key, value])
  return [value, setValue]
}
```

```jsx
function useFetch(url) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  useEffect(() => {
    let ignore = false
    setState(s => ({ ...s, loading: true, error: null }))
    fetch(url)
      .then(res => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then(data => { if (!ignore) setState({ data, error: null, loading: false }) })
      .catch(error => { if (!ignore) setState({ data: null, error, loading: false }) })
    return () => { ignore = true }
  }, [url])
  return state
}
```

```jsx
function useClickOutside(ref, onOutside) {
  useEffect(() => {
    function handle(e) {
      if (ref.current && !ref.current.contains(e.target)) onOutside()
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [ref, onOutside])
}
```

Notice that every effect above talks to something outside React (a timer, storage, the network, the document) and every one has a cleanup where one is possible. That is what a legitimate effect looks like.

## Rules of Hooks

1. Call hooks **only at the top level** of a component or custom hook — never inside conditions, loops, nested functions, or after an early return.
2. Call hooks **only from React functions** (components and custom hooks).

Why: React identifies each hook by its **call order**. If a hook is skipped on one render, every hook after it gets the wrong state.

```jsx
// ❌
if (!user) return null
const [draft, setDraft] = useState('')

// ✅
const [draft, setDraft] = useState('')
if (!user) return null
```

The one exception is React 19's `use`, which may be called conditionally — next lesson.

## Error boundaries

Rendering errors propagate up to the nearest error boundary. There is still **no hook** for this; a boundary is a class component (or the `react-error-boundary` package):

```jsx
class ErrorBoundary extends React.Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error, info) { logError(error, info) }
  render() {
    return this.state.error ? this.props.fallback : this.props.children
  }
}
```

Boundaries catch errors thrown **during render** (and in `use`). They do not catch errors in event handlers or in async code — handle those with `try/catch` and state.
=== quiz ===
### Q: Two different components each call `const [on, toggle] = useToggle()`. One of them toggles. What happens to the other?
- [ ] It toggles too — custom hooks share state
- [x] Nothing — each call has its own independent state
- [ ] It re-renders but keeps its value
- [ ] It depends on whether they share a parent
> A custom hook is a function call; the `useState` inside it belongs to whichever component called it. To share *state*, lift it up or put it in context.

### Q: A provider renders `<UserContext value={{ user, logout }}>`. The provider's parent re-renders often for unrelated reasons. What happens to components calling `useContext(UserContext)`?
- [ ] Nothing — `user` did not change
- [x] They all re-render each time, because `value` is a new object every render
- [ ] Only the ones wrapped in `memo` re-render
- [ ] React compares the object's fields and skips them
> Context compares `value` by identity. Memoise the value, or split state and actions into separate contexts. `memo` on a consumer does not help: context changes bypass it.

### Q: Why is this invalid?

```jsx
function Profile({ userId }) {
  if (!userId) return <p>Select a user</p>
  const [user, setUser] = useState(null)
  // ...
}
```
- [ ] `useState(null)` is not allowed
- [x] The hook is called after a conditional return, so the number of hooks can differ between renders
- [ ] Components cannot return early
- [ ] `userId` must be state
> React matches hooks to their state by call order. All hooks must run on every render, in the same order — put them above any early return.

### Q: In `useDebounce`, what does the effect's cleanup accomplish?
- [ ] It prevents a memory leak when the component unmounts, and nothing else
- [x] It cancels the pending timeout whenever `value` changes, so only the last value after a quiet period gets through
- [ ] It resets the debounced value to its initial value
- [ ] It makes the hook work in StrictMode only
> Each keystroke re-runs the effect: cleanup clears the previous timer, setup starts a new one. Only when typing pauses for `delay` ms does a timer survive to fire.

### Q: An `onClick` handler throws an error. Does the surrounding error boundary catch it?
- [ ] Yes, boundaries catch all errors below them
- [x] No — boundaries catch errors during rendering, not in event handlers or async callbacks
- [ ] Only in development
- [ ] Only if the handler is async
> For handlers and promises, use `try/catch` and put the error in state. (If you want the boundary to show, you can re-throw during render from that state.)

### Q: Which is the best fit for React context?
- [ ] The text of a search box that updates on every keystroke and is read by one sibling
- [x] The signed-in user and theme, read by many components across the tree
- [ ] A 10,000-row data grid's cell values
- [ ] The open/closed state of a single dropdown
> Context shines for low-frequency, widely-read values. Per-keystroke or very large state re-renders every consumer; keep it local, lift it one level, or use a store with selectors.
