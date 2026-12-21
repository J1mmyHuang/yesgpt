import type { ReactNode } from 'react'

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let last = 0
  let match: RegExpExecArray | null
  let i = 0
  while ((match = pattern.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index))
    const token = match[0]
    if (token.startsWith('**')) {
      nodes.push(<strong key={`${keyPrefix}-b-${i}`}>{token.slice(2, -2)}</strong>)
    } else {
      nodes.push(<code key={`${keyPrefix}-c-${i}`}>{token.slice(1, -1)}</code>)
    }
    last = match.index + token.length
    i += 1
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

export function Markdown({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  const parts = text.split(/```/)
  parts.forEach((part, index) => {
    if (index % 2 === 1) {
      const newline = part.indexOf('\n')
      const lang = newline === -1 ? '' : part.slice(0, newline).trim()
      const code = newline === -1 ? part : part.slice(newline + 1)
      blocks.push(
        <pre key={`pre-${index}`} className="code-block">
          {lang ? <div className="code-lang">{lang}</div> : null}
          <code>{code.replace(/\n$/, '')}</code>
        </pre>,
      )
      return
    }

    const paragraphs = part.split(/\n{2,}/)
    paragraphs.forEach((para, pIndex) => {
      const trimmed = para.trim()
      if (!trimmed) return
      const lines = trimmed.split('\n')
      const isList = lines.every((line) => /^\s*(\d+\.|[-*])\s+/.test(line))
      if (isList) {
        const ordered = /^\s*\d+\./.test(lines[0])
        const ListTag = ordered ? 'ol' : 'ul'
        blocks.push(
          <ListTag key={`list-${index}-${pIndex}`}>
            {lines.map((line, li) => (
              <li key={li}>{renderInline(line.replace(/^\s*(\d+\.|[-*])\s+/, ''), `li-${index}-${pIndex}-${li}`)}</li>
            ))}
          </ListTag>,
        )
        return
      }
      blocks.push(
        <p key={`p-${index}-${pIndex}`}>
          {lines.map((line, li) => (
            <span key={li}>
              {li > 0 ? <br /> : null}
              {renderInline(line, `p-${index}-${pIndex}-${li}`)}
            </span>
          ))}
        </p>,
      )
    })
  })
  return <div className="md">{blocks}</div>
}
