import { Suspense, use } from 'react'
import QRCode from 'qrcode'
import { lessons, problems } from '../lib/content.js'
import { quizPassed, read, resetAll, useProgress, useSyncInfo } from '../lib/store.js'
import { stopwatchMs } from '../lib/stopwatch.js'

const L = (id) => ({ kind: 'lesson', id })
const P = (id) => ({ kind: 'problem', id })

const DAYS = [
  {
    title: 'Day 1 — rebuild the muscle memory',
    blocks: [
      { name: 'Block 1 · 75 min · How React actually works + typing JSX again', items: [L('mental-model'), L('syntax'), P('js-warmup'), P('counter'), P('todo-list')] },
      { name: 'Block 2 · 90 min · State without bugs', items: [L('state'), P('accordion'), P('star-rating'), P('signup-form'), P('select-all')] },
      { name: 'Block 3 · 100 min · Effects — unlearning the stacked-useEffect habit', items: [L('effects'), P('cart-refactor'), P('user-list'), P('race-condition'), P('stopwatch')] },
    ],
  },
  {
    title: 'Day 2 — hooks, React 19, then timed mocks',
    blocks: [
      { name: 'Block 4 · 100 min · Refs, memo, context, custom hooks', items: [L('refs-memo'), L('context-hooks'), P('debounce'), P('debounced-search'), P('use-local-storage'), P('modal')] },
      { name: 'Block 5 · 80 min · React 19', items: [L('react-19'), P('action-state'), P('optimistic'), P('use-suspense')] },
      { name: 'Block 6 · 75 min · Mock interview: timer on, no notes, talk out loud', items: [L('game-plan'), P('tic-tac-toe'), P('data-table')] },
    ],
  },
  {
    title: 'Extra — JavaScript from scratch (debounce, Promise.all and friends)',
    blocks: [
      {
        name: 'Block 7 · 100 min · The ones asked most — do these first',
        items: [L('js-utilities'), P('throttle'), P('promise-all'), P('memoize'), P('curry'), P('deep-clone'), P('event-emitter')],
      },
      {
        name: 'Block 8 · 2 h · The rest of the genre',
        items: [P('once-pipe-compose'), P('call-apply-bind'), P('array-polyfills'), P('flatten'), P('deep-equal'), P('classnames'), P('promise-helpers'), P('retry'), P('lru-cache'), P('map-limit')],
      },
    ],
  },
]

const minutes = (ms) => (ms < 60_000 ? (ms > 0 ? '<1 min' : '') : `${Math.round(ms / 60_000)} min`)

