import { useEffect, useMemo, useState } from 'react'
import { read, useStored, write } from './store.js'

// A stopwatch whose state is { elapsed, startedAt } in the persisted store.
// While running we only store *when it started*, so nothing is written per
// tick and the time is still right after a reload.
const ZERO = { elapsed: 0, startedAt: null }

export const stopwatchMs = (key) => read(key, ZERO).elapsed

export function formatClock(ms) {
  const secs = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = String(secs % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${String(m).padStart(2, '0')}:${s}`
}

export function useStopwatch(key) {
  const [sw] = useStored(key, ZERO)
  const [now, setNow] = useState(() => Date.now())
  const running = sw.startedAt != null

  useEffect(() => {
    if (!running) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [running])

  const controls = useMemo(() => {
    const get = () => read(key, ZERO)
    return {
      start() {
        const s = get()
        if (s.startedAt == null) write(key, { ...s, startedAt: Date.now() })
      },
      pause() {
        const s = get()
        if (s.startedAt != null) write(key, { elapsed: s.elapsed + Math.max(0, Date.now() - s.startedAt), startedAt: null })
      },
      // Start counting from now, dropping any open interval left by a closed tab.
      restart: () => write(key, { elapsed: get().elapsed, startedAt: Date.now() }),
      reset: (keepRunning = false) => write(key, { elapsed: 0, startedAt: keepRunning ? Date.now() : null }),
    }
  }, [key])

  const ms = sw.elapsed + (running ? Math.max(0, now - sw.startedAt) : 0)
  return { ms, running, ...controls }
}
