import { useEffect, useState } from 'react'
import { lessons, problems } from './lib/content.js'
import { quizPassed, useProgress, useRoute, useSyncInfo, write } from './lib/store.js'
import Plan from './pages/Plan.jsx'
import Lesson from './pages/Lesson.jsx'
import Problems from './pages/Problems.jsx'
import Problem from './pages/Problem.jsx'
import SelfTest from './pages/SelfTest.jsx'

const SYNC_LABEL = {
  connecting: 'Connecting…',
  synced: 'Progress saved to disk',
  offline: 'Offline — saved in this browser',
}

export default function App() {
  const [section = 'plan', id] = useRoute()
  const [progress] = useProgress()
  const sync = useSyncInfo()
  const [menuOpen, setMenuOpen] = useState(false)

  const lesson = section === 'learn' ? (lessons.find((l) => l.id === id) ?? lessons[0]) : null
  const problem = section === 'practice' && id ? problems.find((p) => p.id === id) : null

  // Remember the last lesson/problem so the plan page can offer "continue".
  const lastPath = lesson ? `learn/${lesson.id}` : problem ? `practice/${problem.id}` : null
  useEffect(() => {
    if (lastPath) write('last', lastPath)
  }, [lastPath])

  // key={id}: switching problems remounts the page, resetting all its state.
  if (problem) return <Problem key={problem.id} problem={problem} />

  let page
  if (lesson) page = <Lesson key={lesson.id} lesson={lesson} />
  else if (section === 'practice') page = <Problems />
  else if (section === 'selftest') page = <SelfTest />
  else page = <Plan />

  const solved = problems.filter((p) => progress.solved[p.id]).length
  const passed = lessons.filter((l) => quizPassed(progress, l)).length
  const title = lesson ? lesson.title : section === 'practice' ? 'Coding problems' : '2-day plan'

  return (
    <div className={menuOpen ? 'shell menu-open' : 'shell'}>
      <header className="topbar">
        <button className="btn ghost menu-btn" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu" aria-expanded={menuOpen}>
          ☰
        </button>
        <strong>{title}</strong>
      </header>
      <div className="scrim" onClick={() => setMenuOpen(false)} />
      {/* Any tap on a link inside the drawer closes it. */}
      <nav className="sidebar" onClick={() => setMenuOpen(false)}>
        <a className="brand" href="#/">
          React Interview Prep
        </a>
        <a className={section === 'plan' ? 'nav active' : 'nav'} href="#/">
          2-day plan
        </a>
        <div className="nav-head">
          Learn{' '}
          <span>
            {passed}/{lessons.length}
          </span>
        </div>
        {lessons.map((l, i) => (
          <a key={l.id} className={lesson === l ? 'nav active' : 'nav'} href={`#/learn/${l.id}`}>
            <span className={quizPassed(progress, l) ? 'dot ok' : progress.read[l.id] || progress.quiz[l.id] ? 'dot wip' : 'dot'} />
            {i + 1}. {l.title}
          </a>
        ))}
        <div className="nav-head">
          Practice{' '}
          <span>
            {solved}/{problems.length}
          </span>
        </div>
        <a className={section === 'practice' ? 'nav active' : 'nav'} href="#/practice">
          All coding problems
        </a>
        <span className="spacer" />
        <div className={`sync ${sync.status}`}>
          <span className="dot" /> {SYNC_LABEL[sync.status]}
        </div>
      </nav>
      {/* key: a new page gets a fresh scroll container, so it starts at the top. */}
      <main className="content" key={`${section}/${id ?? ''}`}>
        {page}
      </main>
    </div>
  )
}
