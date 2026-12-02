import { problems } from '../lib/content.js'
import { read, useProgress } from '../lib/store.js'

const TRACKS = [
  {
    id: 'react',
    title: 'React',
    intro: 'Components, state, effects, hooks and React 19 — each with a live preview.',
  },
  {
    id: 'js',
    title: 'JavaScript from scratch',
    intro: (
      <>
        "Implement debounce / Promise.all / deep clone" questions: plain JavaScript, no React, no documentation. Read <a href="#/learn/js-utilities">the timers, closures and promises lesson</a> first.
      </>
    ),
  },
]

export default function Problems() {
  const [progress] = useProgress()
  return (
    <div className="page">
      <h1>Coding problems</h1>
      <p className="muted">
        Each one has a hidden-style test suite, like HackerRank. No autocomplete beyond the basics, no AI. Type everything — including the imports. Start the timer, and only open the solution after a real attempt.
      </p>
      {TRACKS.map((track) => {
        const list = problems.filter((p) => (p.track ?? 'react') === track.id)
        const solvedCount = list.filter((p) => progress.solved[p.id]).length
        return (
          <section key={track.id} className="track">
            <h2>
              {track.title}{' '}
              <span className="badge">
                {solvedCount}/{list.length} solved
              </span>
            </h2>
            <p className="muted">{track.intro}</p>
            <table className="problem-table">
              <thead>
                <tr>
                  <th></th>
                  <th>Problem</th>
                  <th>Level</th>
                  <th>Target</th>
                  <th>Practises</th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => {
                  const solved = progress.solved[p.id]
                  const started = !solved && read('code:' + p.id, null) != null
                  return (
                    <tr key={p.id}>
                      <td>
                        <span className={solved ? 'dot ok' : started ? 'dot wip' : 'dot'} title={solved ? 'Solved' : started ? 'In progress' : 'Not started'} />
                      </td>
                      <td>
                        <a href={`#/practice/${p.id}`}>
                          {problems.indexOf(p) + 1}. {p.title}
                        </a>
                      </td>
                      <td>
                        <span className={`level ${p.difficulty.toLowerCase()}`}>{p.difficulty}</span>
                      </td>
                      <td>{p.time} min</td>
                      <td className="muted">{p.tags}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>
        )
      })}
    </div>
  )
}
