id: state
title: State without bugs
minutes: 15
=== body ===
Most UI bugs are state-modelling bugs. The codebase you described — stacks of `useState` kept in sync by `useEffect` — is the classic symptom. The cure is a short list of rules.

## Rule 1: Store the minimum. Derive the rest during render.

If a value can be computed from props or other state, **it is not state**.

```jsx
// ❌ three pieces of state that can disagree with each other
const [todos, setTodos] = useState([])
const [remaining, setRemaining] = useState(0)
const [visibleTodos, setVisibleTodos] = useState([])
useEffect(() => { setRemaining(todos.filter(t => !t.done).length) }, [todos])
useEffect(() => { setVisibleTodos(todos.filter(matchesFilter)) }, [todos, filter])

// ✅ one source of truth; the rest are plain variables
const [todos, setTodos] = useState([])
const [filter, setFilter] = useState('all')
const remaining = todos.filter(t => !t.done).length
const visibleTodos = todos.filter(t => filter === 'all' || (filter === 'done') === t.done)
```

The first version renders twice per change, shows a stale frame in between, and breaks the moment someone forgets a dependency. The second cannot be out of sync because there is nothing to sync.

Things that are usually derived, not stored: filtered/sorted lists, counts and totals, "is the form valid", "is everything selected", the currently selected *object* (store the **id**, look the object up).

## Rule 2: Never mutate state

React compares by reference (`Object.is`). If you mutate and pass the same object back, React sees "nothing changed" and skips the render.

```jsx
// ❌
cart.items.push(item); setCart(cart)
// ✅
setCart({ ...cart, items: [...cart.items, item] })
```

## Rule 3: Use an updater when the next state depends on the previous

```jsx
setCount(c => c + 1)
setTodos(ts => ts.filter(t => t.id !== id))
```

Required inside timers, intervals, async callbacks and anywhere the same state is set twice in one handler. It is never wrong, so when in doubt, use it.

## Rule 4: Model status as one value, not several booleans

```jsx
// ❌ isLoading && isError can both be true; nothing prevents it
const [isLoading, setIsLoading] = useState(false)
const [isError, setIsError] = useState(false)
const [isSuccess, setIsSuccess] = useState(false)

// ✅ impossible states are impossible
const [status, setStatus] = useState('idle')  // 'idle' | 'loading' | 'success' | 'error'
```

## Rule 5: Put state where it is needed — no higher, no lower

- Two siblings need the same value → **lift it** to their closest common parent and pass it down, with a callback to change it.
- Only one component uses it → keep it local. State high in the tree re-renders everything below it on every change.

```jsx
function Accordion({ items }) {
  const [openId, setOpenId] = useState(null)       // lifted: only one panel may be open
  return items.map(item => (
    <Panel key={item.id} item={item} isOpen={openId === item.id}
           onToggle={() => setOpenId(openId === item.id ? null : item.id)} />
  ))
}
```

## Rule 6: Do not copy props into state

```jsx
// ❌ ignores every later change to `user.name`
function Profile({ user }) {
  const [name, setName] = useState(user.name)
```

`useState`'s argument is only read on the **first** render. Either use the prop directly, or — if you really want an editable draft that resets when the user changes — reset with a key:

```jsx
<ProfileForm key={user.id} user={user} />
```

## Rule 7: Expensive initial value? Pass a function

```jsx
const [todos, setTodos] = useState(() => JSON.parse(localStorage.getItem('todos')) ?? [])
```

`useState(expensive())` runs `expensive()` on every render and throws the result away. `useState(() => expensive())` runs it once.

## Rule 8: Adjust state in the handler that caused the change

"When the filter changes, go back to page 1" is not an effect. It is part of what the filter's `onChange` does:

```jsx
function handleFilterChange(e) {
  setQuery(e.target.value)
  setPage(1)                 // same event, same batch, one render
}
```

## `useReducer` when updates get tangled

