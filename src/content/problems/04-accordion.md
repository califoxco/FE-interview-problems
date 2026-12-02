id: accordion
title: Accordion
difficulty: Easy
time: 10
tags: lifting state, conditional rendering
=== description ===
Build an accordion from the `ITEMS` array in the starter. Do not change `ITEMS`.

**Requirements**

- For each item render a header `<button data-testid="header-{id}">` showing the title (for example `header-react`).
- When an item is open, render its content in an element with `data-testid="panel-{id}"`. When closed, the panel is **not in the DOM**.
- Initially every panel is closed.
- Clicking a header opens its panel and closes any other open panel — **only one open at a time**.
- Clicking the header of the open panel closes it.
- Each header button has `aria-expanded="true"` or `"false"` matching its state.
=== starter ===
import { useState } from 'react'

const ITEMS = [
  { id: 'react', title: 'What is React?', content: 'A library for building user interfaces from components.' },
  { id: 'state', title: 'What is state?', content: "A component's memory: data that changes over time and triggers a re-render." },
  { id: 'effect', title: 'What is an effect?', content: 'Code that synchronises a component with a system outside React.' },
]

export default function App() {
  return <div>{/* render the accordion */}</div>
}
=== tests ===
test('renders all headers, all panels closed', () => {
  render(<App />)
  for (const id of ['react', 'state', 'effect']) {
    expect(screen.getByTestId('header-' + id)).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByTestId('panel-' + id)).toBeNull()
  }
  expect(screen.getByTestId('header-state')).toHaveTextContent('What is state?')
})

test('opens a panel on click', async () => {
  render(<App />)
  await user.click(screen.getByTestId('header-state'))
  expect(screen.getByTestId('panel-state')).toHaveTextContent('memory')
  expect(screen.getByTestId('header-state')).toHaveAttribute('aria-expanded', 'true')
})

test('only one panel is open at a time', async () => {
  render(<App />)
  await user.click(screen.getByTestId('header-react'))
  await user.click(screen.getByTestId('header-effect'))
  expect(screen.queryByTestId('panel-react')).toBeNull()
  expect(screen.getByTestId('panel-effect')).toBeInTheDocument()
  expect(screen.getByTestId('header-react')).toHaveAttribute('aria-expanded', 'false')
})

test('clicking the open header closes it', async () => {
  render(<App />)
  await user.click(screen.getByTestId('header-react'))
  await user.click(screen.getByTestId('header-react'))
  expect(screen.queryByTestId('panel-react')).toBeNull()
  expect(screen.getByTestId('header-react')).toHaveAttribute('aria-expanded', 'false')
})
=== solution ===
import { useState } from 'react'

const ITEMS = [
  { id: 'react', title: 'What is React?', content: 'A library for building user interfaces from components.' },
  { id: 'state', title: 'What is state?', content: "A component's memory: data that changes over time and triggers a re-render." },
  { id: 'effect', title: 'What is an effect?', content: 'Code that synchronises a component with a system outside React.' },
]

export default function App() {
  const [openId, setOpenId] = useState(null)

  return (
    <div>
      {ITEMS.map((item) => {
        const isOpen = item.id === openId
        return (
          <section key={item.id}>
            <button data-testid={`header-${item.id}`} aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? null : item.id)}>
              {item.title}
            </button>
            {isOpen && <p data-testid={`panel-${item.id}`}>{item.content}</p>}
          </section>
        )
      })}
    </div>
  )
}
=== notes ===
**The design decision is the whole exercise**

One piece of state: `openId`. Not a boolean per item, not an array of booleans. "Only one open" then holds by construction — there is no code that enforces it, because the state cannot represent two open panels.

If each panel owned its own `isOpen` state, you would need the panels to coordinate, which means lifting state up anyway.

**Follow-up**: "allow multiple open" → the state becomes a `Set` of ids (or an array), toggled immutably: `new Set(prev)` then `add`/`delete`.
