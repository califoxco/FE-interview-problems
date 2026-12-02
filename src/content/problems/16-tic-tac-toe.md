id: tic-tac-toe
title: Tic-tac-toe (timed mock)
difficulty: Medium
time: 25
tags: state design, derived state, mock interview
=== description ===
**Treat this as a mock interview.** Start the timer, say your plan out loud before typing, and do not open any lesson.

**Requirements**

- Nine `<button>`s with `data-testid="square-0"` … `"square-8"`, laid out 3×3 (index 0 is top-left, 2 is top-right, 8 is bottom-right). Each shows `X`, `O` or nothing.
- X moves first; players alternate.
- Clicking an occupied square does nothing.
- An element `data-testid="status"` shows exactly one of:
  - `Next player: X` / `Next player: O`
  - `Winner: X` / `Winner: O`
  - `Draw` (board full, no winner)
- After someone wins, further clicks do nothing.
- A button `data-testid="reset"` starts a new game.
=== starter ===
import { useState } from 'react'

export default function App() {
  return <div>{/* board */}</div>
}
=== tests ===
const sq = (i) => screen.getByTestId('square-' + i)
const play = async (...moves) => {
  for (const i of moves) await user.click(sq(i))
}
const status = () => screen.getByTestId('status').textContent.trim()
const board = () => Array.from({ length: 9 }, (_, i) => sq(i).textContent.trim()).join(',')

test('renders an empty board, X to move', () => {
  render(<App />)
  expect(board()).toBe(',,,,,,,,')
  expect(status()).toBe('Next player: X')
})

test('players alternate', async () => {
  render(<App />)
  await play(0)
  expect(sq(0).textContent.trim()).toBe('X')
  expect(status()).toBe('Next player: O')
  await play(4)
  expect(sq(4).textContent.trim()).toBe('O')
  expect(status()).toBe('Next player: X')
})

test('an occupied square cannot be overwritten', async () => {
  render(<App />)
  await play(0, 0)
  expect(sq(0).textContent.trim()).toBe('X')
  expect(status()).toBe('Next player: O')
})

test('detects a row win', async () => {
  render(<App />)
  await play(0, 3, 1, 4, 2)
  expect(status()).toBe('Winner: X')
})

test('detects a column win for O', async () => {
  render(<App />)
  await play(0, 1, 2, 4, 3, 7)
  expect(status()).toBe('Winner: O')
})

test('detects a diagonal win', async () => {
  render(<App />)
  await play(2, 0, 4, 1, 6)
  expect(status()).toBe('Winner: X')
})

test('no moves after a win', async () => {
  render(<App />)
  await play(0, 3, 1, 4, 2, 5, 8)
  expect(sq(5).textContent.trim()).toBe('')
  expect(sq(8).textContent.trim()).toBe('')
  expect(status()).toBe('Winner: X')
})

test('detects a draw', async () => {
  render(<App />)
  await play(0, 1, 2, 4, 3, 5, 7, 6, 8)
  expect(status()).toBe('Draw')
})

test('a win on the ninth move is a win, not a draw', async () => {
  render(<App />)
  // X takes 0, 1, 5, 6 and completes the top row with the last square.
  await play(0, 3, 1, 4, 5, 7, 6, 8, 2)
  expect(board()).toBe('X,X,X,O,O,X,X,O,O')
  expect(status()).toBe('Winner: X')
})

test('reset starts a new game', async () => {
  render(<App />)
  await play(0, 3, 1, 4, 2)
  await user.click(screen.getByTestId('reset'))
  expect(board()).toBe(',,,,,,,,')
  expect(status()).toBe('Next player: X')
  await play(4)
  expect(sq(4).textContent.trim()).toBe('X')
})
=== solution ===
import { useState } from 'react'

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6],            // diagonals
]

function getWinner(squares) {
  for (const [a, b, c] of LINES) {
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) return squares[a]
  }
  return null
}

export default function App() {
  const [squares, setSquares] = useState(Array(9).fill(null))

  // Everything else is derived from the board.
  const moves = squares.filter(Boolean).length
  const next = moves % 2 === 0 ? 'X' : 'O'
  const winner = getWinner(squares)
  const status = winner ? `Winner: ${winner}` : moves === 9 ? 'Draw' : `Next player: ${next}`

  function handleClick(i) {
    if (squares[i] || winner) return
    setSquares(squares.map((s, idx) => (idx === i ? next : s)))
  }

  return (
    <div>
      <p data-testid="status">{status}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 48px)', gap: 4 }}>
        {squares.map((value, i) => (
          <button key={i} data-testid={`square-${i}`} style={{ height: 48, fontSize: 20 }} onClick={() => handleClick(i)}>
            {value}
          </button>
        ))}
      </div>
      <button data-testid="reset" onClick={() => setSquares(Array(9).fill(null))}>
        Reset
      </button>
    </div>
  )
}
=== notes ===
**One piece of state**

The board. That's it. Whose turn it is = count the moves. The winner = a pure function of the board. The status text = derived from those. Reset is one `setSquares`.

The common weaker answer stores `squares`, `xIsNext`, `winner` and `isDraw` in four `useState`s and has to keep them consistent in every handler. It works, but each extra piece of state is a place for a bug, and the interviewer will ask "could any of this be derived?".

(The official React tutorial stores `xIsNext` separately; with move history it becomes `currentMove % 2 === 0`. Both are fine — the point is being able to explain your choice.)

**Order matters in `status`**: check the winner *before* the draw. A win on the ninth move is a win.

**Index keys are fine here**: nine fixed positions that never reorder.

**Follow-ups to expect**: highlight the winning line (return the line from `getWinner`); move history with "go to move #n" (state becomes an array of boards plus `currentMove`); an N×N board (generate `LINES`); an AI opponent.
