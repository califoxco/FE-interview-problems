id: select-all
title: Select-all checkboxes
difficulty: Medium
time: 15
tags: derived state, Set, refs
=== description ===
A checklist with a "select all" checkbox, including the indeterminate (dash) state. Use the `ITEMS` array from the starter.

**Requirements**

- For each item render a checkbox with `data-testid="item-{name}"` (for example `item-Apples`).
- A checkbox with `data-testid="select-all"`:
  - **checked** when every item is selected,
  - **indeterminate** (`element.indeterminate === true`) when some but not all are selected,
  - unchecked and not indeterminate when none are selected.
- Clicking select-all: if everything is already selected, clear the selection; otherwise select everything.
- An element `data-testid="count"` shows `"N selected"`.

`indeterminate` is a DOM **property** with no HTML attribute, so there is no JSX prop for it — you need a ref.
=== starter ===
import { useState } from 'react'

const ITEMS = ['Apples', 'Bananas', 'Cherries', 'Dates']

export default function App() {
  return <div>{/* checkboxes */}</div>
}
=== tests ===
const all = () => screen.getByTestId('select-all')
const item = (name) => screen.getByTestId('item-' + name)

test('nothing selected initially', () => {
  render(<App />)
  expect(all().checked).toBe(false)
  expect(all().indeterminate).toBe(false)
  expect(item('Apples').checked).toBe(false)
  expect(screen.getByTestId('count')).toHaveTextContent('0 selected')
})

test('selecting some items makes select-all indeterminate', async () => {
  render(<App />)
  await user.click(item('Apples'))
  await user.click(item('Dates'))
  expect(item('Apples')).toBeChecked()
  expect(all().indeterminate).toBe(true)
  expect(all().checked).toBe(false)
  expect(screen.getByTestId('count')).toHaveTextContent('2 selected')
})

test('selecting every item checks select-all', async () => {
  render(<App />)
  for (const name of ['Apples', 'Bananas', 'Cherries', 'Dates']) await user.click(item(name))
  expect(all().checked).toBe(true)
  expect(all().indeterminate).toBe(false)
})

test('select-all selects everything, then clears everything', async () => {
  render(<App />)
  await user.click(all())
  for (const name of ['Apples', 'Bananas', 'Cherries', 'Dates']) expect(item(name)).toBeChecked()
  expect(screen.getByTestId('count')).toHaveTextContent('4 selected')
  await user.click(all())
  for (const name of ['Apples', 'Bananas', 'Cherries', 'Dates']) expect(item(name)).not.toBeChecked()
  expect(screen.getByTestId('count')).toHaveTextContent('0 selected')
})

test('from a partial selection, select-all selects everything', async () => {
  render(<App />)
  await user.click(item('Bananas'))
  await user.click(all())
  expect(screen.getByTestId('count')).toHaveTextContent('4 selected')
  expect(all().indeterminate).toBe(false)
})

test('deselecting one item after select-all goes back to indeterminate', async () => {
  render(<App />)
  await user.click(all())
  await user.click(item('Cherries'))
  expect(item('Cherries')).not.toBeChecked()
  expect(all().checked).toBe(false)
  expect(all().indeterminate).toBe(true)
})
=== solution ===
import { useState } from 'react'

const ITEMS = ['Apples', 'Bananas', 'Cherries', 'Dates']

export default function App() {
  const [selected, setSelected] = useState(() => new Set())

  const allSelected = selected.size === ITEMS.length
  const someSelected = selected.size > 0 && !allSelected

  function toggle(name) {
    setSelected((prev) => {
      const next = new Set(prev) // copy — never mutate the Set in state
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(ITEMS))
  }

  return (
    <div>
      <label>
        <input
          type="checkbox"
          data-testid="select-all"
          checked={allSelected}
          onChange={toggleAll}
          ref={(el) => {
            if (el) el.indeterminate = someSelected
          }}
        />
        Select all
      </label>
      <ul>
        {ITEMS.map((name) => (
          <li key={name}>
            <label>
              <input type="checkbox" data-testid={`item-${name}`} checked={selected.has(name)} onChange={() => toggle(name)} />
              {name}
            </label>
          </li>
        ))}
      </ul>
      <p data-testid="count">{selected.size} selected</p>
    </div>
  )
}
=== notes ===
**One source of truth**

The only state is the set of selected names. `allSelected`, `someSelected` and the count are derived. There is no `isAllChecked` state and no effect keeping it in sync with the items — that is exactly the bug factory to avoid.

**Sets in state** work well, with one rule: create a new `Set` for every update. `prev.add(x); return prev` keeps the same reference and React skips the render.

**The ref callback** runs on every render (it is a new function each time), so `indeterminate` always matches. The equivalent with `useRef` + `useEffect`:

```jsx
const ref = useRef(null)
useEffect(() => { ref.current.indeterminate = someSelected }, [someSelected])
```

Both are fine. This *is* a legitimate effect: it synchronises a DOM property React has no prop for.

Note the braces in the ref callback. In React 19 a ref callback's return value is treated as a cleanup function, so `ref={el => (el.indeterminate = x)}` — which implicitly returns a boolean — is a mistake.
