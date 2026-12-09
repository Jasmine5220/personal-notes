import { Children, isValidElement, useState, type ReactNode } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { ActionIcon, Tooltip } from '@mantine/core'
import { IconCheck, IconCopy } from '@tabler/icons-react'
import Mermaid from './Mermaid'

const textOf = (n: ReactNode): string => {
  if (n == null || typeof n === 'boolean') return ''
  if (typeof n === 'string' || typeof n === 'number') return String(n)
  if (Array.isArray(n)) return n.map(textOf).join('')
  if (isValidElement(n)) return textOf((n.props as { children?: ReactNode }).children)
  return ''
}

function CodeBlock({ lang, raw, children }: { lang?: string; raw: string; children: ReactNode }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard?.writeText(raw)
    setCopied(true)
    setTimeout(() => setCopied(false), 1400)
  }
  return (
    <div className="codeblock">
      <div className="codeblock-bar">
        <span>{lang || 'text'}</span>
        <Tooltip label={copied ? 'Copied!' : 'Copy code'}>
          <ActionIcon className="no-print" size="sm" variant="subtle" color={copied ? 'teal' : 'gray'} onClick={copy} aria-label="Copy code">
            {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
          </ActionIcon>
        </Tooltip>
      </div>
      <pre>{children}</pre>
    </div>
  )
}

export default function Preview({ source, theme }: { source: string; theme?: string }) {
  return (
    <div className="prose">
      <Markdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { detect: false, ignoreMissing: true, plainText: ['mermaid', 'text', 'txt'] }]]}
        components={{
          code({ className, children, ...rest }) {
            if (/language-mermaid/.test(className ?? ''))
              return <Mermaid theme={theme} code={String(children).replace(/\n$/, '')} />
            return (
              <code className={className} {...rest}>
                {children}
              </code>
            )
          },
          pre({ children }) {
            const el = Children.toArray(children)[0]
            if (!isValidElement(el)) return <pre>{children}</pre>
            const props = el.props as { className?: string; children?: ReactNode }
            const lang = /language-([\w-]+)/.exec(props.className ?? '')?.[1]
            if (lang === 'mermaid') return <>{children}</>
            return (
              <CodeBlock lang={lang} raw={textOf(props.children).replace(/\n$/, '')}>
                {children}
              </CodeBlock>
            )
          },
        }}
      >
        {source || '*Nothing to preview.*'}
      </Markdown>
    </div>
  )
}
