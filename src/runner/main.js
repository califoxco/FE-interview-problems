// Runs inside the preview iframe: compiles the candidate's code with Babel,
// renders it with the real React 19, and (optionally) runs the problem's tests.
import * as ReactNS from 'react'
import * as ReactDOMNS from 'react-dom'
import * as ReactDOMClientNS from 'react-dom/client'
import * as JsxNS from 'react/jsx-runtime'
import * as JsxDevNS from 'react/jsx-dev-runtime'
import { transform } from '@babel/standalone'
import * as tl from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { expect, fn } from './expect.js'
import { makeFetch, defaultHandler, makeStorage } from './api.js'

const React = ReactNS.default ?? ReactNS
const { createRoot } = ReactDOMClientNS.default ?? ReactDOMClientNS
const { flushSync } = ReactDOMNS.default ?? ReactDOMNS
const h = React.createElement

const send = (msg) => parent.postMessage({ source: 'runner', ...msg }, '*')

// ---- console forwarding -------------------------------------------------
function fmt(v) {
  if (typeof v === 'string') return v
  if (v instanceof Error) return v.message
  if (v instanceof Element) return `<${v.tagName.toLowerCase()}>`
  try {
    const s = JSON.stringify(v)
    return s === undefined ? String(v) : s
  } catch {
    return String(v)
  }
}
function fmtArgs(args) {
  args = [...args]
  if (typeof args[0] === 'string' && /%[sodc]/.test(args[0])) {
    let i = 1
    const first = args[0].replace(/%[sodc]/g, (m) => (m === '%c' ? (i++, '') : i < args.length ? fmt(args[i++]) : m))
    args = [first, ...args.slice(i)]
  }
  return args.map(fmt).join(' ').slice(0, 2000)
}
for (const level of ['log', 'info', 'warn', 'error']) {
  const orig = console[level].bind(console)
  console[level] = (...args) => {
    orig(...args)
    send({ type: 'console', level, text: fmtArgs(args) })
  }
}
window.addEventListener('error', (e) => send({ type: 'console', level: 'error', text: 'Uncaught: ' + e.message }))
window.addEventListener('unhandledrejection', (e) => {
  if (e.reason?.name === 'AbortError') return
  send({ type: 'console', level: 'error', text: 'Unhandled rejection: ' + fmt(e.reason) })
})

// ---- focus events without window focus -----------------------------------
// Browsers only dispatch focus/blur events to a document that holds window
// focus. While tests run, focus is usually in the editor (the parent page), so
// element.focus() here would change activeElement silently — and user-event,
// which hooks inputs on their first focus event, would never see them. Fill in
// the missing events so tests behave the same wherever the real focus is.
{
  const nativeFocus = HTMLElement.prototype.focus
  const nativeBlur = HTMLElement.prototype.blur
  const emitBlur = (el, related) => {
    el.dispatchEvent(new FocusEvent('blur', { relatedTarget: related }))
    el.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: related }))
  }
  HTMLElement.prototype.focus = function (...args) {
    const prev = document.activeElement
    let fired = false
    const mark = () => (fired = true)
    this.addEventListener('focus', mark, true)
    nativeFocus.apply(this, args)
    this.removeEventListener('focus', mark, true)
    if (fired || prev === this || document.activeElement !== this) return
    if (prev && prev !== document.body) emitBlur(prev, this)
    this.dispatchEvent(new FocusEvent('focus', { relatedTarget: prev }))
    this.dispatchEvent(new FocusEvent('focusin', { bubbles: true, relatedTarget: prev }))
  }
  HTMLElement.prototype.blur = function () {
    const wasActive = document.activeElement === this
    let fired = false
    const mark = () => (fired = true)
    this.addEventListener('blur', mark, true)
    nativeBlur.call(this)
    this.removeEventListener('blur', mark, true)
    if (!fired && wasActive && document.activeElement !== this) emitBlur(this, null)
  }
}

// ---- native form submits ---------------------------------------------------
// A <form> submitted without preventDefault() (and without a React 19 action)
// reloads the page. Here that would wipe the preview, so block it and say so.
// React's own handlers run before this listener, so defaultPrevented is final.
window.addEventListener('submit', (e) => {
  if (e.defaultPrevented) return
  e.preventDefault()
  console.warn('A form was submitted without e.preventDefault() (or a form action). In a real page this reloads the browser and loses all state.')
})

// ---- sandboxed globals --------------------------------------------------
function installGlobals() {
  window.fetch = makeFetch(defaultHandler)
  Object.defineProperty(window, 'localStorage', { value: makeStorage(), configurable: true, writable: true })
}
installGlobals()

tl.configure({
  asyncUtilTimeout: 2000,
  getElementError: (message) => {
    const err = new Error(String(message).split('\n')[0])
    err.name = 'TestingLibraryElementError'
    return err
  },
})

// ---- compile + evaluate -------------------------------------------------
const esm = (ns) => ({ ...ns, ...(ns.default && typeof ns.default === 'object' ? ns.default : {}), default: ns.default ?? ns, __esModule: true })
const MODULES = {
  react: esm(ReactNS),
  'react-dom': esm(ReactDOMNS),
  'react-dom/client': esm(ReactDOMClientNS),
  'react/jsx-runtime': esm(JsxNS),
  'react/jsx-dev-runtime': esm(JsxDevNS),
}
function requireShim(name) {
  if (MODULES[name]) return MODULES[name]
  throw new Error(`Cannot import "${name}". Only "react" and "react-dom" are available here.`)
}

