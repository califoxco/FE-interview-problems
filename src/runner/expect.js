// A tiny Jest-compatible subset of expect(), enough for the practice problems.

function isEqual(a, b) {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const ka = Object.keys(a)
  const kb = Object.keys(b)
  if (ka.length !== kb.length) return false
  return ka.every((k) => isEqual(a[k], b[k]))
}

const norm = (s) => (s ?? '').replace(/\s+/g, ' ').trim()

function show(v) {
  if (typeof Element !== 'undefined' && v instanceof Element) {
    const t = norm(v.textContent)
    return `<${v.tagName.toLowerCase()}>${t ? ` "${t.slice(0, 60)}"` : ''}`
  }
  if (typeof v === 'function') return v.mock ? '[mock function]' : '[function]'
  if (typeof v === 'string') return JSON.stringify(v)
  try {
    const s = JSON.stringify(v)
    return s === undefined ? String(v) : s.length > 200 ? s.slice(0, 200) + '…' : s
  } catch {
    return String(v)
  }
}

const isEl = (v) => typeof Element !== 'undefined' && v instanceof Element
const needEl = (v) => {
  if (!isEl(v)) throw new Error(`Expected a DOM element but received ${show(v)}`)
}

const matchers = {
  toBe: (r, e) => [Object.is(r, e), `to be ${show(e)}`],
  toEqual: (r, e) => [isEqual(r, e), `to equal ${show(e)}`],
  toBeTruthy: (r) => [!!r, 'to be truthy'],
  toBeFalsy: (r) => [!r, 'to be falsy'],
  toBeNull: (r) => [r === null, 'to be null'],
  toBeUndefined: (r) => [r === undefined, 'to be undefined'],
  toBeDefined: (r) => [r !== undefined, 'to be defined'],
  toBeGreaterThan: (r, e) => [r > e, `to be > ${e}`],
  toBeGreaterThanOrEqual: (r, e) => [r >= e, `to be >= ${e}`],
  toBeLessThan: (r, e) => [r < e, `to be < ${e}`],
  toBeLessThanOrEqual: (r, e) => [r <= e, `to be <= ${e}`],
  toContain: (r, e) => [r != null && (typeof r === 'string' ? r.includes(e) : Array.from(r).includes(e)), `to contain ${show(e)}`],
  toHaveLength: (r, e) => [r != null && r.length === e, `to have length ${e} (actual length: ${r?.length})`],
  toMatch: (r, e) => [typeof r === 'string' && (e instanceof RegExp ? e.test(r) : r.includes(e)), `to match ${e}`],
  toThrow: (r) => {
    let threw = false
    try {
      r()
    } catch {
      threw = true
    }
    return [threw, 'to throw']
  },
  // DOM
  toBeInTheDocument: (r) => [isEl(r) && r.ownerDocument.contains(r), 'to be in the document'],
  toHaveTextContent: (r, e) => {
    needEl(r)
    const t = norm(r.textContent)
    return [e instanceof RegExp ? e.test(t) : t.includes(String(e)), `to have text content ${show(e)} (actual: "${t.slice(0, 80)}")`]
  },
  toHaveValue: (r, e) => {
    needEl(r)
    const v = r.type === 'number' && r.value !== '' ? Number(r.value) : r.value
    return [isEqual(v, e), `to have value ${show(e)} (actual: ${show(v)})`]
  },
  toBeDisabled: (r) => (needEl(r), [r.disabled === true, 'to be disabled']),
  toBeEnabled: (r) => (needEl(r), [r.disabled !== true, 'to be enabled']),
  toBeChecked: (r) => (needEl(r), [r.checked === true, 'to be checked']),
  toHaveFocus: (r) => (needEl(r), [r.ownerDocument.activeElement === r, 'to have focus']),
  toHaveClass: (r, e) => (needEl(r), [r.classList.contains(e), `to have class "${e}" (actual: "${r.className}")`]),
  toHaveAttribute: (r, name, value) => {
    needEl(r)
    const has = r.hasAttribute(name)
    return [value === undefined ? has : has && r.getAttribute(name) === String(value), `to have attribute ${name}${value === undefined ? '' : `="${value}"`} (actual: ${show(r.getAttribute(name))})`]
  },
  // mocks
  toHaveBeenCalled: (r) => [r.mock.calls.length > 0, 'to have been called'],
  toHaveBeenCalledTimes: (r, n) => [r.mock.calls.length === n, `to have been called ${n} time(s) (actual: ${r.mock.calls.length})`],
  toHaveBeenCalledWith: (r, ...args) => [r.mock.calls.some((c) => isEqual(c, args)), `to have been called with ${show(args)} (calls: ${show(r.mock.calls)})`],
}

export function expect(received) {
  const build = (negate) => {
    const api = {}
    for (const [name, matcher] of Object.entries(matchers)) {
      api[name] = (...args) => {
        const [pass, desc] = matcher(received, ...args)
        if (!!pass === negate) throw new Error(`Expected ${show(received)} ${negate ? 'not ' : ''}${desc}`)
      }
    }
    return api
  }
  const api = build(false)
  api.not = build(true)
  return api
}

export function fn(impl) {
  const mock = (...args) => {
    mock.mock.calls.push(args)
    return impl ? impl(...args) : undefined
  }
  mock.mock = { calls: [] }
  return mock
}
