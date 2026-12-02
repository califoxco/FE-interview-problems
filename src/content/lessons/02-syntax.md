id: syntax
title: Syntax you must type from memory
minutes: 15
=== body ===
This is the page to re-read on the morning of the interview. None of it is hard; all of it is embarrassing to fumble in front of someone. After reading, do [Counter](#/practice/counter) and [Todo list](#/practice/todo-list) without looking back here.

## The skeleton

```jsx
import { useState } from 'react'

export default function App() {
  const [value, setValue] = useState('')

  function handleChange(e) {
    setValue(e.target.value)
  }

  return (
    <div className="app">
      <input value={value} onChange={handleChange} />
    </div>
  )
}
```

JSX rules that trip people after a long break: one root element (use `<>...</>`), `className` not `class`, `htmlFor` not `for`, every tag closed (`<input />`), camelCase events (`onClick`, `onChange`, `onSubmit`, `onKeyDown`, `onMouseEnter`), style is an object (`style={{ color: 'red' }}`).

## Event handlers: pass a function, do not call it

```jsx
<button onClick={handleClick}>          // ✅ reference
<button onClick={() => remove(id)}>     // ✅ arrow, when you need arguments
<button onClick={remove(id)}>           // ❌ runs during render → usually an infinite loop
```

## Controlled inputs

```jsx
<input type="text"     value={text}    onChange={e => setText(e.target.value)} />
<input type="number"   value={qty}     onChange={e => setQty(Number(e.target.value))} />
<input type="checkbox" checked={done}  onChange={e => setDone(e.target.checked)} />
<select value={city} onChange={e => setCity(e.target.value)}>
  <option value="sf">San Francisco</option>
</select>
<textarea value={bio} onChange={e => setBio(e.target.value)} />
```

`e.target.value` is **always a string**, even for `type="number"`. Checkboxes use `checked`, not `value`.

One handler for many fields — give each input a `name`:

```jsx
const [form, setForm] = useState({ email: '', password: '' })

function handleChange(e) {
  const { name, value } = e.target
  setForm(f => ({ ...f, [name]: value }))
}

<input name="email" value={form.email} onChange={handleChange} />
```

## Forms

Wrap inputs in a `<form>` and handle `onSubmit` — that gives you Enter-to-submit for free. Forgetting `preventDefault` reloads the page.

```jsx
function handleSubmit(e) {
  e.preventDefault()
  if (!text.trim()) return
  onAdd(text.trim())
  setText('')
}

<form onSubmit={handleSubmit}>
  <input value={text} onChange={e => setText(e.target.value)} />
  <button type="submit">Add</button>
</form>
```

A `<button>` inside a form is `type="submit"` by default. Give non-submitting buttons `type="button"`.

## Conditional rendering

```jsx
{isLoading && <Spinner />}
{error ? <ErrorMessage error={error} /> : <List items={items} />}
{items.length > 0 && <List items={items} />}   // ✅
{items.length && <List items={items} />}       // ❌ renders "0" when empty
```

`false`, `null`, `undefined` and `true` render nothing. **`0` and `NaN` render as text.** Early returns are often cleanest:

```jsx
if (isLoading) return <p>Loading...</p>
if (error) return <p>{error.message}</p>
return <List items={items} />
```

## Lists

```jsx
<ul>
  {todos.map(todo => (
    <li key={todo.id} className={todo.done ? 'done' : ''}>
      {todo.text}
    </li>
  ))}
</ul>
```

Arrow with `( )` returns the JSX. Arrow with `{ }` needs an explicit `return` — forgetting it renders nothing and is the most common "why is my list empty" bug.

## Props and children

```jsx
function Card({ title, children, onClose, variant = 'default' }) {
  return (
    <section className={`card card-${variant}`}>
      <h2>{title}</h2>
      {children}
      <button onClick={onClose}>×</button>
    </section>
  )
}

<Card title="Hi" onClose={() => setOpen(false)}>
  <p>Body</p>
</Card>
```

Data flows down through props; changes flow up through callback props. Spread with `{...props}` when forwarding.

## Immutable updates — the six you will type

```jsx
setItems([...items, newItem])                                       // add
setItems(items.filter(i => i.id !== id))                            // remove
setItems(items.map(i => i.id === id ? { ...i, done: !i.done } : i)) // update one
setUser({ ...user, name })                                          // object field
setUser({ ...user, address: { ...user.address, city } })            // nested field
setItems([...items].sort((a, b) => a.price - b.price))              // sort a COPY
```

`sort`, `reverse`, `push`, `splice` mutate. `map`, `filter`, `slice`, `concat`, spread, and the newer `toSorted` / `toReversed` / `with` return new arrays.

## JavaScript you will reach for

```jsx
const total = items.reduce((sum, i) => sum + i.price * i.qty, 0)
const byId = Object.fromEntries(users.map(u => [u.id, u]))
const names = [...new Set(users.map(u => u.city))]            // unique
const found = users.find(u => u.id === id)                    // item or undefined
const has = users.some(u => u.admin)                          // boolean
const sorted = [...users].sort((a, b) => a.name.localeCompare(b.name))
const id = crypto.randomUUID()                                // or Date.now(), or a counter
const name = user?.profile?.name ?? 'Anonymous'
const q = query.trim().toLowerCase()
const matches = users.filter(u => u.name.toLowerCase().includes(q))
```

## Fetch, the short version

```jsx
const res = await fetch('/api/users')
if (!res.ok) throw new Error(`HTTP ${res.status}`)   // fetch does NOT reject on 404/500
const data = await res.json()
```

The full loading/error/cleanup pattern is in lesson 4.
=== quiz ===
### Q: What does this render when `items` is an empty array?

```jsx
<div>{items.length && <List items={items} />}</div>
```
- [ ] Nothing
- [x] The text `0`
- [ ] An empty `List`
- [ ] It throws
> `0 && anything` evaluates to `0`, and React renders numbers. Write `items.length > 0 &&` or use a ternary.

### Q: Which line correctly toggles `done` on the todo with a matching id?
- [ ] `todos.find(t => t.id === id).done = true; setTodos(todos)`
- [x] `setTodos(todos.map(t => t.id === id ? { ...t, done: !t.done } : t))`
- [ ] `setTodos(todos.forEach(t => { if (t.id === id) t.done = !t.done }))`
- [ ] `setTodos([...todos, { id, done: true }])`
> The first mutates and passes the same array reference, so React sees no change and skips the render. `forEach` returns `undefined`. `map` with a spread creates a new array and a new object only for the changed item.

### Q: Why does this component re-render forever?

```jsx
<button onClick={setCount(count + 1)}>Add</button>
```
- [ ] `setCount` needs an updater function
- [ ] Buttons need `type="button"`
- [x] `setCount(...)` is called during render instead of being passed as a handler
- [ ] `count` is missing from a dependency array
> `onClick={fn()}` calls the function while rendering. That sets state, which renders again, which sets state… Pass `() => setCount(count + 1)`.

### Q: With `<input type="number" value={age} onChange={e => setAge(e.target.value)} />`, the user types `42`. What is `typeof age`?
- [ ] `"number"`
- [x] `"string"`
- [ ] `"object"`
- [ ] `"undefined"`
> DOM input values are always strings. Convert with `Number(e.target.value)` (or `e.target.valueAsNumber`) — otherwise `age + 1` gives `"421"`.

### Q: This list renders nothing. Why?

```jsx
<ul>
  {users.map(user => {
    <li key={user.id}>{user.name}</li>
  })}
</ul>
```
- [ ] `key` must be on the `ul`
- [x] The arrow function has a block body with no `return`
- [ ] `map` cannot be used inside JSX
- [ ] `user.name` must be wrapped in a string
> Curly braces make a block body, so the callback returns `undefined` for every item. Use parentheses, or add `return`.

### Q: A form has `onSubmit={handleSubmit}` and the page reloads every time the user presses Enter. What is missing?
- [ ] `type="submit"` on the button
- [ ] `onKeyDown` on the input
- [x] `e.preventDefault()` in `handleSubmit`
- [ ] `return false` at the end of the component
> The browser's default submit behaviour is a full navigation. `preventDefault()` stops it. (With React 19's `<form action={fn}>` React does this for you — see lesson 7.)

### Q: Which call does **not** mutate the original array?
- [ ] `arr.sort()`
- [ ] `arr.splice(0, 1)`
- [ ] `arr.reverse()`
- [x] `arr.toSorted()`
> `toSorted`, `toReversed`, `toSpliced` and `with` are the non-mutating versions (ES2023). In an interview `[...arr].sort()` is equally fine and works everywhere.
