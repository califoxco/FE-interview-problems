import { useEffect, useImperativeHandle, useRef } from 'react'

// Hosts the sandbox iframe. Each run() swaps in a fresh iframe for a clean
// slate, waits for its "ready" message, sends the code, and resolves on "done".
//
// The iframe is created imperatively instead of being rendered by React: code
// in the preview can take focus, and letting React unmount a focused iframe
// makes it try to restore focus into a document that no longer exists.
// (React 19: `ref` is a plain prop — no forwardRef.)
export default function Runner({ ref, onConsole, onProgress }) {
  const host = useRef(null)
  const frame = useRef(null)
  const pending = useRef(null)
  const handlers = useRef({ onConsole, onProgress })
  useEffect(() => {
    handlers.current = { onConsole, onProgress }
  })

  useImperativeHandle(
    ref,
    () => ({
      run(payload) {
        return new Promise((resolve) => {
          pending.current?.resolve({ aborted: true })
          if (document.activeElement === frame.current) frame.current.blur()
          // Remember where focus was so the editor gets it back after the run.
          pending.current = { payload, resolve, sent: false, focused: document.activeElement }
          const iframe = document.createElement('iframe')
          iframe.src = '/runner.html'
          iframe.title = 'Preview'
          iframe.className = 'preview-frame'
          frame.current = iframe
          host.current.replaceChildren(iframe)
        })
      },
    }),
    [],
  )

  useEffect(() => {
    function onMessage(e) {
      if (e.data?.source !== 'runner' || !frame.current || e.source !== frame.current.contentWindow) return
      const p = pending.current
      if (e.data.type === 'ready') {
        if (p && !p.sent) {
          p.sent = true
          e.source.postMessage({ type: 'run', ...p.payload }, '*')
        } else if (p) {
          // A second "ready" means the preview page navigated or reloaded mid-run.
          pending.current = null
          p.resolve({ compileError: 'The preview page reloaded while your code was running (for example a link or form navigated away). Run again.' })
        }
      } else if (e.data.type === 'console') handlers.current.onConsole?.(e.data)
      else if (e.data.type === 'progress') handlers.current.onProgress?.(e.data)
      else if (e.data.type === 'done' && p) {
        pending.current = null
        if (document.activeElement === frame.current) {
          frame.current.blur()
          if (p.focused?.isConnected && p.focused !== document.body) p.focused.focus()
        }
        p.resolve(e.data)
      }
    }
    window.addEventListener('message', onMessage)
    return () => {
      window.removeEventListener('message', onMessage)
      pending.current?.resolve({ aborted: true })
      pending.current = null
    }
  }, [])

  return <div ref={host} className="preview-host" />
}
