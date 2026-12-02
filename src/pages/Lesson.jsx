import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Markdown from '../lib/Markdown.jsx'
import { lessons } from '../lib/content.js'
import { read, useProgress, useStored, write } from '../lib/store.js'
import { formatClock, useStopwatch } from '../lib/stopwatch.js'

const FONT_SIZES = [15, 16, 17, 19, 21]

export default function Lesson({ lesson }) {
  const index = lessons.indexOf(lesson)
  const prev = lessons[index - 1]
  const next = lessons[index + 1]
  const article = useRef(null)
  const [scrolled, setScrolled] = useState(0) // 0..1 reading position
  const [fontStep, setFontStep] = useStored('font', 0)
  const [progress, setProgress] = useProgress()
  const isRead = !!progress.read[lesson.id]

  // Restore the reading position before the first paint, then track it.
  // This is a real effect: it synchronises with the scroll container (DOM).
  useLayoutEffect(() => {
    const scroller = article.current.closest('.content')
    const max = () => Math.max(1, scroller.scrollHeight - scroller.clientHeight)
    scroller.scrollTop = read('scroll:' + lesson.id, 0) * max()

    let last = 0
    function onScroll() {
      const fraction = Math.min(1, scroller.scrollTop / max())
      setScrolled(fraction)
      const t = Date.now()
      if (t - last > 500) {
        last = t
        write('scroll:' + lesson.id, fraction)
      }
    }
    const save = () => write('scroll:' + lesson.id, Math.min(1, scroller.scrollTop / max()))
    onScroll()
    scroller.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pagehide', save) // a reload never unmounts, so save here too
    return () => {
      scroller.removeEventListener('scroll', onScroll)
      window.removeEventListener('pagehide', save)
      save()
    }
  }, [lesson.id])

  function markRead(value) {
    setProgress((p) => ({ ...p, read: { ...p.read, [lesson.id]: value } }))
  }

  return (
    <article className="page lesson" ref={article} style={{ fontSize: FONT_SIZES[fontStep] ?? 15 }}>
      <div className="lesson-bar">
        <LessonTimer lesson={lesson} />
        <span className="spacer" />
        <button className="btn ghost" disabled={fontStep <= 0} onClick={() => setFontStep(fontStep - 1)} aria-label="Smaller text">
          A−
        </button>
        <button className="btn ghost" disabled={fontStep >= FONT_SIZES.length - 1} onClick={() => setFontStep(fontStep + 1)} aria-label="Larger text">
          A+
        </button>
        <div className="read-progress" style={{ width: `${scrolled * 100}%` }} />
      </div>

      <p className="eyebrow">
        Lesson {index + 1} of {lessons.length} · about {lesson.minutes} min
      </p>
      <h1>{lesson.title}</h1>
      <Markdown>{lesson.body}</Markdown>

      <label className="mark-read">
        <input type="checkbox" checked={isRead} onChange={(e) => markRead(e.target.checked)} /> I have read this lesson
      </label>

      {lesson.quiz.length > 0 && <Quiz lesson={lesson} />}

      <nav className="lesson-nav">
        {prev ? <a href={`#/learn/${prev.id}`}>← {prev.title}</a> : <span />}
        {next ? <a href={`#/learn/${next.id}`}>{next.title} →</a> : <a href="#/practice">Coding problems →</a>}
      </nav>
    </article>
  )
}

// Counts time while this lesson is open and the tab is visible.
function LessonTimer({ lesson }) {
  const { ms, running, start, pause, restart, reset } = useStopwatch('time:lesson:' + lesson.id)
  const userPaused = useRef(false)

  useEffect(() => {
    if (!document.hidden) restart()
    const onVisibility = () => {
      if (document.hidden) pause()
      else if (!userPaused.current) start()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', pause)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', pause)
      pause()
    }
  }, [start, pause, restart])

  function toggle() {
    userPaused.current = running
    if (running) pause()
    else start()
  }

  const over = ms > lesson.minutes * 60_000
  return (
    <>
      <span className={over ? 'clock over' : 'clock'} title="Time spent on this lesson (saved)">
        {formatClock(ms)} <span className="muted">/ {lesson.minutes}:00</span>
      </span>
      <button className="btn ghost" onClick={toggle}>
        {running ? 'Pause' : 'Resume'}
      </button>
      <button
        className="btn ghost"
        onClick={() => {
          if (window.confirm('Reset the time for this lesson to 0?')) reset(running)
        }}
      >
        Reset
      </button>
    </>
  )
}

function Quiz({ lesson }) {
  // Answers are persisted, so a half-finished quiz survives a reload or a switch to your phone.
  const [answers, setAnswers] = useStored('quiz-answers:' + lesson.id, {})
  const [progress, setProgress] = useProgress()
  const questions = lesson.quiz
  // Derived during render — no state, no effect.
  const answered = questions.filter((_, i) => answers[i] !== undefined).length
  const score = questions.filter((q, i) => answers[i] === q.answer).length
  const best = progress.quiz[lesson.id]

  function choose(qi, oi) {
    if (answers[qi] !== undefined) return
    const next = { ...answers, [qi]: oi }
    setAnswers(next)
    if (questions.every((_, i) => next[i] !== undefined)) {
      const finalScore = questions.filter((q, i) => next[i] === q.answer).length
      setProgress((p) => {
        const old = p.quiz?.[lesson.id]
        return {
          ...p,
          read: { ...p.read, [lesson.id]: true },
          quiz: old && old.score > finalScore ? p.quiz : { ...p.quiz, [lesson.id]: { score: finalScore, total: questions.length } },
        }
      })
    }
  }

  return (
    <section className="quiz">
      <h2>
        Check yourself
        {best && (
          <span className="badge">
            best {best.score}/{best.total}
          </span>
        )}
        {answered > 0 && answered < questions.length && (
          <span className="badge">
            {answered}/{questions.length} answered
          </span>
        )}
      </h2>
      <p className="muted">Commit to an answer before tapping — predicting first is what makes it stick.</p>
      {questions.map((q, qi) => {
        const picked = answers[qi]
        const done = picked !== undefined
        return (
          <div key={qi} className="question">
            <div className="q-text">
              <span className="q-num">{qi + 1}</span>
              <Markdown>{q.question}</Markdown>
            </div>
            {q.options.map((opt, oi) => {
              let cls = 'option'
              if (done && oi === q.answer) cls += ' correct'
              else if (done && oi === picked) cls += ' wrong'
              return (
                <button key={oi} className={cls} disabled={done} onClick={() => choose(qi, oi)}>
                  <Markdown inline>{opt}</Markdown>
                </button>
              )
            })}
            {done && (
              <div className={picked === q.answer ? 'explain good' : 'explain bad'}>
                <strong>{picked === q.answer ? 'Correct. ' : 'Not quite. '}</strong>
                <Markdown inline>{q.explanation}</Markdown>
              </div>
            )}
          </div>
        )
      })}
      {answered === questions.length && (
        <div className="quiz-result">
          <span>
            <strong>
              {score}/{questions.length}
            </strong>{' '}
            {score / questions.length >= 0.8 ? '— solid. Move on.' : '— reread the sections you missed, then retry.'}
          </span>
          <button className="btn" onClick={() => setAnswers({})}>
            Retry quiz
          </button>
        </div>
      )}
    </section>
  )
}
