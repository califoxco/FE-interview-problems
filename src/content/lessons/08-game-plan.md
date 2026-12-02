id: game-plan
title: Interview game plan
minutes: 10
=== body ===
## What the two formats look like

**HackerRank (usually unproctored or lightly proctored, automated tests)**
- A small project with a failing test suite. The description lists exact requirements, often with **`data-testid` attributes you must put on specific elements**. The tests find elements by those ids — a typo means zero points for a feature that works.
- Typical tasks: a list with add/remove/filter, a form with validation, a sortable table, pagination, a small multi-step widget. 30–60 minutes each.
- Graded by tests passing. Read the *entire* description before coding; requirements hide in the last paragraph.

**CoderPad (live, with an interviewer)**
- A blank or nearly blank React sandbox. "Build a todo list / autocomplete / tic-tac-toe / fetch and display this API", followed by extensions: "now add filtering", "now debounce it", "what if the list had 10,000 rows?".
- Graded on communication, correctness, state design and how you respond to follow-ups. A working simple version beats an unfinished clever one.
- Sometimes: "here is a buggy component, find and fix the problems" — usually stale closures, missing cleanup, mutation, bad keys, or derived state in effects.

## The first five minutes

1. **Read everything. Restate it.** "So: an input, an add button, a list, each item can be toggled and deleted, and a count of what's left. Anything about persistence or empty input?" Clarifying questions score points.
2. **Name the state out loud.** "State is the list of todos and the input text. The remaining count and the filtered list are derived."
3. **Sketch the JSX skeleton** with static content first. Get something rendering.
4. Then wire handlers one at a time, **running after each one**.

## While coding

- **Run early, run often.** A blank preview after 15 minutes of typing is the worst position to be in.
- **Narrate decisions, not keystrokes.** "I'm using an updater here because this runs in an interval." "I'll keep this as derived state rather than a second useState."
- **Stuck on syntax?** Say what you are trying to do and write your best guess. Interviewers routinely help with API details; they do not help with silence.
- **`console.log` is fine.** Debugging methodically in front of someone is a positive signal.
- **Simple first.** Inline styles or none. No abstractions until a follow-up needs them.
- **Leave two minutes** to click through every requirement once more.

## The pre-submit checklist

- Every list has a stable `key` (not the index, if items can be removed or reordered)
- No state mutation — `map`, `filter`, spread
- Updater functions wherever state depends on previous state
- Forms: `e.preventDefault()`, empty/whitespace input rejected, input cleared after submit
- Effects: correct dependencies, cleanup for timers/listeners/requests
- Fetch: loading state, error state, `res.ok` check
- Number inputs converted with `Number(...)`
- Buttons that should not submit have `type="button"`
- Every required `data-testid` present, spelled exactly
- Edge cases: empty list, first/last page, double click, rapid typing

## Follow-up questions you should have a sentence for

| Question | A good first sentence |
| --- | --- |
| "How would you make this faster with 10,000 rows?" | "Virtualise the list so only visible rows mount; memoise rows if profiling shows they re-render needlessly." |
| "How would you avoid a request per keystroke?" | "Debounce the query value, and cancel or ignore in-flight requests so stale responses can't win." |
| "How would you share this state across the app?" | "Lift it to a common parent; if it's app-wide and changes rarely, context; if it changes often, a store with selectors." |
| "How would you test this?" | "React Testing Library: render, interact the way a user does, assert on what's visible — not on implementation details." |
| "What about accessibility?" | "Real buttons and labels, keyboard support, focus management for the modal, `aria-expanded` / `aria-live` where state changes." |
| "Why not put this in a useEffect?" | "Nothing external to sync with — it's derivable from state, so computing it in render avoids an extra render and a stale frame." |
| "What changed in React 19?" | "Actions and form actions with `useActionState`, `useOptimistic`, `use` for promises and context, ref as a prop, and the compiler for automatic memoisation." |

## JavaScript questions that ride along with React interviews

**Closures** — a function remembers the variables of the scope it was created in. That is why handlers see their render's state.

**Event loop order** — synchronous code, then microtasks (promise callbacks, `await` continuations), then macrotasks (`setTimeout`).

```js
console.log(1)
setTimeout(() => console.log(2), 0)
Promise.resolve().then(() => console.log(3))
console.log(4)
// 1 4 3 2
```

**`==` vs `===`**, **`let`/`const` vs `var`** (block vs function scope), **`this` in arrow functions** (lexical), **shallow vs deep copy** (spread is shallow), **`Promise.all` vs `allSettled`** (fail-fast vs wait-for-all).

**Debounce** from scratch is asked often — you will write it in [the debounce problem](#/practice/debounce):

```js
function debounce(fn, ms) {
  let id
  return (...args) => {
    clearTimeout(id)
    id = setTimeout(() => fn(...args), ms)
  }
}
```

## The night before

Redo [Todo list](#/practice/todo-list) and [Fetch users](#/practice/user-list) from an empty editor, timer on. If both go smoothly, you are ready. Then re-read lesson 2 in the morning and stop.
=== quiz ===
### Q: What is the output order?

```js
console.log('A')
setTimeout(() => console.log('B'), 0)
Promise.resolve().then(() => console.log('C'))
console.log('D')
```
- [ ] A B C D
- [ ] A D B C
- [x] A D C B
- [ ] A C D B
> Synchronous code first (A, D), then the microtask queue (the promise callback, C), then macrotasks (the timeout, B).

### Q: What does this log?

```js
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0)
}
```
- [ ] 0 1 2
- [x] 3 3 3
- [ ] 2 2 2
- [ ] undefined three times
> `var` is function-scoped, so all three callbacks share one `i`, which is 3 by the time they run. `let` creates a new binding per iteration and logs 0 1 2.

### Q: On a HackerRank React task, your feature works in the preview but its test fails. What is the most likely cause?
- [ ] The tests run in production mode
- [x] A required `data-testid` (or exact text) is missing or misspelled
- [ ] You used `useState` instead of `useReducer`
- [ ] The component is not wrapped in `memo`
> Automated tests locate elements by test id, role or exact text. Re-read the requirement and compare character by character before debugging logic.

### Q: Live interview, you are asked to build an autocomplete. What is the best opening move?
- [ ] Start typing the debounce hook immediately — it is the hard part
- [ ] Ask whether you may install a library
- [x] Restate the requirements, name the state and what is derived, then get a basic input and list rendering
- [ ] Write the tests first
> A working simple version, built in visible steps with your reasoning narrated, is what gets scored. Debounce and race handling are natural follow-ups you can then add.

### Q: `const copy = { ...user }` where `user.address` is an object. You then run `copy.address.city = 'Paris'`. What happened to `user.address.city`?
- [ ] Unchanged — spread makes a full copy
- [x] It is also `'Paris'` — spread is shallow, so `address` is shared
- [ ] It throws because `copy` is frozen
- [ ] It becomes `undefined`
> Spread copies one level. For nested updates spread each level: `{ ...user, address: { ...user.address, city: 'Paris' } }`.

### Q: One of five parallel requests fails. Which call still gives you the four successful results?
- [ ] `Promise.all`
- [x] `Promise.allSettled`
- [ ] `Promise.race`
- [ ] `Promise.any`
> `Promise.all` rejects as soon as any input rejects. `allSettled` waits for all and reports `{ status, value | reason }` for each.
