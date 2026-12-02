id: todo-list
title: Todo list
difficulty: Easy
time: 20
tags: lists, keys, forms, derived state
=== description ===
The single most-asked React exercise. If you can write this in 15 minutes without hesitating, you are in good shape for most screens.

**Requirements**

- A form with a text input `data-testid="new-todo"` and a submit button `data-testid="add"`.
  - Submitting (button click **or Enter**) adds the todo and clears the input.
  - Empty or whitespace-only input is ignored. Text is trimmed.
- Each todo renders as an `<li data-testid="todo-item">` containing:
  - a checkbox that toggles completed,
  - the text,
  - a button `data-testid="delete"` that removes it.
- A completed todo's `<li>` has the class `done`.
- An element `data-testid="remaining"` shows how many todos are **not** completed, as `"N left"`.
- Three filter buttons: `data-testid="filter-all"`, `"filter-active"`, `"filter-completed"`. They control which todos are shown. The remaining count is not affected by the filter.
- Two todos with identical text must behave independently.
=== starter ===
import { useState } from 'react'

export default function App() {
  return (
    <div>
      <h1>Todos</h1>
    </div>
  )
}
=== tests ===
const add = async (text) => {
  await user.type(screen.getByTestId('new-todo'), text)
  await user.click(screen.getByTestId('add'))
}
const items = () => screen.queryAllByTestId('todo-item')
const check = (li) => within(li).getByRole('checkbox')

test('adds a todo and clears the input', async () => {
  render(<App />)
  await add('Buy milk')
  expect(items()).toHaveLength(1)
  expect(items()[0]).toHaveTextContent('Buy milk')
  expect(screen.getByTestId('new-todo')).toHaveValue('')
})

test('pressing Enter adds a todo', async () => {
  render(<App />)
  await user.type(screen.getByTestId('new-todo'), 'Walk dog{Enter}')
  expect(items()).toHaveLength(1)
  expect(items()[0]).toHaveTextContent('Walk dog')
})

test('ignores empty and whitespace-only input', async () => {
  render(<App />)
  await user.click(screen.getByTestId('add'))
  await add('   ')
  expect(items()).toHaveLength(0)
})

test('toggles a todo and updates the remaining count', async () => {
  render(<App />)
  await add('A')
  await add('B')
  expect(screen.getByTestId('remaining')).toHaveTextContent('2 left')
  await user.click(check(items()[0]))
  expect(items()[0]).toHaveClass('done')
  expect(check(items()[0])).toBeChecked()
  expect(items()[1]).not.toHaveClass('done')
  expect(screen.getByTestId('remaining')).toHaveTextContent('1 left')
  await user.click(check(items()[0]))
  expect(items()[0]).not.toHaveClass('done')
  expect(screen.getByTestId('remaining')).toHaveTextContent('2 left')
})

test('deletes a todo', async () => {
  render(<App />)
  await add('A')
  await add('B')
  await user.click(within(items()[0]).getByTestId('delete'))
  expect(items()).toHaveLength(1)
  expect(items()[0]).toHaveTextContent('B')
})

test('filters by all / active / completed', async () => {
  render(<App />)
  await add('A')
  await add('B')
  await add('C')
  await user.click(check(items()[1]))
  await user.click(screen.getByTestId('filter-active'))
  expect(items().map((li) => li.textContent.trim().replace(/\W/g, '').slice(0, 1))).toEqual(['A', 'C'])
  await user.click(screen.getByTestId('filter-completed'))
  expect(items()).toHaveLength(1)
  expect(items()[0]).toHaveTextContent('B')
  expect(screen.getByTestId('remaining')).toHaveTextContent('2 left')
  await user.click(screen.getByTestId('filter-all'))
  expect(items()).toHaveLength(3)
})

test('todos with the same text are independent', async () => {
  render(<App />)
  await add('Same')
  await add('Same')
  await user.click(check(items()[0]))
  expect(items()[0]).toHaveClass('done')
  expect(items()[1]).not.toHaveClass('done')
  await user.click(within(items()[0]).getByTestId('delete'))
  expect(items()).toHaveLength(1)
  expect(items()[0]).not.toHaveClass('done')
})
=== solution ===
import { useState } from 'react'

export default function App() {
  const [todos, setTodos] = useState([])
  const [text, setText] = useState('')
  const [filter, setFilter] = useState('all')

  // Derived — not state.
  const remaining = todos.filter((t) => !t.done).length
  const visible = todos.filter((t) => (filter === 'active' ? !t.done : filter === 'completed' ? t.done : true))

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    setTodos((ts) => [...ts, { id: crypto.randomUUID(), text: trimmed, done: false }])
    setText('')
  }

  function toggle(id) {
    setTodos((ts) => ts.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
  }

  function remove(id) {
    setTodos((ts) => ts.filter((t) => t.id !== id))
  }

  return (
    <div>
      <h1>Todos</h1>
      <form onSubmit={handleSubmit}>
        <input data-testid="new-todo" value={text} onChange={(e) => setText(e.target.value)} placeholder="What needs doing?" />
        <button data-testid="add" type="submit">
          Add
        </button>
      </form>

      <ul>
        {visible.map((todo) => (
          <li key={todo.id} data-testid="todo-item" className={todo.done ? 'done' : ''}>
            <input type="checkbox" checked={todo.done} onChange={() => toggle(todo.id)} />
            {todo.text}
            <button data-testid="delete" type="button" onClick={() => remove(todo.id)}>
              x
            </button>
          </li>
        ))}
      </ul>

      <p data-testid="remaining">{remaining} left</p>
      <button data-testid="filter-all" onClick={() => setFilter('all')}>All</button>
      <button data-testid="filter-active" onClick={() => setFilter('active')}>Active</button>
      <button data-testid="filter-completed" onClick={() => setFilter('completed')}>Completed</button>
    </div>
  )
}
=== notes ===
**The shape to memorise**

- **Three pieces of state**: the list, the input text, the filter. `remaining` and `visible` are computed in render. If you wrote `useState` for either of those, delete it.
- **Ids, not indexes.** Generate an id when the todo is created (`crypto.randomUUID()`, `Date.now()`, or an incrementing counter in a ref). The id is the `key` and what `toggle`/`remove` receive. This is what makes the "same text" test pass.
- **`<form onSubmit>`** gives you Enter for free. A separate `onKeyDown` check for Enter is more code and misses the button.
- **Three immutable updates**: spread to add, `map` to toggle, `filter` to delete.

**Likely follow-ups**: persist to `localStorage` (lazy initialiser + one effect), edit in place (an `editingId` state), "clear completed" (`filter`), extract `TodoItem` and discuss `memo`.
