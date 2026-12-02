import { useEffect, useMemo, useRef, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { javascript } from '@codemirror/lang-javascript'
import { keymap } from '@codemirror/view'
import { Prec } from '@codemirror/state'
import { vscodeDark } from '@uiw/codemirror-theme-vscode'
import Markdown from '../lib/Markdown.jsx'
import Runner from '../components/Runner.jsx'
import { problems } from '../lib/content.js'
import { read, remove, useProgress, useStored, write } from '../lib/store.js'
import { formatClock, useStopwatch } from '../lib/stopwatch.js'

export default function Problem({ problem }) {
  const [code, setCode] = useStored('code:' + problem.id, problem.starter)
  const [progress, setProgress] = useProgress()
  const [leftTab, setLeftTab] = useState('description')
  const [outTab, setOutTab] = useState('tests')
  const [results, setResults] = useState(null)
  const [compileError, setCompileError] = useState(null)
  const [logs, setLogs] = useState([])
  const [busy, setBusy] = useState(null) // null | 'run' | 'test'
  const [testProgress, setTestProgress] = useState(null)
  const [crashed] = useState(() => read('running:' + problem.id, false))
  const runner = useRef(null)

  const index = problems.indexOf(problem)
  const prev = problems[index - 1]
  const next = problems[index + 1]
  const solved = !!progress.solved[problem.id]
  const passed = results ? results.filter((r) => r.pass).length : 0

  async function run(withTests) {
    setBusy(withTests ? 'test' : 'run')
    setLogs([])
    setTestProgress(null)
    // If the candidate's code hangs the tab (infinite loop), this flag survives
    // the reload so we don't auto-run the same code again.
    write('running:' + problem.id, true)
    const res = await runner.current.run({ code, tests: withTests ? problem.tests : null })
    if (res.aborted) return
    remove('running:' + problem.id)
    setBusy(null)
    setCompileError(res.compileError ?? null)
    if (res.compileError) setOutTab('tests')
    if (withTests && res.results) {
      setResults(res.results)
      setOutTab('tests')
      if (res.results.length > 0 && res.results.every((r) => r.pass) && !solved) {
        setProgress((p) => ({ ...p, solved: { ...p.solved, [problem.id]: true } }))
      }
    }
  }

  // Keep a ref to the latest run() so the editor keymap (created once) and the
  // mount effect never call a stale closure.
  const runRef = useRef(run)
  useEffect(() => {
    runRef.current = run
  })

  useEffect(() => {
    if (!crashed) runRef.current(false)
  }, [crashed])

  const extensions = useMemo(
    () => [
      javascript({ jsx: true, typescript: true }),
      Prec.highest(
        keymap.of([
          { key: 'Mod-Enter', run: () => (runRef.current(false), true) },
          { key: 'Shift-Mod-Enter', run: () => (runRef.current(true), true) },
        ]),
      ),
    ],
    [],
  )

  function reset() {
    if (window.confirm('Discard your code and restore the starter?')) {
      setCode(problem.starter)
      setResults(null)
    }
  }

  function showSolution() {
    if (leftTab === 'solution' || solved || window.confirm('Open the reference solution? You learn far more from 10 more minutes of struggling first.')) setLeftTab('solution')
  }

  return (
    <div className="workspace">
      <header className="ws-header">
        <a href="#/practice" className="back">
          ← Problems
        </a>
        <strong>
          {index + 1}. {problem.title}
        </strong>
        <span className={`level ${problem.difficulty.toLowerCase()}`}>{problem.difficulty}</span>
        {solved && <span className="badge ok">Solved</span>}
        <span className="spacer" />
        <Timer id={problem.id} target={problem.time} />
        {prev && (
          <a className="btn ghost" href={`#/practice/${prev.id}`}>
            Prev
          </a>
        )}
        {next && (
          <a className="btn ghost" href={`#/practice/${next.id}`}>
            Next
          </a>
        )}
      </header>

      <section className="ws-left">
        <div className="tabs">
          <button className={leftTab === 'description' ? 'tab active' : 'tab'} onClick={() => setLeftTab('description')}>
            Description
          </button>
          <button className={leftTab === 'solution' ? 'tab active' : 'tab'} onClick={showSolution}>
            Solution
          </button>
        </div>
        <div className="pane-scroll">
          {leftTab === 'description' ? (
            <>
              <Markdown>{problem.description}</Markdown>
              <p className="muted small">
                Available imports: <code>react</code>, <code>react-dom</code>. <code>fetch</code> and <code>localStorage</code> are sandboxed fakes. The preview runs in <code>StrictMode</code> with a development
                build of React 19.
              </p>
            </>
          ) : (
            <>
              <Markdown>{'```jsx\n' + problem.solution + '```'}</Markdown>
              {problem.notes && <Markdown>{problem.notes}</Markdown>}
            </>
          )}
        </div>
      </section>

      <section className="ws-editor">
        <div className="toolbar">
          <button className="btn primary" disabled={!!busy} onClick={() => run(false)} title="Ctrl/Cmd + Enter">
            {busy === 'run' ? 'Running…' : 'Run'}
          </button>
          <button className="btn success" disabled={!!busy} onClick={() => run(true)} title="Ctrl/Cmd + Shift + Enter">
            {busy === 'test' ? `Testing… ${testProgress ? `${testProgress.done}/${testProgress.total}` : ''}` : 'Run tests'}
          </button>
          <span className="muted small">Ctrl+Enter runs · Ctrl+Shift+Enter tests</span>
          <span className="spacer" />
          <button className="btn ghost" onClick={reset}>
            Reset code
          </button>
        </div>
        <div className="editor">
          <CodeMirror value={code} onChange={setCode} theme={vscodeDark} extensions={extensions} height="100%" basicSetup={{ autocompletion: false, tabSize: 2 }} />
        </div>
      </section>

      <section className="ws-preview">
        <div className="tabs">
          <span className="tab static">Preview</span>
        </div>
        {crashed && busy === null && results === null && logs.length === 0 && (
          <div className="warn-banner">The last run never finished — probably an infinite loop or an effect that keeps setting state. Fix the code, then press Run.</div>
        )}
        <Runner ref={runner} onConsole={(m) => setLogs((l) => (l.length > 300 ? l : [...l, m]))} onProgress={setTestProgress} />
      </section>

      <section className="ws-output">
        <div className="tabs">
          <button className={outTab === 'tests' ? 'tab active' : 'tab'} onClick={() => setOutTab('tests')}>
            Tests {results && `(${passed}/${results.length})`}
          </button>
          <button className={outTab === 'console' ? 'tab active' : 'tab'} onClick={() => setOutTab('console')}>
            Console {logs.length > 0 && `(${logs.length})`}
          </button>
        </div>
        <div className="pane-scroll">
          {outTab === 'tests' ? (
            compileError ? (
              <pre className="compile-error">{compileError}</pre>
            ) : results ? (
              <>
                <p className={passed === results.length ? 'summary pass' : 'summary fail'}>{passed === results.length ? `All ${results.length} tests passed.` : `${passed} of ${results.length} tests passed.`}</p>
                {results.map((r, i) => (
                  <div key={i} className={r.pass ? 'test pass' : 'test fail'}>
                    <span className="mark">{r.pass ? '✓' : '✗'}</span>
                    <div>
                      {r.name}
                      {r.error && <pre>{r.error}</pre>}
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <p className="muted">Run the tests when the preview behaves the way the description says.</p>
            )
          ) : logs.length ? (
            logs.map((l, i) => (
              <pre key={i} className={`log ${l.level}`}>
                {l.text}
              </pre>
            ))
          ) : (
            <p className="muted">console.log output and React warnings show up here.</p>
          )}
        </div>
      </section>
    </div>
  )
}

// Persisted stopwatch: keeps counting across reloads until you pause it.
function Timer({ id, target }) {
  const { ms, running, start, pause, reset } = useStopwatch('time:problem:' + id)
  const over = ms > target * 60_000

  if (!running && ms === 0) {
    return (
      <button className="btn ghost" onClick={start}>
        Start timer · target {target} min
      </button>
    )
  }
  return (
    <>
      <span className={over ? 'clock over' : 'clock'} title="Time spent on this problem (saved)">
        {formatClock(ms)} <span className="muted">/ {target}:00</span>
      </span>
      <button className="btn ghost" onClick={running ? pause : start}>
        {running ? 'Pause' : 'Resume'}
      </button>
      <button className="btn ghost" onClick={() => reset(false)} title="Reset timer">
        ↺
      </button>
    </>
  )
}
