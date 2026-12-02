id: mental-model
title: The mental model
minutes: 12
=== body ===
Almost every "weird" React bug — and almost every tricky interview question — comes from one of five ideas. If these are solid, the rest is syntax.

## 1. A component is a function that runs on every render

Calling `setState` does not change a variable. It asks React to **call your function again** with a new value. Everything inside the function body — variables, handlers, JSX — is recreated on each render.

```jsx
function Counter() {
  const [count, setCount] = useState(0)   // React hands you this render's value
  const doubled = count * 2               // recomputed every render: this is fine and normal
  return <button onClick={() => setCount(count + 1)}>{doubled}</button>
}
```

A render happens when: the component's state changes, its parent re-renders, or a context it reads changes. **Props changing is not a trigger by itself** — props change *because* the parent re-rendered.

## 2. State is a snapshot

Within one render, a state variable never changes. `setCount` schedules the *next* render; it does not mutate `count` in the current one.

```jsx
function handleClick() {
  setCount(count + 1)   // count is 0 in this render → "set to 1"
  setCount(count + 1)   // count is still 0          → "set to 1"
  console.log(count)    // 0
}
```

After this click, count is **1**, not 2. When the next value depends on the previous one, pass an **updater function**; React queues them and feeds each the latest value:

```jsx
setCount(c => c + 1)
setCount(c => c + 1)   // count becomes 2
```

The same snapshot rule explains stale closures: a `setTimeout` or `setInterval` callback created in render N sees render N's values forever.

## 3. Updates are batched

React waits until your event handler finishes, then re-renders **once** for all the `setState` calls in it. Since React 18 this is true everywhere — in timeouts, promises and native handlers too.

```jsx
function onSubmit() {
  setLoading(false)
  setData(result)
  setError(null)      // one render, not three
}
```

## 4. Render must be pure; side effects go elsewhere

During render: compute JSX from props and state. Nothing else. No fetching, no subscriptions, no mutating things outside the function, no `setState`.

| Where | What belongs there |
| --- | --- |
| Render body | Calculating values and JSX |
| Event handlers | Anything caused by a user action: updating state, POSTing, navigating |
| `useEffect` | Synchronising with something *outside* React because the component is on screen |

`<StrictMode>` enforces this in development by rendering components **twice** and running each effect **setup → cleanup → setup** on mount. If your code breaks under that, it had a bug already. Interview sandboxes usually have StrictMode on — this one does too.

## 5. Identity: keys and position

React decides whether a component is "the same one as last time" by its **position in the tree and its key**. Same position and type → state is kept. Different key → the old one is destroyed and a fresh one is mounted.

```jsx
{items.map(item => <Row key={item.id} item={item} />)}
```

- Keys must be stable and unique among siblings. Use ids from your data.
- **Index as key** breaks as soon as the list is reordered, filtered or has items removed from the middle: state and DOM (input text, focus) stay with the *position*, not the item.
- Never `key={Math.random()}` — every render remounts everything.
- You can use this on purpose: `<ProfileForm key={userId} />` resets all of the form's state when the user changes. No effect needed.

## The render → commit cycle in one breath

1. **Trigger** — a `setState` (or the initial render).
2. **Render** — React calls your components and diffs the result against last time. No DOM is touched.
3. **Commit** — React applies the minimal DOM changes.
4. Refs are attached, `useLayoutEffect` runs, the browser paints, then `useEffect` runs.

When an interviewer asks "why did this log the old value" or "why does this render twice", the answer is in this page.
=== quiz ===
### Q: What does the button show after one click?

```jsx
const [n, setN] = useState(0)
function onClick() {
  setN(n + 5)
  setN(n => n + 1)
  setN(n + 2)
}
return <button onClick={onClick}>{n}</button>
```
- [ ] 8
- [ ] 6
- [x] 2
- [ ] 3
> The queue is: "replace with 5", "previous + 1" (6), "replace with 0 + 2". The last one replaces whatever came before, so the result is 2. `n` is 0 for the whole handler.

### Q: Which of these does **not** cause a component to re-render?
- [ ] Its parent re-renders
- [ ] A context it reads with `useContext` gets a new value
- [x] A `useRef` value it holds is mutated (`ref.current = 5`)
- [ ] Its own `setState` is called with a new value
> Refs are a mutable box React does not watch. Changing `.current` never schedules a render — which is exactly why you use a ref for values the UI does not display.

### Q: What is logged when the user clicks at a moment when `count` is 3?

```jsx
function onClick() {
  setCount(count + 1)
  setTimeout(() => console.log(count), 1000)
}
```
- [ ] 4
- [x] 3
- [ ] undefined
- [ ] It depends on how fast the re-render is
> The timeout callback closed over this render's `count`. State is a snapshot: that render's `count` is 3 forever, no matter how many renders happen during the second.

### Q: A list of rows, each containing an uncontrolled `<input>`, is rendered with `key={index}`. The user types in the first row's input, then deletes the first row. What happens?
- [ ] The typed text disappears along with the row
- [x] The typed text now appears in what was the second row
- [ ] React throws a duplicate key error
- [ ] All inputs are cleared
> With index keys, "key 0" still exists after the deletion — it is just a different item now. React keeps the DOM node and component state for key 0 and removes the *last* one instead. Use a stable id.

### Q: In development with `<StrictMode>`, a component logs inside `useEffect(() => { console.log('effect') }, [])`. How many times is "effect" logged on mount?
- [ ] Once
- [x] Twice
- [ ] Three times
- [ ] It never logs in development
> StrictMode runs setup → cleanup → setup on mount to surface effects with missing cleanup. Production runs it once. The right response is to write a cleanup, not to remove StrictMode or add a "didRun" ref.

### Q: A handler calls `setA(1); setB(2); setC(3)` after an `await fetch(...)`. How many re-renders happen in React 18 and 19?
- [ ] Three — batching only works inside React event handlers
- [x] One — automatic batching applies everywhere
- [ ] Zero until the next user event
- [ ] Two
> Before React 18, updates outside React event handlers were not batched. Since 18 (with `createRoot`) they are batched in promises, timeouts and native handlers too.
