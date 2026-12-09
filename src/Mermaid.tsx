import { useEffect, useState } from 'react'
import { Alert, Loader, useComputedColorScheme } from '@mantine/core'

const PALETTE = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#38d9a9', '#4dabf7', '#748ffc', '#da77f2', '#f783ac', '#a9e34b', '#3bc9db', '#e599f7']

function themeConfig(theme: string, scheme: string) {
  if (theme === 'colourful') {
    const vars: Record<string, string> = {
      primaryColor: '#ffd6e0',
      secondaryColor: '#c7f0d8',
      tertiaryColor: '#cde7ff',
      primaryTextColor: '#1f2937',
      primaryBorderColor: '#6b7280',
      lineColor: scheme === 'dark' ? '#cbd5e1' : '#6b7280',
      textColor: scheme === 'dark' ? '#f1f5f9' : '#1f2937',
      pieOpacity: '1',
    }
    PALETTE.forEach((c, i) => {
      vars[`pie${i + 1}`] = c
      vars[`cScale${i}`] = c
    })
    return { theme: 'base' as const, themeVariables: vars }
  }
  if (theme === 'auto') return { theme: scheme === 'dark' ? ('dark' as const) : ('default' as const) }
  return { theme: theme as 'default' | 'forest' | 'neutral' | 'dark' }
}

// Renders run one at a time with a fresh id each, so concurrent or re-run effects can't
// collide on the temporary element mermaid creates (which can leave an empty diagram).
let counter = 0
let queue: Promise<unknown> = Promise.resolve()

async function renderDiagram(code: string, config: ReturnType<typeof themeConfig>): Promise<string> {
  const run = async () => {
    const { default: mermaid } = await import('mermaid')
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', ...config })
    for (let attempt = 0; attempt < 3; attempt++) {
      const id = `mmd-${++counter}`
      try {
        const { svg } = await mermaid.render(id, code)
        if (svg && svg.includes('<svg') && svg.length > 200) return svg
      } finally {
        document.getElementById(id)?.remove()
        document.getElementById('d' + id)?.remove()
      }
      await new Promise((r) => setTimeout(r, 250))
    }
    throw new Error('The diagram came back empty. Check the syntax or reload the page.')
  }
  const result = queue.then(run, run)
  queue = result.catch(() => undefined)
  return result
}

export default function Mermaid({ code, theme = 'auto' }: { code: string; theme?: string }) {
  const scheme = useComputedColorScheme('light')
  const [svg, setSvg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setError('')
    renderDiagram(code, themeConfig(theme, scheme))
      .then((out) => {
        if (!cancelled) setSvg(out)
      })
      .catch((e) => {
        if (!cancelled) {
          setSvg('')
          setError(e instanceof Error ? e.message : 'Invalid diagram')
        }
      })
    return () => {
      cancelled = true
    }
  }, [code, scheme, theme])

  if (error)
    return (
      <Alert color="red" title="Diagram couldn't be shown">
        <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{error}</pre>
      </Alert>
    )
  if (!svg) return <Loader size="sm" />
  return <div className="mermaid" dangerouslySetInnerHTML={{ __html: svg }} />
}
