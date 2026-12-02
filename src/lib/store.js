import { useCallback, useMemo, useSyncExternalStore } from 'react'

// All progress lives in localStorage (instant, works offline) and is mirrored
// to a JSON file on disk through the dev server (/__state), so it survives a
// cleared browser and is shared with your phone. Newest timestamp wins per key.
//
// useSyncExternalStore is the modern way to subscribe to something outside
// React — no useEffect + useState mirroring.
const PREFIX = 'rip:'
const STAMPS = PREFIX + '__ts'
const LOCAL_ONLY = /^(running:|scroll:|font$|__ts$)/ // per-device, never synced

const listeners = new Set()
const notify = () => listeners.forEach((l) => l())

function subscribe(listener) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function parse(raw, fallback) {
  if (raw == null) return fallback
  try {
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

// ---- disk sync ------------------------------------------------------------
let stamps = parse(localStorage.getItem(STAMPS), {})
const dirty = new Set()
let flushTimer

let syncInfo = { status: 'connecting', urls: [] }
const infoListeners = new Set()
function setSyncInfo(patch) {
  syncInfo = { ...syncInfo, ...patch }
  infoListeners.forEach((l) => l())
}

const saveStamps = () => localStorage.setItem(STAMPS, JSON.stringify(stamps))

function touch(key) {
  if (LOCAL_ONLY.test(key)) return
  stamps[key] = Date.now()
  saveStamps()
  dirty.add(key)
  clearTimeout(flushTimer)
  flushTimer = setTimeout(flush, 700)
}

function payload() {
  const entries = {}
  for (const key of dirty) entries[key] = { v: localStorage.getItem(PREFIX + key), t: stamps[key] ?? Date.now() }
  return JSON.stringify({ entries })
}

async function flush() {
  if (!dirty.size) return
  const keys = [...dirty]
  const body = payload()
  dirty.clear()
  try {
    const res = await fetch('/__state', { method: 'POST', body })
    if (!res.ok) throw new Error('sync failed')
    setSyncInfo({ status: 'synced' })
  } catch {
    keys.forEach((k) => dirty.add(k))
    setSyncInfo({ status: 'offline' })
  }
}

export async function pull() {
  try {
    const res = await fetch('/__state')
    if (!res.ok) throw new Error('sync failed')
    const { state, urls } = await res.json()
    let changed = false
    for (const [key, entry] of Object.entries(state)) {
      if (LOCAL_ONLY.test(key) || entry.t <= (stamps[key] ?? 0)) continue
      if (entry.v == null) localStorage.removeItem(PREFIX + key)
      else localStorage.setItem(PREFIX + key, entry.v)
      stamps[key] = entry.t
      changed = true
    }
    // Push anything this browser has that the disk copy lacks or has older.
    for (let i = 0; i < localStorage.length; i++) {
      const full = localStorage.key(i)
      if (!full.startsWith(PREFIX)) continue
      const key = full.slice(PREFIX.length)
      if (LOCAL_ONLY.test(key)) continue
      if (!stamps[key]) stamps[key] = Date.now()
      if (!state[key] || stamps[key] > state[key].t) dirty.add(key)
    }
    saveStamps()
    setSyncInfo({ status: 'synced', urls })
    if (changed) notify()
    flush()
  } catch {
    setSyncInfo({ status: 'offline' })
  }
}

pull()
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) pull()
})
window.addEventListener('pagehide', () => {
  if (dirty.size) navigator.sendBeacon('/__state', payload())
})

export function useSyncInfo() {
  return useSyncExternalStore(
    (l) => {
      infoListeners.add(l)
      return () => infoListeners.delete(l)
    },
    () => syncInfo,
  )
}

// ---- key/value API --------------------------------------------------------
export const read = (key, fallback) => parse(localStorage.getItem(PREFIX + key), fallback)

export function write(key, value) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value))
  touch(key)
  notify()
}

export function remove(key) {
  localStorage.removeItem(PREFIX + key)
  touch(key) // synced as a tombstone
  notify()
}

export function resetAll() {
  const keys = []
  for (let i = 0; i < localStorage.length; i++) {
    const full = localStorage.key(i)
    if (full.startsWith(PREFIX) && full !== STAMPS) keys.push(full.slice(PREFIX.length))
  }
  keys.forEach(remove)
}

export function useStored(key, fallback) {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(PREFIX + key))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(() => parse(raw, fallback), [raw])
  const set = useCallback((next) => write(key, typeof next === 'function' ? next(read(key, fallback)) : next), [key]) // eslint-disable-line
  return [value, set]
}

const EMPTY = { quiz: {}, solved: {}, read: {} }
export function useProgress() {
  const [progress, setProgress] = useStored('progress', EMPTY)
  return [{ ...EMPTY, ...progress }, setProgress]
}

export const quizPassed = (progress, lesson) => {
  const q = progress.quiz[lesson.id]
  return !!q && q.total > 0 && q.score / q.total >= 0.8
}

// ---- hash router ------------------------------------------------------------
const subscribeHash = (l) => {
  window.addEventListener('hashchange', l)
  return () => window.removeEventListener('hashchange', l)
}
export function useRoute() {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash)
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean)
}
