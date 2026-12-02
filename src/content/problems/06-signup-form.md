id: signup-form
title: Sign-up form with validation
difficulty: Medium
time: 20
tags: controlled forms, validation, derived state
=== description ===
A controlled form with validation — the classic `useState` way. (You will do the React 19 form-action way in a later problem.)

**Requirements**

- Inputs: `data-testid="email"`, `data-testid="password"` (type password), `data-testid="confirm"` (type password), and a submit button `data-testid="submit"`, all inside a `<form>`.
- Validation rules:
  - email must look like `something@something.something` → otherwise show `data-testid="error-email"` with text `Enter a valid email`
  - password must be at least 8 characters → `data-testid="error-password"`, text `Password must be at least 8 characters`
  - confirm must equal password → `data-testid="error-confirm"`, text `Passwords do not match`
- **No errors are shown before the first submit attempt.**
- After a failed submit attempt, errors **update live as the user types** — fixing a field removes its error without submitting again.
- An error element exists in the DOM only while that field is invalid.
- On a valid submit, replace the form with `data-testid="success"` showing `Welcome, {email}!`.

A simple email check is enough: `/^\S+@\S+\.\S+$/`.
=== starter ===
import { useState } from 'react'

export default function App() {
  return (
    <form>
      <h1>Sign up</h1>
    </form>
  )
}
=== tests ===
const fill = async (id, value) => {
  const el = screen.getByTestId(id)
  await user.clear(el)
  if (value) await user.type(el, value)
}
const submit = () => user.click(screen.getByTestId('submit'))

test('shows no errors before submitting', async () => {
  render(<App />)
  await fill('email', 'nope')
  expect(screen.queryByTestId('error-email')).toBeNull()
  expect(screen.queryByTestId('error-password')).toBeNull()
  expect(screen.queryByTestId('error-confirm')).toBeNull()
})

test('shows all relevant errors on an invalid submit', async () => {
  render(<App />)
  await fill('email', 'nope')
  await fill('password', 'short')
  await fill('confirm', 'different')
  await submit()
  expect(screen.getByTestId('error-email')).toHaveTextContent('Enter a valid email')
  expect(screen.getByTestId('error-password')).toHaveTextContent('Password must be at least 8 characters')
  expect(screen.getByTestId('error-confirm')).toHaveTextContent('Passwords do not match')
  expect(screen.queryByTestId('success')).toBeNull()
})

test('only invalid fields show an error', async () => {
  render(<App />)
  await fill('email', 'a@b.co')
  await fill('password', 'longenough')
  await fill('confirm', 'longenougX')
  await submit()
  expect(screen.queryByTestId('error-email')).toBeNull()
  expect(screen.queryByTestId('error-password')).toBeNull()
  expect(screen.getByTestId('error-confirm')).toBeInTheDocument()
})

test('errors update live after a failed submit', async () => {
  render(<App />)
  await submit()
  expect(screen.getByTestId('error-email')).toBeInTheDocument()
  await fill('email', 'me@site.com')
  expect(screen.queryByTestId('error-email')).toBeNull()
  expect(screen.getByTestId('error-password')).toBeInTheDocument()
  await fill('password', '12345678')
  expect(screen.queryByTestId('error-password')).toBeNull()
  expect(screen.getByTestId('error-confirm')).toBeInTheDocument()
})

test('valid submit shows the welcome message', async () => {
  render(<App />)
  await fill('email', 'me@site.com')
  await fill('password', 'supersecret')
  await fill('confirm', 'supersecret')
  await submit()
  expect(screen.getByTestId('success')).toHaveTextContent('Welcome, me@site.com!')
  expect(screen.queryByTestId('submit')).toBeNull()
})

test('submitting with Enter works', async () => {
  render(<App />)
  await fill('email', 'me@site.com')
  await fill('password', 'supersecret')
  await user.type(screen.getByTestId('confirm'), 'supersecret{Enter}')
  expect(screen.getByTestId('success')).toBeInTheDocument()
})
=== solution ===
import { useState } from 'react'

function validate({ email, password, confirm }) {
  const errors = {}
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Enter a valid email'
  if (password.length < 8) errors.password = 'Password must be at least 8 characters'
  if (confirm !== password) errors.confirm = 'Passwords do not match'
  return errors
}

export default function App() {
  const [form, setForm] = useState({ email: '', password: '', confirm: '' })
  const [attempted, setAttempted] = useState(false)
  const [done, setDone] = useState(false)

  // Derived: errors are a pure function of the form values.
  const errors = attempted ? validate(form) : {}

  function handleChange(e) {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    setAttempted(true)
    if (Object.keys(validate(form)).length === 0) setDone(true)
  }

  if (done) return <p data-testid="success">Welcome, {form.email}!</p>

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h1>Sign up</h1>
      <div>
        <input data-testid="email" name="email" placeholder="Email" value={form.email} onChange={handleChange} />
        {errors.email && <span data-testid="error-email">{errors.email}</span>}
      </div>
      <div>
        <input data-testid="password" name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} />
        {errors.password && <span data-testid="error-password">{errors.password}</span>}
      </div>
      <div>
        <input data-testid="confirm" name="confirm" type="password" placeholder="Confirm password" value={form.confirm} onChange={handleChange} />
        {errors.confirm && <span data-testid="error-confirm">{errors.confirm}</span>}
      </div>
      <button data-testid="submit" type="submit">
        Create account
      </button>
    </form>
  )
}
=== notes ===
**The key insight: errors are not state**

The tempting version stores `errors` in `useState` and sets it on submit. Then "update live as the user types" forces you to re-validate in every `onChange` or — worse — in a `useEffect` on `form`. That is the stacked-effect pattern.

Instead: `errors` is a pure function of the form values. The only extra *state* is the boolean "has the user tried to submit yet". Everything else falls out of render.

Other details worth noticing:

- One `handleChange` using `name` and a computed key, instead of three handlers.
- In `handleSubmit`, call `validate(form)` directly — do not read `errors`, which reflects the previous render's `attempted`.
- `noValidate` turns off the browser's own validation bubbles so yours are the ones shown.

**Follow-ups**: validate on blur (a `touched` object), disable the button while invalid, async "email already taken" check, and "how would you do this in React 19?" → `useActionState`, coming up in problem 18.
