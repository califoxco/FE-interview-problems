// Fake network layer. `fetch` inside the preview never leaves the browser.

export const USERS = [
  { id: 1, name: 'Ada Lovelace', email: 'ada@example.com' },
  { id: 2, name: 'Grace Hopper', email: 'grace@example.com' },
  { id: 3, name: 'Alan Turing', email: 'alan@example.com' },
  { id: 4, name: 'Margaret Hamilton', email: 'margaret@example.com' },
  { id: 5, name: 'Linus Torvalds', email: 'linus@example.com' },
  { id: 6, name: 'Barbara Liskov', email: 'barbara@example.com' },
]

const FRUITS = ['apple', 'apricot', 'avocado', 'banana', 'blackberry', 'blueberry', 'cherry', 'coconut', 'grape', 'grapefruit', 'kiwi', 'lemon', 'lime', 'mango', 'orange', 'papaya', 'peach', 'pear', 'pineapple', 'plum', 'raspberry', 'strawberry', 'watermelon']

const abortError = () => new DOMException('The operation was aborted.', 'AbortError')

// handler(url, options) -> { json, ok = true, status, delay = 0, error }
export function makeFetch(handler) {
  return (input, opts = {}) =>
    new Promise((resolve, reject) => {
      const url = typeof input === 'string' ? input : String(input?.url ?? input)
      let r
      try {
        r = handler(url, opts) || {}
      } catch (e) {
        reject(e)
        return
      }
      const { delay = 0, ok = true, json = null, error } = r
      const status = r.status ?? (ok ? 200 : 500)
      const signal = opts.signal
      if (signal?.aborted) return reject(abortError())
      const timer = setTimeout(() => {
        if (error) reject(new TypeError(error))
        else resolve({ ok, status, json: async () => json, text: async () => JSON.stringify(json) })
      }, delay)
      signal?.addEventListener('abort', () => {
        clearTimeout(timer)
        reject(abortError())
      })
    })
}

export function defaultHandler(url) {
  const u = new URL(url, location.origin)
  const delay = 300 + Math.random() * 500
  if (u.pathname === '/api/users') return { json: USERS, delay }
  const m = u.pathname.match(/^\/api\/users\/(\d+)$/)
  if (m) {
    const user = USERS.find((x) => x.id === Number(m[1]))
    return user ? { json: user, delay } : { ok: false, status: 404, json: { message: 'Not found' }, delay }
  }
  if (u.pathname === '/api/search') {
    const q = (u.searchParams.get('q') || '').toLowerCase()
    return { json: q ? FRUITS.filter((f) => f.includes(q)) : [], delay }
  }
  return { ok: false, status: 404, json: { message: 'Unknown endpoint' } }
}

export function makeStorage() {
  let data = {}
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v)
    },
    removeItem: (k) => {
      delete data[k]
    },
    clear: () => {
      data = {}
    },
    key: (i) => Object.keys(data)[i] ?? null,
    get length() {
      return Object.keys(data).length
    },
  }
}
