import { ActionIcon, Divider, Group, Menu, Tooltip } from '@mantine/core'
import {
  IconArrowBackUp, IconArrowForwardUp, IconBold, IconChartDots3, IconCode, IconH1, IconH2, IconItalic, IconLink, IconList,
  IconListCheck, IconListNumbers, IconQuote, IconSeparatorHorizontal, IconSourceCode,
  IconStrikethrough, IconTable,
} from '@tabler/icons-react'
import type { FormatKind } from '../lib/markdown'

export const DIAGRAMS: Record<string, string> = {
  'Colourful flowchart':
    'flowchart LR\n  A([Idea]) --> B[Build] --> C{Works?}\n  C -- Yes --> D([Ship])\n  C -- No --> B\n  classDef idea fill:#ffd43b,stroke:#f08c00,color:#222\n  classDef build fill:#4dabf7,stroke:#1971c2,color:#fff\n  classDef ship fill:#69db7c,stroke:#2f9e44,color:#222\n  classDef ask fill:#f783ac,stroke:#c2255c,color:#222\n  class A idea\n  class B build\n  class C ask\n  class D ship',
  Flowchart: 'flowchart TD\n  A[Start] --> B{Decision}\n  B -- Yes --> C[Do it]\n  B -- No --> D[Skip]',
  'Sequence diagram': 'sequenceDiagram\n  Alice->>Bob: Hello Bob\n  Bob-->>Alice: Hi Alice',
  'Class diagram': 'classDiagram\n  class Animal {\n    +String name\n    +eat()\n  }\n  Animal <|-- Dog',
  'Pie chart': 'pie title Pets\n  "Dogs" : 40\n  "Cats" : 35\n  "Birds" : 15\n  "Fish" : 10',
  Mindmap: 'mindmap\n  root((Project))\n    Design\n      Wireframes\n      Colours\n    Build\n      Frontend\n      Backend\n    Launch',
  'Gantt chart': 'gantt\n  title Plan\n  dateFormat YYYY-MM-DD\n  section Work\n  Task one :a1, 2026-01-01, 5d',
}

const BUTTONS: ([FormatKind, string, typeof IconBold] | 'sep')[] = [
  ['bold', 'Bold (Ctrl+B)', IconBold],
  ['italic', 'Italic (Ctrl+I)', IconItalic],
  ['strike', 'Strikethrough', IconStrikethrough],
  'sep',
  ['h1', 'Heading 1', IconH1],
  ['h2', 'Heading 2', IconH2],
  'sep',
  ['ul', 'Bulleted list', IconList],
  ['ol', 'Numbered list', IconListNumbers],
  ['task', 'Checklist', IconListCheck],
  ['quote', 'Quote', IconQuote],
  'sep',
  ['code', 'Inline code', IconCode],
  ['codeblock', 'Code block', IconSourceCode],
  ['link', 'Link', IconLink],
  ['table', 'Table', IconTable],
  ['hr', 'Divider', IconSeparatorHorizontal],
]

interface Props {
  disabled: boolean
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onFormat: (k: FormatKind) => void
  onDiagram: (code: string) => void
}

export default function MarkdownToolbar({ disabled, canUndo, canRedo, onUndo, onRedo, onFormat, onDiagram }: Props) {
  return (
    <Group gap={2} wrap="wrap">
      <Tooltip label="Undo (Ctrl/⌘+Z)" openDelay={400}>
        <ActionIcon variant="subtle" color="gray" disabled={disabled || !canUndo} aria-label="Undo" onClick={onUndo}><IconArrowBackUp size={18} /></ActionIcon>
      </Tooltip>
      <Tooltip label="Redo (Ctrl/⌘+Shift+Z)" openDelay={400}>
        <ActionIcon variant="subtle" color="gray" disabled={disabled || !canRedo} aria-label="Redo" onClick={onRedo}><IconArrowForwardUp size={18} /></ActionIcon>
      </Tooltip>
      <Divider orientation="vertical" mx={4} />
      {BUTTONS.map((b, i) =>
        b === 'sep' ? (
          <Divider key={i} orientation="vertical" mx={4} />
        ) : (
          <Tooltip key={b[0]} label={b[1]} openDelay={400}>
            <ActionIcon variant="subtle" color="gray" disabled={disabled} aria-label={b[1]} onClick={() => onFormat(b[0])}>
              {(() => {
                const Icon = b[2]
                return <Icon size={18} />
              })()}
            </ActionIcon>
          </Tooltip>
        ),
      )}
      <Divider orientation="vertical" mx={4} />
      <Menu position="bottom-start" disabled={disabled}>
        <Menu.Target>
          <Tooltip label="Insert Mermaid diagram" openDelay={400}>
            <ActionIcon variant="light" disabled={disabled} aria-label="Insert Mermaid diagram">
              <IconChartDots3 size={18} />
            </ActionIcon>
          </Tooltip>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>Insert diagram</Menu.Label>
          {Object.entries(DIAGRAMS).map(([name, code]) => (
            <Menu.Item key={name} onClick={() => onDiagram(code)}>
              {name}
            </Menu.Item>
          ))}
        </Menu.Dropdown>
      </Menu>
    </Group>
  )
}
