id: cart-refactor
title: Untangle the effects (debugging)
difficulty: Medium
time: 15
tags: refactoring, derived state, useEffect misuse, mutation
=== description ===
This one is built to look like the codebase you described: a pile of `useState`s kept "in sync" by a chain of `useEffect`s. It has **two visible bugs** caused directly by that style.

"Here is a component, find the problems and fix them" is a very common live-interview format.

**What it should do**

- `add-{id}` / `remove-{id}` buttons change the quantity of a product; `qty-{id}` shows it. Quantity never goes below 0.
- `item-count` shows the total number of items.
- `subtotal`, `discount` and `total` show money with two decimals (the `money` helper is provided).
- Typing the coupon `SAVE10` into `data-testid="coupon"` gives a 10% discount on the subtotal — **whenever** it is typed, before or after adding items.
- `free-shipping` is rendered only when the total (after discount) is at least 100.

**Your task**

1. Find and fix the bugs.
2. Refactor so that the component has **no `useEffect` at all** and **at most two `useState` calls**. The tests check this.

Keep every `data-testid` as it is.
=== starter ===
import { useEffect, useState } from 'react'

const PRODUCTS = [
  { id: 1, name: 'Keyboard', price: 50 },
  { id: 2, name: 'Mouse', price: 25 },
  { id: 3, name: 'Monitor', price: 200 },
]

const money = (n) => '$' + n.toFixed(2)

export default function App() {
  const [cart, setCart] = useState({}) // { [productId]: quantity }
  const [coupon, setCoupon] = useState('')
  const [itemCount, setItemCount] = useState(0)
  const [subtotal, setSubtotal] = useState(0)
  const [discount, setDiscount] = useState(0)
  const [total, setTotal] = useState(0)
  const [freeShipping, setFreeShipping] = useState(false)

  useEffect(() => {
    let count = 0
    let sum = 0
    for (const p of PRODUCTS) {
      const qty = cart[p.id] || 0
      count += qty
      sum += qty * p.price
    }
    setItemCount(count)
    setSubtotal(sum)
  }, [cart])

  useEffect(() => {
    setDiscount(coupon === 'SAVE10' ? subtotal * 0.1 : 0)
  }, [coupon])

  useEffect(() => {
    setTotal(subtotal - discount)
  }, [subtotal, discount])

  useEffect(() => {
    setFreeShipping(total >= 100)
  }, [total])

  function add(id) {
    setCart({ ...cart, [id]: (cart[id] || 0) + 1 })
  }

  function remove(id) {
    if (!cart[id]) return
    cart[id] = cart[id] - 1
    setCart(cart)
  }

  return (
    <div>
      <h1>Cart</h1>
      <ul>
        {PRODUCTS.map((p) => (
          <li key={p.id}>
            {p.name} — {money(p.price)}{' '}
            <button data-testid={`remove-${p.id}`} onClick={() => remove(p.id)}>-</button>
            <span data-testid={`qty-${p.id}`}> {cart[p.id] || 0} </span>
            <button data-testid={`add-${p.id}`} onClick={() => add(p.id)}>+</button>
          </li>
        ))}
      </ul>
      <input data-testid="coupon" placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
      <p>Items: <span data-testid="item-count">{itemCount}</span></p>
      <p>Subtotal: <span data-testid="subtotal">{money(subtotal)}</span></p>
      <p>Discount: <span data-testid="discount">{money(discount)}</span></p>
      <p>Total: <span data-testid="total">{money(total)}</span></p>
      {freeShipping && <p data-testid="free-shipping">You get free shipping!</p>}
    </div>
  )
}
=== tests ===
const click = async (id, times = 1) => {
  for (let i = 0; i < times; i++) await user.click(screen.getByTestId(id))
}
const text = (id) => screen.getByTestId(id).textContent.trim()

test('adding items updates quantities, count and totals', async () => {
  render(<App />)
  await click('add-1', 2)
  await click('add-2')
  expect(text('qty-1')).toBe('2')
  expect(text('item-count')).toBe('3')
  expect(text('subtotal')).toBe('$125.00')
  expect(text('discount')).toBe('$0.00')
  expect(text('total')).toBe('$125.00')
})

test('removing an item updates the UI', async () => {
  render(<App />)
  await click('add-1', 2)
  await click('remove-1')
  expect(text('qty-1')).toBe('1')
  expect(text('item-count')).toBe('1')
  expect(text('subtotal')).toBe('$50.00')
})

