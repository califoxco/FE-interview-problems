const lessonFiles = import.meta.glob('../content/lessons/*.md', { query: '?raw', import: 'default', eager: true })
const problemFiles = import.meta.glob('../content/problems/*.md', { query: '?raw', import: 'default', eager: true })

// File format: "key: value" header lines, then "=== section ===" blocks.
function parse(raw) {
  const parts = raw.replace(/\r\n/g, '\n').split(/^=== (\w+) ===\n/m)
  const out = {}
  for (const line of parts[0].split('\n')) {
    const m = line.match(/^(\w+):\s*(.*)$/)
    if (m) out[m[1]] = m[2].trim()
  }
  for (let i = 1; i < parts.length; i += 2) out[parts[i]] = parts[i + 1].trim() + '\n'
  return out
}

function parseQuiz(text = '') {
  return text
    .split(/^### Q: /m)
    .slice(1)
    .map((block) => {
      const question = []
      const options = []
      const explanation = []
      let answer = -1
      for (const line of block.split('\n')) {
        const o = line.match(/^- \[( |x)\] (.*)$/)
        if (o) {
          if (o[1] === 'x') answer = options.length
          options.push(o[2])
        } else if (line.startsWith('> ')) explanation.push(line.slice(2))
        else if (!options.length) question.push(line)
      }
      return { question: question.join('\n').trim(), options, answer, explanation: explanation.join('\n') }
    })
}

const load = (files) =>
  Object.keys(files)
    .sort()
    .map((path) => parse(files[path]))

export const lessons = load(lessonFiles).map((l) => ({ ...l, quiz: parseQuiz(l.quiz) }))
export const problems = load(problemFiles).map((p) => ({ ...p, time: Number(p.time) || 15 }))
