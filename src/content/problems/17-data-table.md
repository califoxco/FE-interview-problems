id: data-table
title: Sortable, filterable, paginated table (timed mock)
difficulty: Medium
time: 30
tags: derived state, sorting, pagination, mock interview
=== description ===
**Second mock interview.** This is the classic HackerRank-style task: several requirements that interact. Read all of them before writing anything. Use the `ROWS` array from the starter and do not change it.

**Requirements**

- Render a `<table>`. Each data row is a `<tr data-testid="row">` with three cells in this order: name, age, city.
- **Pagination**: 5 rows per page.
  - `data-testid="prev"` and `data-testid="next"` buttons change the page. `prev` is disabled on the first page; `next` is disabled on the last page.
  - `data-testid="page-info"` shows `Page X of Y`. With zero rows it shows `Page 1 of 1`.
- **Sorting**: header buttons `data-testid="sort-name"`, `"sort-age"`, `"sort-city"`.
  - Initially rows are in their original order.
  - Clicking a column sorts ascending by it. Clicking the **same** column again toggles to descending, then ascending, and so on. Clicking a **different** column sorts ascending by that one.
  - Names and cities sort alphabetically; ages sort **numerically**.
- **Filtering**: a text input `data-testid="filter"` keeps only rows whose **name** contains the text, case-insensitively.
  - Changing the filter returns to page 1.
- Filtering applies first, then sorting, then pagination.
=== starter ===
import { useState } from 'react'

const ROWS = [
  { id: 1, name: 'Olivia', age: 31, city: 'Austin' },
  { id: 2, name: 'Liam', age: 24, city: 'Boston' },
  { id: 3, name: 'Emma', age: 45, city: 'Chicago' },
  { id: 4, name: 'Noah', age: 9, city: 'Denver' },
  { id: 5, name: 'Ava', age: 38, city: 'Austin' },
  { id: 6, name: 'Ethan', age: 27, city: 'Seattle' },
  { id: 7, name: 'Mia', age: 52, city: 'Boston' },
  { id: 8, name: 'Lucas', age: 33, city: 'Chicago' },
  { id: 9, name: 'Amelia', age: 29, city: 'Denver' },
  { id: 10, name: 'Mason', age: 41, city: 'Seattle' },
  { id: 11, name: 'Harper', age: 22, city: 'Austin' },
  { id: 12, name: 'Logan', age: 36, city: 'Boston' },
]

const PAGE_SIZE = 5

export default function App() {
  return (
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Age</th>
          <th>City</th>
        </tr>
      </thead>
      <tbody></tbody>
    </table>
  )
}
=== tests ===
const names = () => screen.queryAllByTestId('row').map((tr) => tr.querySelectorAll('td')[0].textContent.trim())
const info = () => screen.getByTestId('page-info').textContent.trim()
const click = (id) => user.click(screen.getByTestId(id))

test('shows the first five rows in original order', () => {
  render(<App />)
  expect(names()).toEqual(['Olivia', 'Liam', 'Emma', 'Noah', 'Ava'])
  expect(info()).toBe('Page 1 of 3')
  const cells = screen.getAllByTestId('row')[3].querySelectorAll('td')
  expect(cells[1].textContent.trim()).toBe('9')
  expect(cells[2].textContent.trim()).toBe('Denver')
})

test('paginates with prev / next and disables at the ends', async () => {
  render(<App />)
  expect(screen.getByTestId('prev')).toBeDisabled()
  expect(screen.getByTestId('next')).toBeEnabled()
  await click('next')
  expect(names()).toEqual(['Ethan', 'Mia', 'Lucas', 'Amelia', 'Mason'])
  expect(info()).toBe('Page 2 of 3')
  expect(screen.getByTestId('prev')).toBeEnabled()
  await click('next')
  expect(names()).toEqual(['Harper', 'Logan'])
  expect(info()).toBe('Page 3 of 3')
  expect(screen.getByTestId('next')).toBeDisabled()
  await click('prev')
  expect(info()).toBe('Page 2 of 3')
})

test('sorts by name ascending, then descending', async () => {
  render(<App />)
  await click('sort-name')
  expect(names()).toEqual(['Amelia', 'Ava', 'Emma', 'Ethan', 'Harper'])
  await click('sort-name')
  expect(names()).toEqual(['Olivia', 'Noah', 'Mia', 'Mason', 'Lucas'])
  await click('sort-name')
  expect(names()).toEqual(['Amelia', 'Ava', 'Emma', 'Ethan', 'Harper'])
})

test('sorts age numerically', async () => {
  render(<App />)
  await click('sort-age')
  expect(names()).toEqual(['Noah', 'Harper', 'Liam', 'Ethan', 'Amelia'])
  await click('sort-age')
  expect(names()).toEqual(['Mia', 'Emma', 'Mason', 'Ava', 'Logan'])
})

test('switching column starts ascending again', async () => {
  render(<App />)
  await click('sort-name')
  await click('sort-name')
  await click('sort-age')
  expect(names()[0]).toBe('Noah')
})

test('sorting applies across pages', async () => {
  render(<App />)
  await click('sort-name')
  await click('next')
  await click('next')
  expect(names()).toEqual(['Noah', 'Olivia'])
})

