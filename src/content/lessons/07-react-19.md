id: react-19
title: React 19 — everything since you stopped looking
minutes: 20
=== body ===
React 19 shipped in December 2024; 19.1 and 19.2 followed in 2025. The theme: **async work (data, forms, mutations) became a first-class part of React**, where before you hand-built it from `useState` + `useEffect`. Interviewers ask about it to see whether you kept up — you rarely need all of it, but you should recognise every name on this page and be able to write the first four.

## 1. Actions: async functions in transitions

`startTransition` now accepts an **async** function. React tracks it for you: `isPending` is true until it settles.

```jsx
const [isPending, startTransition] = useTransition()

function handleSave() {
  startTransition(async () => {
    const error = await updateName(name)
    if (error) setError(error)
  })
}

<button onClick={handleSave} disabled={isPending}>{isPending ? 'Saving...' : 'Save'}</button>
```

Compare with the old way: an `isLoading` state, set to true before, false in `finally`. An async function used like this is called an **Action**.

## 2. `<form action={fn}>`

Pass a function to a form's `action`. React calls it with the form's `FormData` on submit, wraps it in a transition, calls `preventDefault` for you, and **resets uncontrolled fields** when it succeeds.

```jsx
function AddTodo({ onAdd }) {
  async function addAction(formData) {
    const text = formData.get('text')     // reads <input name="text">
    await saveTodo(text)
    onAdd(text)
  }
  return (
    <form action={addAction}>
      <input name="text" />               {/* no value, no onChange, no useState */}
      <button>Add</button>
    </form>
  )
}
```

Inputs need a **`name`**; that is the key in `FormData`. `formData.get('x')` returns a string (or a `File`); `Object.fromEntries(formData)` gives you everything at once.

## 3. `useActionState` — form state from an action's return value

```jsx
import { useActionState } from 'react'

async function signupAction(previousState, formData) {
  const email = formData.get('email')
  if (!email.includes('@')) return { error: 'Invalid email', ok: false }
  await api.signup(email)
  return { error: null, ok: true }
}

function Signup() {
  const [state, formAction, isPending] = useActionState(signupAction, { error: null, ok: false })
  return (
    <form action={formAction}>
      <input name="email" />
      <button disabled={isPending}>{isPending ? 'Signing up...' : 'Sign up'}</button>
      {state.error && <p role="alert">{state.error}</p>}
      {state.ok && <p>Welcome!</p>}
    </form>
  )
}
```

- Signature: `useActionState(action, initialState)` → `[state, formAction, isPending]`.
- Your action receives **`(previousState, formData)`** — previous state first. Getting this order wrong is the classic mistake.
- Whatever the action returns becomes the new `state`.