function compile(code, filename) {
  return transform(code, {
    filename,
    presets: [['react', { runtime: 'automatic' }], 'typescript'],
    plugins: ['transform-modules-commonjs'],
    sourceType: 'module',
  }).code
}

function evaluate(code) {
  const compiled = compile(code, 'App.tsx')
  const module = { exports: {} }
  new Function('require', 'module', 'exports', compiled)(requireShim, module, module.exports)
  return module.exports
}

function showError(title, err) {
  const el = document.getElementById('__error')
  el.style.display = 'block'
  el.textContent = `${title}\n\n${err?.message ?? err}`
}

class ErrorBoundary extends React.Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (this.state.error) {
      return h('pre', { style: { color: '#b71c1c', background: '#fdecea', padding: 12, borderRadius: 8, whiteSpace: 'pre-wrap', fontSize: 12 } }, 'Render error: ' + this.state.error.message)
    }
    return this.props.children
  }
}

function preview(mod) {
  const rootEl = document.getElementById('root')
  const App = mod.default
  if (typeof App !== 'function') {
    rootEl.innerHTML = '<p id="__note">No default-exported component to preview. This problem is checked by its tests — press “Run tests”.</p>'
    return
  }
  // React renders nothing — and reports nothing — when a component returns
  // undefined (e.g. a line break right after `return`). Notice it and say so.
  let returnedUndefined = false
  const isClass = !!App.prototype?.isReactComponent
  const Probe = isClass
    ? App
    : function AppProbe(props) {
        const out = App(props)
        if (out === undefined) returnedUndefined = true
        return out
      }
  flushSync(() => createRoot(rootEl).render(h(React.StrictMode, null, h(ErrorBoundary, null, h(Probe)))))

  // Nothing on screen (portals render outside #root, so check the whole body).
  const isEmpty = () => rootEl.childNodes.length === 0 && [...document.body.children].every((el) => el === rootEl || el.id.startsWith('__') || el.tagName === 'SCRIPT')
  if (!isEmpty()) return
  const text = returnedUndefined
    ? 'Your component returned undefined, so React rendered nothing. Check for a line break right after `return` (JavaScript ends the statement there — write `return (` and start the JSX inside the parentheses), or a missing `return`.'
    : 'Your component rendered nothing (it returned null, false or an empty fragment).'
  if (returnedUndefined) console.warn(text)
  const note = document.createElement('p')
  note.id = '__note'
  note.textContent = text
  document.body.insertBefore(note, rootEl)
  // Remove the note if something shows up later (data loaded, state changed).
  const observer = new MutationObserver(() => {
    if (isEmpty()) return
    observer.disconnect()
    note.remove()
  })
  observer.observe(document.body, { childList: true, subtree: true })
}

// ---- test runner --------------------------------------------------------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function runTests(mod, testsCode, source) {
  const tests = []
  const test = (name, f) => tests.push({ name, f })
  let mounted = []
  let currentUser = userEvent.setup()
  const user = new Proxy({}, { get: (_, k) => currentUser[k] })

  const render = (element) => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    const wrap = (el) => h(React.StrictMode, null, el)
    flushSync(() => root.render(wrap(element)))
    mounted.push({ root, container })
    return {
      container,
      rerender: (el) => flushSync(() => root.render(wrap(el))),
      unmount: () => root.unmount(),
    }
  }
  const cleanup = () => {
    for (const { root, container } of mounted) {
      try {
        root.unmount()
      } catch {}
      container.remove()
    }
    mounted = []
  }

  const scope = {
    test,
    it: test,
    expect,
    fn,
    render,
    screen: tl.screen,
    within: tl.within,
    waitFor: tl.waitFor,
    fireEvent: tl.fireEvent,
    user,
    sleep,
    mockFetch: (handler) => {
      window.fetch = makeFetch(handler)
    },
    App: mod.default,
    mod,
    source,
    React,
  }

  try {
    const compiled = compile(testsCode, 'tests.tsx')
    new Function('require', 'module', 'exports', ...Object.keys(scope), compiled)(requireShim, { exports: {} }, {}, ...Object.values(scope))
  } catch (err) {
    return [{ name: 'Test file failed to load', pass: false, error: String(err?.message ?? err) }]
  }

  const results = []
  for (const t of tests) {
    installGlobals()
    currentUser = userEvent.setup()
    const started = performance.now()
    let error = null
    try {
      await Promise.race([Promise.resolve().then(t.f), sleep(8000).then(() => Promise.reject(new Error('Test timed out after 8s')))])
    } catch (err) {
      error = String(err?.message ?? err).slice(0, 700)
    }
    cleanup()
    results.push({ name: t.name, pass: !error, error, ms: Math.round(performance.now() - started) })
    send({ type: 'progress', done: results.length, total: tests.length })
  }
  installGlobals()
  return results
}

// ---- protocol -----------------------------------------------------------
window.addEventListener('message', async (e) => {
  const m = e.data
  if (!m || m.type !== 'run') return
  let mod
  try {
    mod = evaluate(m.code)
  } catch (err) {
    showError('Your code failed to compile or threw while loading:', err)
    send({ type: 'done', compileError: String(err?.message ?? err) })
    return
  }
  if (m.tests == null) {
    preview(mod)
    send({ type: 'done' })
    return
  }
  const results = await runTests(mod, m.tests, m.code)
  try {
    preview(mod)
  } catch {}
  send({ type: 'done', results })
})

send({ type: 'ready' })
