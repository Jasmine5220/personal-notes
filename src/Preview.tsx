import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import Mermaid from './Mermaid'

export default function Preview({ source, theme }: { source: string; theme?: string }) {
  return (
    <div className="prose">
      <Markdown
        remarkPlugins={[remarkGfm]}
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
            return <>{children}</>
          },
        }}
      >
        {source || '*Nothing to preview.*'}
      </Markdown>
    </div>
  )
}