Practise it: [Newsletter form](#/practice/action-state).

## 4. `useFormStatus` — pending state without prop drilling

```jsx
import { useFormStatus } from 'react-dom'       // note: react-dom

function SubmitButton() {
  const { pending } = useFormStatus()
  return <button disabled={pending}>{pending ? 'Saving...' : 'Save'}</button>
}
```

It reads the status of the **parent `<form>`**, so it must be called in a component rendered *inside* the form — not in the component that renders the `<form>` tag itself.

## 5. `useOptimistic` — show the result before the server confirms

```jsx
const [messages, setMessages] = useState([])
const [optimisticMessages, addOptimistic] = useOptimistic(
  messages,
  (current, text) => [...current, { id: 'temp', text, sending: true }]
)

async function sendAction(formData) {
  const text = formData.get('text')
  addOptimistic(text)                       // shows instantly
  const saved = await api.send(text)        // real request
  setMessages(m => [...m, saved])           // real state catches up
}
```

- Render `optimisticMessages`, not `messages`.
- `addOptimistic` must be called inside an Action (a form action or `startTransition`).
- When the Action finishes, the optimistic value is dropped and React shows the real state. If the request failed and you did not update real state, the UI **rolls back by itself**.

Practise it: [Optimistic messages](#/practice/optimistic).

## 6. `use` — read a promise or context during render

```jsx
import { use, Suspense } from 'react'

function Comments({ commentsPromise }) {
  const comments = use(commentsPromise)     // suspends until resolved
  return comments.map(c => <p key={c.id}>{c.text}</p>)
}

<ErrorBoundary fallback={<p>Failed to load</p>}>
  <Suspense fallback={<p>Loading...</p>}>
    <Comments commentsPromise={commentsPromise} />
  </Suspense>
</ErrorBoundary>
```

- While the promise is pending, the nearest `<Suspense>` shows its fallback. If it rejects, the nearest error boundary renders. No `loading`/`error` state, no effect.
- `use` **can be called inside `if` and loops** — the only hook-like API that can. It cannot be called inside `try/catch`.
- `use(SomeContext)` reads context like `useContext`, but conditionally.

**The trap:** the promise must be **stable across renders**. If you create it during the render of the component that calls `use`, every render makes a new promise and suspends again, forever.

```jsx
function Comments() {
  const comments = use(fetchComments())    // ❌ new promise every render
```

Create the promise *above* the Suspense boundary and pass it down — in a parent's state, a cache, a framework loader, or a Server Component:

```jsx
function Page() {
  const [commentsPromise, setCommentsPromise] = useState(() => fetchComments())
  // refetch: setCommentsPromise(fetchComments())
```

Practise it: [Read a promise with use](#/practice/use-suspense).

## 7. Smaller changes you will see in code

```jsx
// ref is a prop; forwardRef no longer needed
function Input({ ref, ...props }) { return <input ref={ref} {...props} /> }

// render a context directly as its provider
<ThemeContext value={theme}>{children}</ThemeContext>

// ref callbacks can return a cleanup function
<div ref={node => { observer.observe(node); return () => observer.unobserve(node) }} />

// metadata tags anywhere in the tree are hoisted into <head>
function Post({ post }) {
  return <article><title>{post.title}</title><meta name="description" content={post.summary} />...</article>
}

// useDeferredValue takes an initial value
const deferred = useDeferredValue(query, '')
```

Because ref callbacks may now return a cleanup, an implicit return is a bug: write `ref={el => { inputRef = el }}`, not `ref={el => (inputRef = el)}`.

**Removed** in 19: `propTypes` and `defaultProps` on function components (use TypeScript and default parameters), string refs, legacy context, `ReactDOM.render` / `hydrate` (use `createRoot` / `hydrateRoot`), `findDOMNode`, `react-test-renderer/shallow`.

**Better errors:** hydration mismatches now print a diff, and errors are logged once instead of twice.

## 8. React 19.2 (October 2025)

- **`<Activity mode="visible" | "hidden">`** — hide part of the UI *without losing its state*. Hidden trees keep their state and DOM, but their effects are unmounted and their updates are deprioritised. Think tabs, or back-navigation that restores scroll and input.
  ```jsx
  <Activity mode={tab === 'settings' ? 'visible' : 'hidden'}><Settings /></Activity>
  ```
- **`useEffectEvent`** — a function that always sees the latest props/state but is not an effect dependency (lesson 4).
- Also: Partial Pre-rendering APIs and `cacheSignal` for Server Components.

## 9. Server Components and Server Functions — the two-minute version

You only need this in depth for a Next.js role, but know the vocabulary.

- **Server Components** run only on the server (at build time or per request). They can be `async` and `await` data directly, never ship their code to the browser, and **cannot use state, effects or event handlers**.
- **`'use client'`** at the top of a file marks a Client Component boundary: that module and what it imports are bundled for the browser and may use hooks. Client Components are the React you already know.
- **`'use server'`** marks **Server Functions** (often called Server Actions): async functions that the client can call like a normal function — typically passed to `<form action>` — while the framework turns the call into a network request.
- Props crossing from server to client must be serialisable. A promise *can* be passed, which is what `use` on the client is designed for.

```jsx
// Server Component — no 'use client'
export default async function Page({ params }) {
  const post = await db.posts.find(params.id)
  return <><h1>{post.title}</h1><LikeButton postId={post.id} /></>
}
```

## 10. React Compiler

Covered in lesson 5: automatic memoisation at build time, stable since late 2025. New projects increasingly have it on, which is why modern code has far fewer `useMemo`/`useCallback` calls.

## How to talk about this in an interview

> "For a form I'd reach for a form action with `useActionState` — it gives me pending and error state without manual `useState`. For a like button I'd add `useOptimistic`. For data, in a framework I'd load it on the server; client-side I'd use `use` with Suspense or a query library rather than a fetch effect."

Then, if the exercise is a plain client-side widget (most are), write it with `useState`. Knowing the new tools and choosing not to use them is a stronger signal than forcing them in.
=== quiz ===
### Q: What arguments does an action passed to `useActionState` receive?
- [ ] `(formData)`
- [ ] `(event, formData)`
- [x] `(previousState, formData)`
- [ ] `(formData, previousState)`
> Previous state first, then the `FormData`. A plain `<form action={fn}>` action receives only `(formData)`, which is why people mix them up.

### Q: Where must `useFormStatus()` be called to report a form's pending state?
- [ ] In the same component that renders the `<form>` element
- [x] In a component rendered inside that `<form>`
- [ ] Anywhere in the app
- [ ] Only in Server Components
> It reads the status of the nearest *parent* form, like context. Calling it in the component that renders the form returns `pending: false` forever. It is imported from `react-dom`.

### Q: Why does this component show its Suspense fallback forever?

```jsx
function User({ id }) {
  const user = use(fetch(`/api/users/${id}`).then(r => r.json()))
  return <h1>{user.name}</h1>
}
```
- [ ] `use` cannot be given a promise from `fetch`
- [ ] `use` must be called inside `useEffect`
- [x] A new promise is created on every render, so it never counts as resolved
- [ ] The component is missing `'use client'`
> When the promise resolves React re-renders `User`, which creates a brand-new pending promise and suspends again. Create the promise in a parent (state, cache, loader) and pass it down.

### Q: A like button calls `addOptimistic(likes + 1)` and then the server request fails. You do not update the real state. What does the user see once the action finishes?
- [ ] The optimistic count stays until the page reloads
- [x] The count automatically returns to the real value
- [ ] React throws an error
- [ ] The count becomes `undefined`
> Optimistic state only lives for the duration of the Action. When it ends, React renders from the real state again — automatic rollback.

### Q: Which statement about `use` is true?
- [ ] It replaces `useState`
- [x] Unlike other hooks, it can be called inside conditions and loops
- [ ] It can only read promises, not context
- [ ] It must be wrapped in `try/catch` to handle rejections
> `use` is exempt from the "top level only" rule. It reads promises *and* context. Rejections go to the nearest error boundary; you cannot call it inside `try/catch`.

### Q: With `<form action={save}>` in React 19, which is done for you?
- [ ] Validation of required fields in JavaScript
- [x] `preventDefault`, a transition around the action, and resetting uncontrolled fields on success
- [ ] Converting controlled inputs to uncontrolled ones
- [ ] Retrying the action when it throws
> You get the submit plumbing. Fields still need `name` attributes, and controlled inputs (`value` + `onChange`) are not reset — their state is yours.

### Q: In React 19, what replaces `forwardRef` for a function component that exposes a DOM node?
- [ ] `useImperativeHandle`
- [ ] `createRef`
- [x] Nothing special — read `ref` from props and pass it to the element
- [ ] `use(ref)`
> `function Input({ ref, ...props }) { return <input ref={ref} {...props} /> }`. `forwardRef` still works for now.

### Q: What does `<Activity mode="hidden">` (React 19.2) do to its children?
- [ ] Unmounts them and discards their state
- [ ] Applies `visibility: hidden` and keeps everything running
- [x] Hides them and unmounts their effects, but preserves their state for when they become visible again
- [ ] Moves them to a Web Worker
> It is "conditional rendering that keeps state". Compare with `{show && <Tab />}`, which destroys state every time `show` turns false.

### Q: Which is true of a React Server Component?
- [x] It can be `async` and fetch data directly, but cannot use `useState` or event handlers
- [ ] It runs on the server first and then again in the browser
- [ ] It needs `'use server'` at the top of the file
- [ ] It can use `useEffect` as long as there is a cleanup
> Server Components never run in the browser and have no interactivity. `'use server'` marks Server *Functions* callable from the client; `'use client'` marks where interactive code begins.
