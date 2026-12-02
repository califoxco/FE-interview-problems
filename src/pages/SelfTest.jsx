import { useRef, useState } from 'react'
import Runner from '../components/Runner.jsx'
import { problems as allProblems } from '../lib/content.js'
import { useRoute } from '../lib/store.js'

// Maintenance page (#/selftest): proves every reference solution passes its
// tests and every starter fails at least one.
export default function SelfTest() {
  const runner = useRef(null)
  const only = useRoute()[1]
  const problems = only ? allProblems.filter((p) => p.id === only) : allProblems
  const [rows, setRows] = useState([])
  const [state, setState] = useState('idle')

  async function start() {
    setState('running')
    setRows([])
    for (const p of problems) {
      const sol = await runner.current.run({ code: p.solution, tests: p.tests })
      const st = await runner.current.run({ code: p.starter, tests: p.tests })
      const solFails = sol.compileError ? [{ name: 'compile', error: sol.compileError }] : sol.results.filter((r) => !r.pass)
      const starterPasses = !st.compileError && st.results.every((r) => r.pass)
      setRows((r) => [...r, { id: p.id, total: sol.results?.length ?? 0, solFails, starterPasses }])
    }
    setState('done')
  }

  const bad = rows.filter((r) => r.solFails.length || r.starterPasses)
  return (
    <div className="page">
      <h1>Self-test</h1>
      <button className="btn primary" onClick={start} disabled={state === 'running'}>
        Run all
      </button>
      <p id="selftest-status">
        {state === 'done' ? `DONE: ${rows.length - bad.length}/${rows.length} problems OK` : state === 'running' ? `RUNNING ${rows.length}/${problems.length}` : 'idle'}
      </p>
      {rows.map((r) => (
        <div key={r.id} className={r.solFails.length || r.starterPasses ? 'test fail' : 'test pass'}>
          <span className="mark">{r.solFails.length || r.starterPasses ? '✗' : '✓'}</span>
          <div>
            {r.id} — {r.total} tests
            {r.starterPasses && <pre>STARTER PASSES ALL TESTS</pre>}
            {r.solFails.map((f, i) => (
              <pre key={i}>
                SOLUTION FAILS: {f.name}: {f.error}
              </pre>
            ))}
          </div>
        </div>
      ))}
      <div style={{ height: 300, marginTop: 20, border: '1px solid #333', display: 'flex' }}>
        <Runner ref={runner} />
      </div>
    </div>
  )
}
