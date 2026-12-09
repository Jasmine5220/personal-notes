import { useLayoutEffect, useRef, useState } from 'react'
import {
  ActionIcon, Autocomplete, Badge, Box, ColorSwatch, Group, Popover, SegmentedControl,
  Select, Stack, Text, TextInput, Title, Tooltip, useComputedColorScheme, useMantineColorScheme,
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import {
  IconDownload, IconFolder, IconLink, IconPin, IconPinFilled, IconPrinter, IconSettings, IconTrash,
} from '@tabler/icons-react'
import type { Note } from '../github'
import Preview from '../Preview'
import MarkdownToolbar from './MarkdownToolbar'
import {
  applyFormat, download, fmtDate, indentLines, insertBlock, outdentLines, slug, stats, type Edit, type FormatKind,
} from '../lib/markdown'

export const COLORS = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'violet', 'pink']
export const swatch = (c?: string) => `var(--mantine-color-${c || 'gray'}-6)`

const DIAGRAM_THEMES = [
  { value: 'auto', label: 'Auto (follows light/dark)' },
  { value: 'colourful', label: 'Colourful' },
  { value: 'forest', label: 'Forest' },
  { value: 'neutral', label: 'Neutral' },
  { value: 'default', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

type Mode = 'edit' | 'split' | 'preview'

interface Props {
  note: Note
  canEdit: boolean
  folders: string[]
  onChange: (patch: Partial<Note>) => void
  onDelete: () => void
}

export default function NoteEditor({ note, canEdit, folders, onChange, onDelete }: Props) {
  const [mode, setMode] = useState<Mode>('split')
  const ref = useRef<HTMLTextAreaElement>(null)
  const pending = useRef<[number, number] | null>(null)
  const savedScroll = useRef<number | null>(null)
  // Own undo history: programmatic edits (toolbar, Tab) break the browser's native undo.
  const past = useRef<string[]>([])
  const future = useRef<string[]>([])
  const lastTyped = useRef(0)
  const { setColorScheme } = useMantineColorScheme()
  const scheme = useComputedColorScheme('light')
  const { words, minutes } = stats(note.body)
  const theme = note.diagramTheme || 'auto'
  const showEdit = canEdit && mode !== 'preview'
  const showPreview = !canEdit || mode !== 'edit'

  // Replacing the value of an unfocused textarea (toolbar click) jumps its scroll to the end,
  // so we remember the scroll position before the edit and put it back afterwards.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (pending.current) {
      const [s, e] = pending.current
      el.focus({ preventScroll: true })
      el.setSelectionRange(s, e)
      pending.current = null
    }
    if (savedScroll.current !== null) {
      el.scrollTop = savedScroll.current
      savedScroll.current = null
    }
  }, [note.body])

  const remember = (value: string) => {
    past.current.push(value)
    if (past.current.length > 300) past.current.shift()
    future.current = []
  }

  const restore = (to: string, from: string) => {
    let p = 0
    while (p < to.length && p < from.length && to[p] === from[p]) p++
    let q = 0
    while (q < to.length - p && q < from.length - p && to[to.length - 1 - q] === from[from.length - 1 - q]) q++
    const caret = to.length - q
    savedScroll.current = ref.current?.scrollTop ?? null
    pending.current = [caret, caret]
    lastTyped.current = 0
    onChange({ body: to })
  }

  const undo = () => {
    const prev = past.current.pop()
    if (prev === undefined) return
    future.current.push(note.body)
    restore(prev, note.body)
  }

  const redo = () => {
    const next = future.current.pop()
    if (next === undefined) return
    past.current.push(note.body)
    restore(next, note.body)
  }

  const type = (value: string) => {
    const now = Date.now()
    if (past.current.length === 0 || now - lastTyped.current > 700) remember(note.body)
    lastTyped.current = now
    future.current = []
    onChange({ body: value })
  }

  const run = (fn: (v: string, s: number, e: number) => Edit) => {
    const el = ref.current
    const s = el ? el.selectionStart : note.body.length
    const e = el ? el.selectionEnd : note.body.length
    const r = fn(note.body, s, e)
    remember(note.body)
    lastTyped.current = 0
    savedScroll.current = el ? el.scrollTop : null
    pending.current = [r.start, r.end]
    onChange({ body: r.text })
  }
  const format = (k: FormatKind) => run((v, s, e) => applyFormat(k, v, s, e))
  const diagram = (code: string) => run((v, s, e) => insertBlock(v, s, e, '```mermaid\n' + code + '\n```\n'))

  const onKeyDown = (ev: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const mod = ev.metaKey || ev.ctrlKey
    const k = ev.key.toLowerCase()
    if (mod && k === 'z' && !ev.shiftKey) { ev.preventDefault(); undo() }
    else if (mod && (k === 'y' || (k === 'z' && ev.shiftKey))) { ev.preventDefault(); redo() }
    else if (mod && ev.key.toLowerCase() === 'b') { ev.preventDefault(); format('bold') }
    else if (mod && ev.key.toLowerCase() === 'i') { ev.preventDefault(); format('italic') }
    else if (ev.key === 'Tab') {
      ev.preventDefault()
      if (ev.shiftKey) run(outdentLines)
      else run((v, s, e) => (s === e ? { text: v.slice(0, s) + '  ' + v.slice(e), start: s + 2, end: s + 2 } : indentLines(v, s, e)))
    }
  }

  /** Print / Save as PDF: renders the preview in light mode, titled after the note. */
  const print = async () => {
    const prevTitle = document.title
    const prevScheme = scheme
    if (canEdit && mode === 'edit') setMode('split')
    if (prevScheme === 'dark') setColorScheme('light')
    await new Promise((r) => setTimeout(r, prevScheme === 'dark' || mode === 'edit' ? 900 : 100))
    document.title = note.title || 'Note'
    window.addEventListener(
      'afterprint',
      () => {
        document.title = prevTitle
        if (prevScheme === 'dark') setColorScheme('dark')
      },
      { once: true },
    )
    window.print()
  }

  const copyLink = () => {
    navigator.clipboard?.writeText(window.location.href)
    notifications.show({ message: 'Link copied', color: 'teal', autoClose: 1800 })
  }

  return (
    <div className="note-view">
      <div className="note-head" style={{ borderTop: `4px solid ${note.color ? swatch(note.color) : 'transparent'}` }}>
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          {canEdit ? (
            <TextInput
              variant="unstyled"
              style={{ flex: 1 }}
              value={note.title}
              onChange={(e) => onChange({ title: e.currentTarget.value })}
              placeholder="Untitled"
              aria-label="Note title"
              styles={{ input: { fontSize: 30, fontWeight: 700, height: 'auto', lineHeight: 1.25, padding: 0 } }}
            />
          ) : (
            <Title order={1} style={{ flex: 1 }}>{note.title || 'Untitled'}</Title>
          )}
          <Group gap={2} wrap="nowrap" className="no-print">
            <Tooltip label="Print / Save as PDF"><ActionIcon variant="subtle" color="gray" onClick={print} aria-label="Print or save as PDF"><IconPrinter size={18} /></ActionIcon></Tooltip>
            <Tooltip label="Copy link to this note"><ActionIcon variant="subtle" color="gray" onClick={copyLink} aria-label="Copy link"><IconLink size={18} /></ActionIcon></Tooltip>
            <Tooltip label="Download as .md">
              <ActionIcon variant="subtle" color="gray" aria-label="Download markdown"
                onClick={() => download(`${slug(note.title)}.md`, `# ${note.title}\n\n${note.body}\n`, 'text/markdown')}>
                <IconDownload size={18} />
              </ActionIcon>
            </Tooltip>
            {canEdit && (
              <>
                <Tooltip label={note.pinned ? 'Unpin' : 'Pin to top'}>
                  <ActionIcon variant="subtle" color={note.pinned ? 'yellow' : 'gray'} aria-label="Pin" onClick={() => onChange({ pinned: !note.pinned })}>
                    {note.pinned ? <IconPinFilled size={18} /> : <IconPin size={18} />}
                  </ActionIcon>
                </Tooltip>
                <Popover width={280} position="bottom-end" shadow="md">
                  <Popover.Target>
                    <Tooltip label="Note settings"><ActionIcon variant="subtle" color="gray" aria-label="Note settings"><IconSettings size={18} /></ActionIcon></Tooltip>
                  </Popover.Target>
                  <Popover.Dropdown>
                    <Stack gap="sm">
                      <Box>
                        <Text size="xs" fw={600} c="dimmed" mb={6}>Colour</Text>
                        <Group gap={8}>
                          {COLORS.map((c) => (
                            <ColorSwatch key={c} component="button" type="button" aria-label={`Colour ${c}`} color={swatch(c)}
                              size={note.color === c || (!note.color && c === 'gray') ? 26 : 20}
                              style={{ cursor: 'pointer' }} onClick={() => onChange({ color: c === 'gray' ? '' : c })} />
                          ))}
                        </Group>
                      </Box>
                      <Autocomplete label="Folder" placeholder="No folder" data={folders} value={note.folder ?? ''} onChange={(v) => onChange({ folder: v.trim() })} />
                      <Select label="Diagram theme" allowDeselect={false} data={DIAGRAM_THEMES} value={theme}
                        onChange={(v) => onChange({ diagramTheme: v === 'auto' ? '' : (v ?? '') })} />
                    </Stack>
                  </Popover.Dropdown>
                </Popover>
                <Tooltip label="Delete note"><ActionIcon variant="subtle" color="red" aria-label="Delete note" onClick={onDelete}><IconTrash size={18} /></ActionIcon></Tooltip>
              </>
            )}
          </Group>
        </Group>
        <Group gap="xs" mt={6} c="dimmed" fz="sm">
          {note.folder && <Badge variant="light" leftSection={<IconFolder size={12} />}>{note.folder}</Badge>}
          <span>Updated {fmtDate(note.updatedAt)}</span>
          <span>·</span>
          <span>{words} words</span>
          <span>·</span>
          <span>{minutes} min read</span>
        </Group>

        {canEdit && (
          <Group justify="space-between" mt="sm" wrap="wrap" gap="xs" className="no-print">
            <MarkdownToolbar disabled={mode === 'preview'} canUndo={past.current.length > 0} canRedo={future.current.length > 0} onUndo={undo} onRedo={redo} onFormat={format} onDiagram={diagram} />
            <SegmentedControl size="xs" value={mode} onChange={(v) => setMode(v as Mode)}
              data={[{ value: 'edit', label: 'Write' }, { value: 'split', label: 'Split' }, { value: 'preview', label: 'Preview' }]} />
          </Group>
        )}
      </div>

      <div className={`note-body ${showEdit && showPreview ? 'split' : ''}`}>
        {showEdit && (
          <div className="pane edit-pane">
            <textarea
              ref={ref}
              className="md-input"
              value={note.body}
              onChange={(e) => type(e.target.value)}
              onKeyDown={onKeyDown}
              spellCheck
              placeholder={'Write in Markdown…\n\nUse the toolbar for formatting, or insert a Mermaid diagram.'}
            />
          </div>
        )}
        {showPreview && (
          <div className="pane">
            <div className={showEdit ? '' : 'reader'}>
              <Preview source={note.body} theme={theme} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
