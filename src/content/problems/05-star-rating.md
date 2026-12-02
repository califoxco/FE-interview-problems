id: star-rating
title: Star rating
difficulty: Easy
time: 12
tags: useState, hover events, derived UI
=== description ===
A five-star rating widget with a hover preview.

**Requirements**

- Render five `<button>`s with `data-testid="star-1"` … `"star-5"`.
- Clicking star *n* sets the rating to *n*. Clicking the star equal to the current rating **clears** the rating to 0.
- While the pointer is over star *n*, stars 1…n are highlighted as a preview. When the pointer leaves, the highlight goes back to the saved rating.
- A highlighted star has the class `filled`; the others do not.
- An element with `data-testid="rating-text"` shows `"Rating: N"` for the **saved** rating (not the hover preview).

Tip: `Array.from({ length: 5 }, (_, i) => i + 1)` gives `[1, 2, 3, 4, 5]`.
=== starter ===
import { useState } from 'react'

export default function App() {
  return <div>{/* ★ ★ ★ ★ ★ */}</div>
}
=== tests ===
const filled = () => [1, 2, 3, 4, 5].filter((n) => screen.getByTestId('star-' + n).classList.contains('filled'))

test('renders five unfilled stars and Rating: 0', () => {
  render(<App />)
  expect(filled()).toEqual([])
  expect(screen.getByTestId('rating-text')).toHaveTextContent('Rating: 0')
})

test('clicking a star sets the rating', async () => {
  render(<App />)
  await user.click(screen.getByTestId('star-3'))
  expect(filled()).toEqual([1, 2, 3])
  expect(screen.getByTestId('rating-text')).toHaveTextContent('Rating: 3')
})

test('hover previews, leaving restores the saved rating', async () => {
  render(<App />)
  await user.click(screen.getByTestId('star-2'))
  await user.hover(screen.getByTestId('star-5'))
  expect(filled()).toEqual([1, 2, 3, 4, 5])
  expect(screen.getByTestId('rating-text')).toHaveTextContent('Rating: 2')
  await user.unhover(screen.getByTestId('star-5'))
  expect(filled()).toEqual([1, 2])
})

test('hovering a lower star previews fewer stars', async () => {
  render(<App />)
  await user.click(screen.getByTestId('star-4'))
  await user.hover(screen.getByTestId('star-1'))
  expect(filled()).toEqual([1])
  await user.unhover(screen.getByTestId('star-1'))
  expect(filled()).toEqual([1, 2, 3, 4])
})

test('clicking the current rating clears it', async () => {
  render(<App />)
  await user.click(screen.getByTestId('star-3'))
  await user.click(screen.getByTestId('star-3'))
  expect(screen.getByTestId('rating-text')).toHaveTextContent('Rating: 0')
  await user.unhover(screen.getByTestId('star-3'))
  expect(filled()).toEqual([])
})
=== solution ===
import { useState } from 'react'

const STARS = [1, 2, 3, 4, 5]

export default function App() {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)

  const shown = hover || rating

  return (
    <div>
      {STARS.map((n) => (
        <button
          key={n}
          data-testid={`star-${n}`}
          className={n <= shown ? 'filled' : ''}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onClick={() => setRating(rating === n ? 0 : n)}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
        >
          ★
        </button>
      ))}
      <p data-testid="rating-text">Rating: {rating}</p>
    </div>
  )
}
=== notes ===
**Two pieces of state, one derived value**

`rating` (committed) and `hover` (transient) are genuinely independent, so both are state. What to *display* is derived: `hover || rating`.

Index keys are fine here: the list is static, never reordered, never filtered.

**Follow-ups**: make it a reusable `<StarRating value onChange max />` (controlled component — the parent owns `rating`); keyboard support (arrow keys, `role="radiogroup"`); half stars.
