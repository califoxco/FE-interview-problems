id: optimistic
title: React 19: optimistic messages with useOptimistic
difficulty: Medium
time: 20
tags: React 19, useOptimistic, form actions
=== description ===
A chat box where a sent message appears **instantly**, marked as sending, and is confirmed (or rolled back) when the server answers.

The starter contains a fake API, `sendMessage(text)`. It resolves with `{ id, text }` after a short delay. If the text contains the word `fail`, it rejects with `Error('Failed to send')`.

**Requirements**

- A `<form>` with an input `name="text"` / `data-testid="input"` and a button `data-testid="send"`. Use a **form action**.
- Use **`useOptimistic`**.
- Each message renders as `<li data-testid="message">` containing its text.
- Immediately on submit — before the API answers — the new message is in the list and contains an element `data-testid="sending"`.
- When the API resolves, the message stays and the `sending` marker disappears.
- When the API rejects, the optimistic message **disappears** and the error's message is shown in `data-testid="error"`. Earlier confirmed messages stay.
- A new submit clears a previous error.
- Blank messages are ignored.

**Reminders**

- `const [optimisticList, addOptimistic] = useOptimistic(realList, (current, newItem) => nextList)`
- Render the optimistic list. Call `addOptimistic(...)` inside the action, then `await` the API, then update the real state.
=== starter ===
import { useOptimistic, useState } from 'react'

// Fake API — do not edit.
let nextId = 1
function sendMessage(text) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (/fail/i.test(text)) reject(new Error('Failed to send'))
      else resolve({ id: nextId++, text })
    }, 300)
  })
}

export default function App() {
  const [messages, setMessages] = useState([])

  return (
    <div>
      <ul>
        {messages.map((m) => (
          <li key={m.id} data-testid="message">
            {m.text}
          </li>
        ))}
      </ul>
      <form>
        <input name="text" data-testid="input" placeholder="Say something (include 'fail' to simulate an error)" />
        <button data-testid="send">Send</button>
      </form>
    </div>
  )
}
=== tests ===
const send = async (text) => {
  await user.clear(screen.getByTestId('input'))
  await user.type(screen.getByTestId('input'), text)
  await user.click(screen.getByTestId('send'))
}
const texts = () => screen.queryAllByTestId('message').map((li) => li.textContent)

test('uses useOptimistic', () => {
  expect(source).toMatch(/useOptimistic\s*\(/)
})

test('shows the message immediately as sending, then confirms it', async () => {
  render(<App />)
  await send('Hello')
  const pending = await screen.findByTestId('sending', {}, { timeout: 200 })
  expect(pending.closest('[data-testid="message"]')).toHaveTextContent('Hello')
  await waitFor(() => expect(screen.queryByTestId('sending')).toBeNull())
  expect(screen.getAllByTestId('message')).toHaveLength(1)
  expect(screen.getByTestId('message')).toHaveTextContent('Hello')
})

test('keeps messages in order', async () => {
  render(<App />)
  await send('one')
  await waitFor(() => expect(screen.queryByTestId('sending')).toBeNull())
  await send('two')
  await waitFor(() => expect(screen.queryByTestId('sending')).toBeNull())
  expect(texts()).toHaveLength(2)
  expect(texts()[0]).toContain('one')
  expect(texts()[1]).toContain('two')
})

test('rolls back and shows an error when sending fails', async () => {
  render(<App />)
  await send('ok')
  await waitFor(() => expect(screen.queryByTestId('sending')).toBeNull())
  await send('this will fail')
  await screen.findByTestId('sending', {}, { timeout: 200 })
  expect(screen.getAllByTestId('message')).toHaveLength(2)
  expect(await screen.findByTestId('error')).toHaveTextContent('Failed to send')
  await waitFor(() => expect(screen.getAllByTestId('message')).toHaveLength(1))
  expect(texts()[0]).toContain('ok')
})

test('a new submit clears the previous error', async () => {
  render(<App />)
  await send('fail please')
  await screen.findByTestId('error')
  await waitFor(() => expect(screen.queryByTestId('sending')).toBeNull())
  await send('second try')
  await waitFor(() => expect(screen.queryByTestId('error')).toBeNull())
  await waitFor(() => expect(screen.queryByTestId('sending')).toBeNull())
  expect(texts()).toHaveLength(1)
})

test('ignores blank messages', async () => {
  render(<App />)
  await send('   ')
  await sleep(100)
  expect(screen.queryAllByTestId('message')).toHaveLength(0)
})
=== solution ===
import { useOptimistic, useState } from 'react'

// Fake API — do not edit.
let nextId = 1
function sendMessage(text) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (/fail/i.test(text)) reject(new Error('Failed to send'))
      else resolve({ id: nextId++, text })
    }, 300)
  })
}

export default function App() {
  const [messages, setMessages] = useState([])
  const [error, setError] = useState(null)

  // While an action is running, show `messages` plus whatever was added optimistically.
  const [optimisticMessages, addOptimistic] = useOptimistic(messages, (current, text) => [
    ...current,
    { id: `pending-${current.length}`, text, sending: true },
  ])

  async function sendAction(formData) {
    const text = formData.get('text').trim()
    if (!text) return

    setError(null)
    addOptimistic(text) // 1. show it now
    try {
      const saved = await sendMessage(text) // 2. real request
      setMessages((m) => [...m, saved]) // 3. real state catches up
    } catch (err) {
      setError(err.message) // real state unchanged → the optimistic item vanishes
    }
  }

  return (
    <div>
      <ul>
        {optimisticMessages.map((m) => (
          <li key={m.id} data-testid="message">
            {m.text} {m.sending && <small data-testid="sending">(sending...)</small>}
          </li>
        ))}
      </ul>
      {error && <p data-testid="error">{error}</p>}
      <form action={sendAction}>
        <input name="text" data-testid="input" placeholder="Say something (include 'fail' to simulate an error)" />
        <button data-testid="send">Send</button>
      </form>
    </div>
  )
}
=== notes ===
**The model**

- `messages` is the truth (what the server confirmed).
- `optimisticMessages` is "the truth, plus whatever is in flight". You render this one.
- Optimistic additions exist **only while the action is running**. When `sendAction` finishes, React throws them away and renders from `messages` again.

So success and failure need no special handling:

- **Success**: you appended the saved message to `messages` before the action ended → it is simply there, now without the `sending` flag.
- **Failure**: you did not touch `messages` → the item is gone. Rollback is automatic.

**Rules**

- Call `addOptimistic` **inside an Action** — a function passed to `<form action>` or to `startTransition`. Calling it from a plain `onClick` logs a warning and the optimistic state flashes away.
- The reducer `(current, optimisticValue) => next` must be pure, like any reducer.
- Catch expected errors in the action. An uncaught throw goes to the error boundary.

**Before React 19** this was: push a temp item into state, keep its temp id, on success replace it by id, on failure filter it out — plus all the edge cases when several are in flight. That bookkeeping is what `useOptimistic` deletes.

**Typical uses**: like buttons, toggles, adding to a list, drag-and-drop reordering, inline renames.