export default function Plan() {
  const [progress] = useProgress()
  useSyncInfo() // re-render when a sync brings in timers or code from another device

  const lessonMs = lessons.reduce((sum, l) => sum + stopwatchMs('time:lesson:' + l.id), 0)
  const problemMs = problems.reduce((sum, p) => sum + stopwatchMs('time:problem:' + p.id), 0)
  const passed = lessons.filter((l) => quizPassed(progress, l)).length
  const solved = problems.filter((p) => progress.solved[p.id]).length

  const last = read('last', null)
  const [lastKind, lastId] = last ? last.split('/') : []
  const lastItem = lastKind === 'learn' ? lessons.find((l) => l.id === lastId) : problems.find((p) => p.id === lastId)

  const row = (item) => {
    if (item.kind === 'lesson') {
      const lesson = lessons.find((l) => l.id === item.id)
      const q = progress.quiz[item.id]
      const spent = minutes(stopwatchMs('time:lesson:' + item.id))
      return (
        <li key={item.id}>
          <span className={quizPassed(progress, lesson) ? 'dot ok' : q || progress.read[item.id] ? 'dot wip' : 'dot'} />
          <a href={`#/learn/${lesson.id}`}>Read: {lesson.title}</a>
          <span className="muted small">
            {lesson.minutes} min + quiz{q ? ` · best ${q.score}/${q.total}` : ''}
            {spent && ` · spent ${spent}`}
          </span>
        </li>
      )
    }
    const problem = problems.find((p) => p.id === item.id)
    const spent = minutes(stopwatchMs('time:problem:' + item.id))
    return (
      <li key={item.id}>
        <span className={progress.solved[item.id] ? 'dot ok' : read('code:' + item.id, null) != null ? 'dot wip' : 'dot'} />
        <a href={`#/practice/${problem.id}`}>Code: {problem.title}</a>
        <span className="muted small">
          {problem.difficulty} · {problem.time} min{spent && ` · spent ${spent}`}
        </span>
      </li>
    )
  }

  return (
    <div className="page">
      <h1>Your plan</h1>

      <div className="stats">
        <div>
          <strong>
            {passed}/{lessons.length}
          </strong>
          <span>quizzes passed</span>
        </div>
        <div>
          <strong>
            {solved}/{problems.length}
          </strong>
          <span>problems solved</span>
        </div>
        <div>
          <strong>{minutes(lessonMs) || '0 min'}</strong>
          <span>reading</span>
        </div>
        <div>
          <strong>{minutes(problemMs) || '0 min'}</strong>
          <span>coding (timed)</span>
        </div>
      </div>

      {lastItem && (
        <a className="continue" href={`#/${last}`}>
          <span className="muted small">Continue where you left off</span>
          <strong>{lastItem.title} →</strong>
        </a>
      )}

      <div className="md">
        <p>
          You have five years of React judgement; what has faded is <strong>recall under pressure</strong>: typing a controlled form, an effect with cleanup, or an immutable update without an assistant finishing the line.
          Reading will not fix that. Typing will. So this plan is about 30% reading and 70% writing code from a blank file.
        </p>
        <ul>
          <li>
            <strong>Every problem: type it all</strong>, imports included. No copy-paste from lessons, no AI, no docs for the first attempt.
          </li>
          <li>
            <strong>Start the timer.</strong> If you blow past the target by 50%, open the solution, read it, close it, and retype it from memory.
          </li>
          <li>
            <strong>Say your plan out loud</strong> before coding — state, derived values, handlers. CoderPad interviews are graded on that narration as much as on the result.
          </li>
          <li>
            <strong>Lessons 4 and 7 matter most for you</strong>: the first replaces the stacked-effects habit from your old codebase, the second covers everything since React 19.
          </li>
          <li>The night before: redo the Todo list and the Fetch problem cold. Those two patterns cover most of what gets asked.</li>
        </ul>
      </div>

      {DAYS.map((day) => (
        <section key={day.title} className="day">
          <h2>{day.title}</h2>
          {day.blocks.map((block) => (
            <div key={block.name} className="block">
              <h3>{block.name}</h3>
              <ul className="checklist">{block.items.map(row)}</ul>
            </div>
          ))}
        </section>
      ))}

      <PhoneCard />

      <p className="muted small">
        Green = quiz passed at 80%+ or all tests passing. Amber = started. Progress, timers, quiz answers and your code are saved automatically.{' '}
        <button
          className="link-btn"
          onClick={() => {
            if (window.confirm('Erase ALL progress, timers, quiz answers and saved code on every device?')) resetAll()
          }}
        >
          Reset everything
        </button>
      </p>
    </div>
  )
}

// One promise per URL, created outside render and cached — the rule for use().
const qrCache = new Map()
function qrFor(url) {
  if (!qrCache.has(url)) qrCache.set(url, QRCode.toString(url, { type: 'svg', margin: 1, width: 148 }))
  return qrCache.get(url)
}
function Qr({ url }) {
  const svg = use(qrFor(url))
  return <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} />
}

function PhoneCard() {
  const { urls, status } = useSyncInfo()
  const onThisComputer = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  if (!onThisComputer || urls.length === 0) return null
  return (
    <section className="phone-card">
      <Suspense fallback={<div className="qr" />}>
        <Qr url={urls[0]} />
      </Suspense>
      <div>
        <h3>Read on your phone</h3>
        <p>With your phone on the same Wi-Fi as this computer, scan the code or open:</p>
        {urls.map((u) => (
          <p key={u}>
            <code>{u}</code>
          </p>
        ))}
        <p className="muted small">
          {status === 'synced' ? 'Progress, timers and quiz answers sync between both devices.' : 'Sync is offline right now.'} The first time, Windows may ask whether Node.js may accept connections on private networks —
          allow it. This computer must stay on with the app running.
        </p>
      </div>
    </section>
  )
}
