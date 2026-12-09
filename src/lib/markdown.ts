export interface Edit {
  text: string
  start: number
  end: number
}

export type FormatKind =
  | 'bold' | 'italic' | 'strike' | 'code' | 'codeblock'
  | 'h1' | 'h2' | 'ul' | 'ol' | 'task' | 'quote'
  | 'link' | 'table' | 'hr'

const wrap = (v: string, s: number, e: number, l: string, r = l, placeholder = 'text'): Edit => {
  const sel = v.slice(s, e) || placeholder
  return {
    text: v.slice(0, s) + l + sel + r + v.slice(e),
    start: s + l.length,
    end: s + l.length + sel.length,
  }
}

const prefixLines = (v: string, s: number, e: number, prefix: (i: number) => string): Edit => {
  const ls = s === 0 ? 0 : v.lastIndexOf('\n', s - 1) + 1
  const idx = v.indexOf('\n', e)
  const le = idx === -1 ? v.length : idx
  const block = v
    .slice(ls, le)
    .split('\n')
    .map((l, i) => prefix(i) + l)
    .join('\n')
  return { text: v.slice(0, ls) + block + v.slice(le), start: ls, end: ls + block.length }
}

export const indentLines = (v: string, s: number, e: number): Edit => prefixLines(v, s, e, () => '  ')

export const outdentLines = (v: string, s: number, e: number): Edit => {
  const ls = s === 0 ? 0 : v.lastIndexOf('\n', s - 1) + 1
  const idx = v.indexOf('\n', e)
  const le = idx === -1 ? v.length : idx
  const block = v.slice(ls, le).split('\n').map((l) => l.replace(/^ {1,2}/, '')).join('\n')
  return { text: v.slice(0, ls) + block + v.slice(le), start: ls, end: ls + block.length }
}

/** Inserts a block on its own lines, whatever the cursor position. */
export const insertBlock = (v: string, s: number, e: number, block: string): Edit => {
  const before = v.slice(0, s)
  const after = v.slice(e)
  // Blocks need a blank line around them (a bare `---` under text is a heading, not a rule).
  const pre = !before || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n'
  const body = block.replace(/\n+$/, '\n')
  const post = !after || after.startsWith('\n') ? '' : '\n'
  const text = before + pre + body + post + after
  const pos = before.length + pre.length + body.length
  return { text, start: pos, end: pos }
}

export const applyFormat = (kind: FormatKind, v: string, s: number, e: number): Edit => {
  switch (kind) {
    case 'bold': return wrap(v, s, e, '**')
    case 'italic': return wrap(v, s, e, '_')
    case 'strike': return wrap(v, s, e, '~~')
    case 'code': return wrap(v, s, e, '`', '`', 'code')
    case 'codeblock': return insertBlock(v, s, e, '```\ncode\n```\n')
    case 'h1': return prefixLines(v, s, e, () => '# ')
    case 'h2': return prefixLines(v, s, e, () => '## ')
    case 'ul': return prefixLines(v, s, e, () => '- ')
    case 'ol': return prefixLines(v, s, e, (i) => `${i + 1}. `)
    case 'task': return prefixLines(v, s, e, () => '- [ ] ')
    case 'quote': return prefixLines(v, s, e, () => '> ')
    case 'link': {
      const sel = v.slice(s, e) || 'link text'
      const text = v.slice(0, s) + `[${sel}](https://)` + v.slice(e)
      const start = s + sel.length + 3
      return { text, start, end: start + 8 }
    }
    case 'table':
      return insertBlock(v, s, e, '| Column A | Column B |\n| --- | --- |\n| One | Two |\n')
    case 'hr': return insertBlock(v, s, e, '---\n')
  }
}

export const stats = (body: string) => {
  const words = body.trim().split(/\s+/).filter(Boolean).length
  return { words, minutes: Math.max(1, Math.ceil(words / 200)) }
}

export const download = (filename: string, text: string, mime = 'text/plain') => {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'note'

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
