import { useMemo } from 'react'
import { Marked } from 'marked'
import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import bash from 'highlight.js/lib/languages/bash'

hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('xml', xml)
hljs.registerLanguage('bash', bash)

const ALIAS = { js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript', html: 'xml', sh: 'bash' }
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const marked = new Marked({
  gfm: true,
  renderer: {
    code(token) {
      const lang = ALIAS[token.lang] ?? token.lang
      const html = lang && hljs.getLanguage(lang) ? hljs.highlight(token.text, { language: lang }).value : escape(token.text)
      return `<pre><code class="hljs">${html}</code></pre>`
    },
  },
})

export default function Markdown({ children, inline = false, className = '' }) {
  const html = useMemo(() => (inline ? marked.parseInline(children ?? '') : marked.parse(children ?? '')), [children, inline])
  const Tag = inline ? 'span' : 'div'
  return <Tag className={`md ${className}`} dangerouslySetInnerHTML={{ __html: html }} />
}