test('quantity never goes below 0', async () => {
  render(<App />)
  await click('remove-2', 2)
  expect(text('qty-2')).toBe('0')
  await click('add-2')
  await click('remove-2', 3)
  expect(text('qty-2')).toBe('0')
  expect(text('total')).toBe('$0.00')
})

test('coupon applied after adding items', async () => {
  render(<App />)
  await click('add-3')
  await user.type(screen.getByTestId('coupon'), 'SAVE10')
  expect(text('discount')).toBe('$20.00')
  expect(text('total')).toBe('$180.00')
})

test('coupon typed first still applies to items added later', async () => {
  render(<App />)
  await user.type(screen.getByTestId('coupon'), 'SAVE10')
  await click('add-3')
  expect(text('discount')).toBe('$20.00')
  expect(text('total')).toBe('$180.00')
  await click('add-1')
  expect(text('discount')).toBe('$25.00')
  expect(text('total')).toBe('$225.00')
})

test('free shipping depends on the discounted total', async () => {
  render(<App />)
  await click('add-2', 3)
  expect(screen.queryByTestId('free-shipping')).toBeNull()
  await click('add-2')
  expect(screen.getByTestId('free-shipping')).toBeInTheDocument()
  await user.type(screen.getByTestId('coupon'), 'SAVE10')
  expect(text('total')).toBe('$90.00')
  expect(screen.queryByTestId('free-shipping')).toBeNull()
})

test('refactor: no useEffect, at most two useState calls', () => {
  expect(source).not.toMatch(/useEffect/)
  expect((source.match(/useState\s*\(/g) || []).length).toBeLessThanOrEqual(2)
})
=== solution ===
import { useState } from 'react'

const PRODUCTS = [
  { id: 1, name: 'Keyboard', price: 50 },
  { id: 2, name: 'Mouse', price: 25 },
  { id: 3, name: 'Monitor', price: 200 },
]

const money = (n) => '$' + n.toFixed(2)

export default function App() {
  const [cart, setCart] = useState({}) // { [productId]: quantity }
  const [coupon, setCoupon] = useState('')

  // Everything below is derived from the two pieces of state above.
  const itemCount = PRODUCTS.reduce((n, p) => n + (cart[p.id] || 0), 0)
  const subtotal = PRODUCTS.reduce((sum, p) => sum + (cart[p.id] || 0) * p.price, 0)
  const discount = coupon === 'SAVE10' ? subtotal * 0.1 : 0
  const total = subtotal - discount
  const freeShipping = total >= 100

  function changeQty(id, delta) {
    setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] || 0) + delta) }))
  }

  return (
    <div>
      <h1>Cart</h1>
      <ul>
        {PRODUCTS.map((p) => (
          <li key={p.id}>
            {p.name} — {money(p.price)}{' '}
            <button data-testid={`remove-${p.id}`} onClick={() => changeQty(p.id, -1)}>-</button>
            <span data-testid={`qty-${p.id}`}> {cart[p.id] || 0} </span>
            <button data-testid={`add-${p.id}`} onClick={() => changeQty(p.id, 1)}>+</button>
          </li>
        ))}
      </ul>
      <input data-testid="coupon" placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
      <p>Items: <span data-testid="item-count">{itemCount}</span></p>
      <p>Subtotal: <span data-testid="subtotal">{money(subtotal)}</span></p>
      <p>Discount: <span data-testid="discount">{money(discount)}</span></p>
      <p>Total: <span data-testid="total">{money(total)}</span></p>
      {freeShipping && <p data-testid="free-shipping">You get free shipping!</p>}
    </div>
  )
}
=== notes ===
**The two bugs**

1. **`remove` mutates state.** `cart[id] = cart[id] - 1; setCart(cart)` passes the same object back. `Object.is(old, new)` is true, React bails out, nothing re-renders. Fix: create a new object.
2. **The discount effect lies about its dependencies.** It reads `subtotal` but only lists `[coupon]`, so the discount is computed once when the coupon is typed and is stale as soon as the cart changes. The linter would have flagged it.

**The real fix is deleting code**

You could patch bug 2 by adding `subtotal` to the array. But look at what the chain does on one click: render → effect sets count and subtotal → render → effect sets discount → render → effect sets total → render → effect sets freeShipping → render. **Five renders**, four of them showing numbers that do not add up.

None of those values is state. They are all *calculations* from `cart` and `coupon`. Compute them in the render body: one render, always consistent, nothing to forget.

**How to say it in an interview**

> "These effects are just deriving values from other state, so I'd remove them and compute during render. That fixes the stale discount, removes four extra renders, and leaves two real pieces of state. If the calculation were expensive I'd wrap it in `useMemo`, but summing three products isn't."