test('filters by name, case-insensitively', async () => {
  render(<App />)
  await user.type(screen.getByTestId('filter'), 'LI')
  expect(names()).toEqual(['Olivia', 'Liam', 'Amelia'])
  expect(info()).toBe('Page 1 of 1')
  expect(screen.getByTestId('next')).toBeDisabled()
  expect(screen.getByTestId('prev')).toBeDisabled()
})

test('changing the filter returns to page 1', async () => {
  render(<App />)
  await click('next')
  await click('next')
  await user.type(screen.getByTestId('filter'), 'a')
  expect(info()).toBe('Page 1 of 3')
  expect(names()).toEqual(['Olivia', 'Liam', 'Emma', 'Noah', 'Ava'])
})

test('filter and sort combine', async () => {
  render(<App />)
  await user.type(screen.getByTestId('filter'), 'm')
  await click('sort-age')
  await click('sort-age')
  expect(names()).toEqual(['Mia', 'Emma', 'Mason', 'Amelia', 'Liam'])
})

test('no matches shows no rows and Page 1 of 1', async () => {
  render(<App />)
  await user.type(screen.getByTestId('filter'), 'zzz')
  expect(names()).toEqual([])
  expect(info()).toBe('Page 1 of 1')
  expect(screen.getByTestId('next')).toBeDisabled()
})

test('the original data is not mutated by sorting', async () => {
  const first = render(<App />)
  await click('sort-name')
  first.unmount()
  // A fresh instance must still see ROWS in its original order.
  render(<App />)
  expect(names()).toEqual(['Olivia', 'Liam', 'Emma', 'Noah', 'Ava'])
})
=== solution ===
import { useState } from 'react'

const ROWS = [
  { id: 1, name: 'Olivia', age: 31, city: 'Austin' },
  { id: 2, name: 'Liam', age: 24, city: 'Boston' },
  { id: 3, name: 'Emma', age: 45, city: 'Chicago' },
  { id: 4, name: 'Noah', age: 9, city: 'Denver' },
  { id: 5, name: 'Ava', age: 38, city: 'Austin' },
  { id: 6, name: 'Ethan', age: 27, city: 'Seattle' },
  { id: 7, name: 'Mia', age: 52, city: 'Boston' },
  { id: 8, name: 'Lucas', age: 33, city: 'Chicago' },
  { id: 9, name: 'Amelia', age: 29, city: 'Denver' },
  { id: 10, name: 'Mason', age: 41, city: 'Seattle' },
  { id: 11, name: 'Harper', age: 22, city: 'Austin' },
  { id: 12, name: 'Logan', age: 36, city: 'Boston' },
]

const PAGE_SIZE = 5
const COLUMNS = ['name', 'age', 'city']

export default function App() {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState({ key: null, dir: 'asc' })
  const [page, setPage] = useState(1)

  // filter → sort → paginate, all derived during render
  const q = query.trim().toLowerCase()
  const filtered = ROWS.filter((r) => r.name.toLowerCase().includes(q))

  const sorted = sort.key
    ? [...filtered].sort((a, b) => {
        const x = a[sort.key]
        const y = b[sort.key]
        const cmp = typeof x === 'number' ? x - y : x.localeCompare(y)
        return sort.dir === 'asc' ? cmp : -cmp
      })
    : filtered

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const visible = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function handleSort(key) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))
  }

  function handleFilter(e) {
    setQuery(e.target.value)
    setPage(1) // reset in the handler that caused it — not in an effect
  }

  return (
    <div>
      <input data-testid="filter" placeholder="Filter by name" value={query} onChange={handleFilter} />
      <table>
        <thead>
          <tr>
            {COLUMNS.map((key) => (
              <th key={key}>
                <button data-testid={`sort-${key}`} onClick={() => handleSort(key)}>
                  {key} {sort.key === key ? (sort.dir === 'asc' ? '▲' : '▼') : ''}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => (
            <tr key={row.id} data-testid="row">
              <td>{row.name}</td>
              <td>{row.age}</td>
              <td>{row.city}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button data-testid="prev" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
        Prev
      </button>
      <span data-testid="page-info">
        Page {page} of {pageCount}
      </span>
      <button data-testid="next" disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)}>
        Next
      </button>
    </div>
  )
}
=== notes ===
**State: three small values. Everything visible: derived.**

`query`, `sort` (`{ key, dir }`) and `page`. The pipeline `filtered → sorted → visible` and `pageCount` are computed on each render. There is no `filteredRows` state, no `sortedRows` state, and no effect.

**Things that commonly go wrong**

- **Sorting in place.** `filtered.sort(...)` on an array that came from `ROWS.filter` is safe (it is a copy), but `ROWS.sort(...)` when there is no filter mutates your source data. Always `[...arr].sort`.
- **String-sorting numbers.** Default `sort()` and `localeCompare` put `9` after `52`. Branch on the type.
- **Resetting the page in a `useEffect([query])`.** It renders once with the old page — possibly empty — and then again. Do it in `handleFilter`.
- **Page count of 0.** `Math.max(1, …)` so "Page 1 of 1" shows for an empty result.
- **Sort state as two `useState`s** is fine too; one object makes the "same column toggles, new column resets" rule one expression.

**What to say about scale**: "With thousands of rows I'd `useMemo` the filter and sort on `[query, sort]`, debounce the filter input, and virtualise or paginate on the server."
