id: modal
title: Modal dialog
difficulty: Medium
time: 15
tags: effects, event listeners, refs, focus
=== description ===
A modal exercises three things at once: a document-level event listener with cleanup, event bubbling, and focus management with refs.

**Requirements**

- A button `data-testid="open"` opens the modal. Initially it is closed and nothing modal-related is in the DOM.
- When open, render an overlay `data-testid="overlay"` containing an element with `role="dialog"` and `aria-modal="true"`. Inside the dialog, a button `data-testid="close"`.
- The modal closes when:
  - the close button is clicked,
  - the **Escape** key is pressed,
  - the overlay (the dark backdrop) is clicked.
- Clicking **inside** the dialog must not close it.
- When the modal opens, focus moves to the close button. When it closes, focus returns to the open button.

`createPortal` from `react-dom` is available if you want it, but not required.
=== starter ===
import { useEffect, useRef, useState } from 'react'

export default function App() {
  return (
    <div>
      <button data-testid="open">Open modal</button>
    </div>
  )
}
=== tests ===
const open = () => user.click(screen.getByTestId('open'))

test('is closed initially', () => {
  render(<App />)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.queryByTestId('overlay')).toBeNull()
})

test('opens with the right roles', async () => {
  render(<App />)
  await open()
  const dialog = screen.getByRole('dialog')
  expect(dialog).toHaveAttribute('aria-modal', 'true')
  expect(screen.getByTestId('overlay').contains(dialog)).toBe(true)
  expect(dialog.contains(screen.getByTestId('close'))).toBe(true)
})

test('the close button closes it', async () => {
  render(<App />)
  await open()
  await user.click(screen.getByTestId('close'))
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('Escape closes it', async () => {
  render(<App />)
  await open()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('clicking the overlay closes it, clicking inside does not', async () => {
  render(<App />)
  await open()
  await user.click(screen.getByRole('dialog'))
  expect(screen.getByRole('dialog')).toBeInTheDocument()
  await user.click(screen.getByTestId('overlay'))
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('moves focus into the modal and restores it on close', async () => {
  render(<App />)
  await open()
  await waitFor(() => expect(screen.getByTestId('close')).toHaveFocus())
  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.getByTestId('open')).toHaveFocus())
})

test('can be reopened', async () => {
  render(<App />)
  await open()
  await user.keyboard('{Escape}')
  await open()
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})
=== solution ===
import { useCallback, useEffect, useRef, useState } from 'react'

function Modal({ onClose, children }) {
  const closeRef = useRef(null)

  useEffect(() => {
    const previouslyFocused = document.activeElement
    closeRef.current.focus()

    function onKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      previouslyFocused?.focus() // restore focus when the modal goes away
    }
  }, [onClose])

  return (
    <div
      data-testid="overlay"
      onClick={(e) => {
        // Only a click on the backdrop itself, not one that bubbled up from the dialog.
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div role="dialog" aria-modal="true" aria-label="Example dialog">
        {children}
        <button data-testid="close" ref={closeRef} onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  )
}

export default function App() {
  const [isOpen, setIsOpen] = useState(false)
  const close = useCallback(() => setIsOpen(false), []) // stable identity: it is an effect dependency

  return (
    <div>
      <button data-testid="open" onClick={() => setIsOpen(true)}>
        Open modal
      </button>
      {isOpen && (
        <Modal onClose={close}>
          <h2>Hello</h2>
          <p>Press Escape, click outside, or use the button.</p>
        </Modal>
      )}
    </div>
  )
}
=== notes ===
**Three things being tested**

1. **A document listener with cleanup.** Escape is not tied to an element, so it is a `keydown` listener on `document`, added in an effect and removed in its cleanup. Because `Modal` is only mounted while open, the effect's lifetime *is* the modal's lifetime — no `if (isOpen)` inside.
2. **Bubbling.** A click inside the dialog bubbles to the overlay's `onClick`. `e.target === e.currentTarget` is true only when the backdrop itself was clicked. (`e.stopPropagation()` on the dialog also works.)
3. **Focus.** Move focus in on mount with a ref; remember `document.activeElement` and restore it in cleanup.

**About `onClose` as a dependency.** The effect depends on `onClose`. If the parent passed a new inline arrow every render, the effect would tear down and re-run each time — and each cleanup would restore focus to the open button. That is why the parent wraps `close` in `useCallback` — one of the two situations where `useCallback` actually matters (the other being a prop of a `memo` child).

In React 19.2 you could instead wrap the handler in `useEffectEvent` inside `Modal` and drop it from the dependencies.

**Follow-ups**: render with `createPortal(…, document.body)` so parent `overflow`/`z-index` cannot clip it (React events still bubble through portals to React parents); trap Tab inside the dialog; lock body scroll; or simply use the native `<dialog>` element with `showModal()`, which gives you Escape, focus trapping and a backdrop for free.
