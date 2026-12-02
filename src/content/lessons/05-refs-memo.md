id: refs-memo
title: Refs, memoisation and performance
minutes: 12
=== body ===
## `useRef`: a box React does not watch

```jsx
const ref = useRef(initialValue)   // { current: initialValue }, same object on every render
```

Two uses:

**1. Reaching a DOM node**

```jsx
function Search() {
  const inputRef = useRef(null)
  useEffect(() => { inputRef.current.focus() }, [])
  return <input ref={inputRef} />
}
```

Use it for focus, scroll, measuring, media playback — things with no declarative prop. Do not use it to change what React renders (text, classes, children).

**2. Remembering a value across renders without re-rendering**

```jsx
const timerId = useRef(null)
function start() { timerId.current = setInterval(tick, 1000) }
function stop()  { clearInterval(timerId.current) }
```

| | `useState` | `useRef` |
| --- | --- | --- |
| Changing it re-renders | yes | no |
| Value available | next render (snapshot) | immediately (`ref.current`) |
| Use for | anything shown on screen | timer ids, previous values, DOM nodes, "latest callback" |

Rule: do not read or write `ref.current` **during render** (it makes the output unpredictable). Handlers and effects only.

**Ref callbacks** are functions that receive the node — handy for lists, or for one-off DOM properties:

```jsx
<input type="checkbox" ref={el => { if (el) el.indeterminate = someSelected }} />
```

**Refs to your own components** — in React 19 `ref` is an ordinary prop:

```jsx
function MyInput({ ref, ...props }) {
  return <input ref={ref} {...props} />
}
```

Before 19 this needed `forwardRef((props, ref) => ...)`. You will still see it in existing code; it still works.

## Re-renders: what is actually slow?

A re-render is React calling your function and diffing the result. It is usually cheap. The **default** in an interview is: write the simple version, and say "I'd memoise this if profiling showed a problem". Reach for the tools below when you can name the cost.

### `useMemo` — cache a calculation

```jsx
const visible = useMemo(
  () => items.filter(i => i.name.includes(query)).sort(byName),
  [items, query]
)
```

Worth it when the calculation is measurably slow (thousands of items), or when the result is a dependency of an effect or a prop of a memoised child and needs a stable reference.

### `useCallback` — cache a function

```jsx
const handleDelete = useCallback(id => {
  setItems(items => items.filter(i => i.id !== id))
}, [])
```

`useCallback(fn, deps)` is `useMemo(() => fn, deps)`. On its own it makes **nothing** faster. It only matters when the function is (a) a prop of a `memo` component, or (b) a dependency of an effect.

### `memo` — skip re-rendering when props are unchanged

```jsx
const Row = memo(function Row({ item, onDelete }) {
  return <li>{item.name} <button onClick={() => onDelete(item.id)}>×</button></li>
})
```

`memo` shallow-compares props. It is defeated by any prop that is a new reference each render: inline objects (`style={{...}}`), inline arrow functions, arrays built in render. That is why `memo` and `useCallback` travel together.

```jsx
<Row item={item} onDelete={id => remove(id)} />   // ❌ new function every render → memo never skips
<Row item={item} onDelete={handleDelete} />       // ✅ with the useCallback above
```

### Cheaper fixes to mention first

- **Move state down** so fewer components re-render.
- **Pass children as props**: `<Layout><Expensive /></Layout>` — `Expensive` is created by the parent, so `Layout`'s own state changes do not re-render it.
- **Stable, correct keys** on lists.
- **Virtualise** very long lists (react-window) instead of memoising 10,000 rows.

## The React Compiler

React Compiler (stable since late 2025) is a build-time plugin that inserts memoisation automatically — in effect it writes `useMemo`, `useCallback` and `memo` for you. In a compiler-enabled codebase you mostly stop writing them by hand.

What that means for an interview:

- You still need to explain what memoisation is and when it helps; the questions have not gone away.
- The compiler only works on code that follows the Rules of React (pure render, no mutation of props/state). "Write pure components" matters more, not less.
- A good one-liner: *"With the compiler I would not hand-write this; without it, I would memoise here because this child is wrapped in memo."*

## Keeping the UI responsive: transitions and deferred values

For updates that are expensive to *render* (not to fetch), mark them as non-urgent so typing stays snappy:

```jsx
const [query, setQuery] = useState('')
const deferredQuery = useDeferredValue(query)       // lags behind during heavy renders
const results = useMemo(() => search(deferredQuery), [deferredQuery])

const [isPending, startTransition] = useTransition()
function selectTab(tab) {
  startTransition(() => setTab(tab))                // interruptible; isPending for a spinner
}
```

This is not debouncing: there is no fixed delay, React just lets urgent updates interrupt the slow render. For *network* requests you still debounce — see [Debounced search](#/practice/debounced-search).
=== quiz ===
### Q: What does this component display after three clicks?

```jsx
function Clicks() {
  const count = useRef(0)
  return <button onClick={() => { count.current += 1 }}>{count.current}</button>
}
```
- [ ] 3
- [x] 0
- [ ] 1
- [ ] It throws
> Mutating a ref does not trigger a render, so the button keeps showing the value from the only render there was. Anything shown on screen belongs in state.

### Q: `Child` is wrapped in `memo`. Which parent code lets it skip re-renders when the parent's unrelated state changes?
- [ ] `<Child onSave={() => save(id)} />`
- [ ] `<Child config={{ dense: true }} />`
- [x] `<Child onSave={handleSave} />` where `handleSave` comes from `useCallback` with stable dependencies
- [ ] `<Child items={items.filter(Boolean)} />`
> `memo` compares props with `Object.is`. Inline functions, object literals and freshly filtered arrays are new references every render, so the comparison always fails.

### Q: You wrap a handler in `useCallback`, but the child receiving it is not memoised and no effect depends on it. What did you gain?
- [ ] Fewer re-renders of the child
- [ ] A faster handler
- [x] Nothing — the child re-renders anyway, and you added a dependency array to maintain
- [ ] Protection against stale closures
> `useCallback` only preserves a reference. It pays off when something compares that reference: a `memo` child or a dependency array.

### Q: Which is the right tool for "store the interval id so a Stop button can clear it"?
- [ ] `useState`, so the UI updates when the id changes
- [x] `useRef`, because the id is not rendered and should not cause re-renders
- [ ] A module-level `let` variable
- [ ] `useMemo`
> The id is bookkeeping, not UI. A module-level variable would be shared by every instance of the component.

### Q: In React 19, how does a function component accept a ref from its parent?
- [ ] It must be wrapped in `forwardRef`
- [x] `ref` arrives as a normal prop: `function Input({ ref, ...props })`
- [ ] Through `useImperativeHandle` only
- [ ] Function components cannot receive refs
> React 19 made `ref` a regular prop for function components. `forwardRef` still works but is no longer needed and is slated for deprecation.

### Q: What is the most accurate statement about the React Compiler?
- [ ] It replaces the virtual DOM with direct DOM updates
- [x] It automatically memoises components and values at build time, for code that follows the Rules of React
- [ ] It removes the need for keys in lists
- [ ] It makes `useEffect` dependency arrays optional
> It is automatic `useMemo`/`useCallback`/`memo`. It does not change the rendering model, and it skips components that break the rules (for example by mutating props).