When several fields change together, or the next state depends on the kind of action, a reducer keeps every transition in one pure function:

```jsx
function reducer(state, action) {
  switch (action.type) {
    case 'added':   return [...state, { id: action.id, text: action.text, done: false }]
    case 'toggled': return state.map(t => t.id === action.id ? { ...t, done: !t.done } : t)
    case 'deleted': return state.filter(t => t.id !== action.id)
    default: throw new Error('Unknown action ' + action.type)
  }
}
const [todos, dispatch] = useReducer(reducer, [])
dispatch({ type: 'added', id: crypto.randomUUID(), text })
```

In an interview: `useState` first; mention you would move to a reducer if the transitions multiplied.

## A 20-second design routine

Before typing a single line, say out loud:

1. **What is the minimal state?** (usually 1–3 values)
2. **What is derived from it?** (compute in render)
3. **What events change it?** (one handler each)

Interviewers hear seniority in that narration.
=== quiz ===
### Q: A component stores `items` and `selectedItem` (the whole object) in state. After editing an item's name in `items`, the detail pane still shows the old name. What is the best fix?
- [ ] Add a `useEffect` that updates `selectedItem` whenever `items` changes
- [x] Store `selectedId` and compute `items.find(i => i.id === selectedId)` during render
- [ ] Deep-clone `items` on every render
- [ ] Wrap the detail pane in `React.memo`
> `selectedItem` duplicated data that already lives in `items`, so the two drifted apart. Store the id; derive the object. The effect "works" but adds a render and a place to forget a dependency.

### Q: What is wrong with this?

```jsx
function EditName({ user }) {
  const [name, setName] = useState(user.name)
  return <input value={name} onChange={e => setName(e.target.value)} />
}
```
- [ ] Nothing — this is the standard pattern
- [ ] `useState` cannot take a prop as its initial value
- [x] If the parent passes a different `user`, the input keeps showing the old name
- [ ] The input is uncontrolled
> The initial value is used only on mount. When `user` changes, `name` does not. If a draft-that-resets is what you want, render `<EditName key={user.id} user={user} />`.

### Q: Which initialisation reads `localStorage` only once?
- [ ] `useState(JSON.parse(localStorage.getItem('k')))`
- [x] `useState(() => JSON.parse(localStorage.getItem('k')))`
- [ ] `useState(useMemo(() => JSON.parse(localStorage.getItem('k'))))`
- [ ] They all read it only once
> Without the arrow, the expression is evaluated on every render and ignored after the first. The lazy initialiser function is only called on mount.

### Q: The filter input changes, and the page number should reset to 1. Where does `setPage(1)` belong?
- [ ] In `useEffect(() => setPage(1), [filter])`
- [x] In the filter's `onChange` handler, next to `setFilter`
- [ ] In a `useMemo` that depends on `filter`
- [ ] In the render body, guarded by an `if`
> The reset is caused by a user event, so it goes in that event's handler. Both updates batch into one render. The effect version renders once with the wrong page first.

### Q: After this handler runs, what is on screen?

```jsx
const [user, setUser] = useState({ name: 'Ann', age: 30 })
function birthday() {
  user.age += 1
  setUser(user)
}
```
- [ ] Age 31
- [x] Age 30 — React bails out because the reference is the same
- [ ] An error about mutating state
- [ ] Age 32 in StrictMode
> `Object.is(oldUser, newUser)` is true, so React skips the render. The object *was* mutated, so the next unrelated render will suddenly show 31 — the kind of bug that is miserable to trace.

### Q: You have `isLoading`, `isError` and `data` as three separate `useState`s. What is the main risk?
- [ ] Three state hooks are slower than one
- [x] They can represent impossible combinations, such as loading and error both true
- [ ] React cannot batch three updates
- [ ] Booleans cannot be used in dependency arrays
> Every setter has to remember to reset the others. A single `status` string (or a reducer) makes invalid combinations unrepresentable.
