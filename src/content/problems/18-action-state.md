id: action-state
title: React 19: form action with useActionState
difficulty: Medium
time: 20
tags: React 19, useActionState, useFormStatus, form actions
=== description ===
The same job as the sign-up form, done the React 19 way: **no `useState`, no `onSubmit`, no `preventDefault`, no `onChange`**.

The starter contains a fake API, `subscribe(email)`. It resolves with `{ email }` after a short delay, and rejects with an `Error` whose message is `Invalid email` or `Already subscribed` (any address ending in `@taken.com` is taken).

**Requirements**

- A `<form>` whose `action` comes from **`useActionState`**.
- An **uncontrolled** input with `name="email"` and `data-testid="email"`.
- A submit button `data-testid="submit"`:
  - text `Subscribe`, enabled, when idle;
  - text `Subscribing...`, **disabled**, while the action is pending.
- If `subscribe` rejects: show the error's message in `data-testid="error"`.
- If it resolves: show `Subscribed: {email}` in `data-testid="success"`.
- Only one of error / success is shown at a time; a later result replaces an earlier one.

**Reminders**

- `const [state, formAction, isPending] = useActionState(actionFn, initialState)`
- `actionFn` receives `(previousState, formData)` and returns the next state.
- `formData.get('email')` reads the input by its `name`.
- Stretch goal: move the button into its own component and get the pending flag from `useFormStatus()` (imported from `react-dom`) instead of `isPending`.
=== starter ===
import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'

// Fake API — do not edit.
function subscribe(email) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!/^\S+@\S+\.\S+$/.test(email)) reject(new Error('Invalid email'))
      else if (email.endsWith('@taken.com')) reject(new Error('Already subscribed'))
      else resolve({ email })
    }, 250)
  })
}

export default function App() {
  return (
    <form>
      <input name="email" data-testid="email" placeholder="you@example.com" />
      <button data-testid="submit">Subscribe</button>
    </form>
  )
}
=== tests ===
const send = async (email) => {
  const input = screen.getByTestId('email')
  await user.clear(input)
  await user.type(input, email)
  await user.click(screen.getByTestId('submit'))
}

test('uses useActionState and a form action', () => {
  expect(source).toMatch(/useActionState\s*\(/)
  expect(source).toMatch(/action=\{/)
  expect(source).not.toMatch(/onSubmit/)
})

test('idle state: enabled Subscribe button, no messages', () => {
  render(<App />)
  expect(screen.getByTestId('submit')).toBeEnabled()
  expect(screen.getByTestId('submit')).toHaveTextContent('Subscribe')
  expect(screen.queryByTestId('error')).toBeNull()
  expect(screen.queryByTestId('success')).toBeNull()
})

test('shows a pending button, then the success message', async () => {
  render(<App />)
  await send('me@site.com')
  await waitFor(() => expect(screen.getByTestId('submit')).toBeDisabled())
  expect(screen.getByTestId('submit')).toHaveTextContent('Subscribing...')
  expect(await screen.findByTestId('success')).toHaveTextContent('Subscribed: me@site.com')
  expect(screen.getByTestId('submit')).toBeEnabled()
  expect(screen.getByTestId('submit')).toHaveTextContent('Subscribe')
  expect(screen.queryByTestId('error')).toBeNull()
})

test('shows the error message when the API rejects', async () => {
  render(<App />)
  await send('bob@taken.com')
  expect(await screen.findByTestId('error')).toHaveTextContent('Already subscribed')
  expect(screen.queryByTestId('success')).toBeNull()
  expect(screen.getByTestId('submit')).toBeEnabled()
})

test('shows Invalid email for a malformed address', async () => {
  render(<App />)
  await send('not-an-email')
  expect(await screen.findByTestId('error')).toHaveTextContent('Invalid email')
})

test('a later success replaces an earlier error', async () => {
  render(<App />)
  await send('bob@taken.com')
  await screen.findByTestId('error')
  await send('new@site.com')
  expect(await screen.findByTestId('success')).toHaveTextContent('Subscribed: new@site.com')
  expect(screen.queryByTestId('error')).toBeNull()
})
=== solution ===
import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'

// Fake API — do not edit.
function subscribe(email) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!/^\S+@\S+\.\S+$/.test(email)) reject(new Error('Invalid email'))
      else if (email.endsWith('@taken.com')) reject(new Error('Already subscribed'))
      else resolve({ email })
    }, 250)
  })
}

// (previousState, formData) => nextState
async function subscribeAction(previousState, formData) {
  const email = formData.get('email')
  try {
    const result = await subscribe(email)
    return { success: result.email, error: null }
  } catch (err) {
    return { success: null, error: err.message }
  }
}

// Must be rendered INSIDE the <form> to read its status.
function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button data-testid="submit" disabled={pending}>
      {pending ? 'Subscribing...' : 'Subscribe'}
    </button>
  )
}

export default function App() {
  const [state, formAction] = useActionState(subscribeAction, { success: null, error: null })

  return (
    <form action={formAction}>
      <input name="email" data-testid="email" placeholder="you@example.com" />
      <SubmitButton />
      {state.error && <p data-testid="error">{state.error}</p>}
      {state.success && <p data-testid="success">Subscribed: {state.success}</p>}
    </form>
  )
}
=== notes ===
**What React is doing for you**

Compare with the sign-up form: no `useState` for the field, no `isSubmitting` flag toggled in `try/finally`, no `e.preventDefault()`. The action is a plain async function `(previousState, formData) => nextState`; React runs it in a transition, tracks pending, and stores what it returns.

**Things people get wrong**

- **Argument order**: `(previousState, formData)`. With a bare `<form action={fn}>` (no `useActionState`) the function gets only `(formData)`.
- **Throwing from the action** sends the error to the nearest error boundary. For *expected* failures such as validation, **catch and return** an error state as above.
- **`useFormStatus` in the wrong place.** It reads the nearest *parent* `<form>`, so it must be called in a child component. Calling it in `App` here would always report `pending: false`. If you do not want a child component, use the third value: `const [state, formAction, isPending] = useActionState(...)`.
- **The input is cleared after the action completes**, including when you return an error state, because React resets uncontrolled fields. To keep what the user typed, return it in the state and use `defaultValue={state.email}`.
- **No `name`, no data.** `formData.get('email')` is `null` if the input has no `name` attribute.

**When would you still use the controlled `useState` form?** When you need per-keystroke behaviour: live validation, dependent fields, input masking. Form actions shine for submit-and-wait flows — and they are *the* pattern with Server Functions in Next.js, where `subscribeAction` would be marked `'use server'`.
