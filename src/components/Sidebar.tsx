import { useMemo } from 'react'
import { Box, Button, ColorSwatch, Group, NavLink, ScrollArea, Stack, Text, TextInput } from '@mantine/core'
import { IconFilePlus, IconFolderPlus, IconPinFilled, IconSearch, IconTrash } from '@tabler/icons-react'
import type { Note } from '../github'
import { swatch } from './NoteEditor'

interface Props {
  notes: Note[]
  activeId: string | null
  query: string
  canEdit: boolean
  onQuery: (q: string) => void
  onSelect: (id: string) => void
  onAdd: (folder?: string) => void
  onAddFolder: () => void
  onDeleteFolder: (name: string) => void
}

const byDate = (a: Note, b: Note) => b.updatedAt.localeCompare(a.updatedAt)
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' })

export default function Sidebar({ notes, activeId, query, canEdit, onQuery, onSelect, onAdd, onAddFolder, onDeleteFolder }: Props) {
  const link = (n: Note, i = 0) => (
    <NavLink
      key={n.id}
      active={n.id === activeId}
      label={n.title || 'Untitled'}
      description={day(n.updatedAt)}
      leftSection={<ColorSwatch color={swatch(n.color)} size={10} />}
      rightSection={n.pinned ? <IconPinFilled size={12} opacity={0.6} /> : undefined}
      onClick={() => onSelect(n.id)}
      className="nav-in"
      style={{ borderRadius: 8, animationDelay: `${Math.min(i, 12) * 40}ms` }}
    />
  )

  const content = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q) {
      const hits = notes.filter((n) => `${n.title} ${n.body} ${n.folder ?? ''}`.toLowerCase().includes(q)).sort(byDate)
      return { hits, pinned: [] as Note[], folders: [] as string[], loose: [] as Note[], rest: [] as Note[] }
    }
    const pinned = notes.filter((n) => n.pinned).sort(byDate)
    const rest = notes.filter((n) => !n.pinned)
    const folders = [...new Set(rest.map((n) => n.folder ?? '').filter(Boolean))].sort()
    return { hits: null as Note[] | null, pinned, folders, loose: rest.filter((n) => !n.folder).sort(byDate), rest }
  }, [notes, query])

  const label = (t: string) => (
    <Text size="xs" fw={700} c="dimmed" tt="uppercase" px="xs" pt="sm" pb={4}>{t}</Text>
  )

  return (
    <Stack h="100%" gap="xs" p="sm">
      <TextInput
        placeholder="Search notes…"
        leftSection={<IconSearch size={16} />}
        value={query}
        onChange={(e) => onQuery(e.currentTarget.value)}
        aria-label="Search notes"
      />
      {canEdit && (
        <Group gap="xs" grow>
          <Button size="xs" leftSection={<IconFilePlus size={16} />} onClick={() => onAdd()}>New note</Button>
          <Button size="xs" variant="light" leftSection={<IconFolderPlus size={16} />} onClick={onAddFolder}>New folder</Button>
        </Group>
      )}
      <ScrollArea style={{ flex: 1 }} offsetScrollbars>
        {content.hits ? (
          <>
            {label(`${content.hits.length} result${content.hits.length === 1 ? '' : 's'}`)}
            {content.hits.map(link)}
          </>
        ) : (
          <>
            {content.pinned.length > 0 && <>{label('Pinned')}{content.pinned.map(link)}</>}
            {content.folders.map((f) => (
              <NavLink
                key={f}
                defaultOpened
                childrenOffset={12}
                label={
                  <Group justify="space-between" wrap="nowrap" gap={6}>
                    <span>{f}</span>
                    {canEdit && (
                      <Group gap={10} wrap="nowrap" component="span">
                        <Box component="span" onClick={(e) => { e.stopPropagation(); onAdd(f) }} style={{ cursor: 'pointer', fontWeight: 700 }} title="New note in folder">+</Box>
                        <Box component="span" onClick={(e) => { e.stopPropagation(); onDeleteFolder(f) }} style={{ cursor: 'pointer', display: 'flex' }} title="Delete folder"><IconTrash size={14} /></Box>
                      </Group>
                    )}
                  </Group>
                }
                style={{ borderRadius: 8 }}
              >
                {content.rest.filter((n) => n.folder === f).sort(byDate).map(link)}
              </NavLink>
            ))}
            {content.loose.length > 0 && (content.folders.length > 0 || content.pinned.length > 0) && label('Notes')}
            {content.loose.map(link)}
          </>
        )}
        {notes.length === 0 && <Text c="dimmed" size="sm" p="xs">No notes yet.</Text>}
        {query && content.hits && content.hits.length === 0 && <Text c="dimmed" size="sm" p="xs">Nothing matches “{query}”.</Text>}
      </ScrollArea>
    </Stack>
  )
}
