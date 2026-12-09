import { useEffect, useState } from 'react'
import { Button, Group, JsonInput, Modal, Text } from '@mantine/core'
import type { Note } from '../github'

interface Props {
  opened: boolean
  onClose: () => void
  notes: Note[]
  onApply: (notes: Note[]) => void
}

export default function JsonModal({ opened, onClose, notes, onApply }: Props) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (opened) {
      setText(JSON.stringify(notes, null, 2))
      setError('')
    }
  }, [opened, notes])

  const apply = () => {
    try {
      const data = JSON.parse(text)
      if (!Array.isArray(data)) throw new Error('Top level must be an array of notes.')
      const clean: Note[] = data.map((n, i) => {
        if (!n || typeof n.id !== 'string' || typeof n.title !== 'string' || typeof n.body !== 'string')
          throw new Error(`Note #${i + 1} needs string "id", "title" and "body".`)
        return { ...n, updatedAt: typeof n.updatedAt === 'string' ? n.updatedAt : new Date().toISOString() }
      })
      onApply(clean)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid JSON')
    }
  }

  return (
    <Modal opened={opened} onClose={onClose} title="Edit notes.json" size="xl" centered>
      <Text size="sm" c="dimmed" mb="xs">
        This is the raw file stored in your repo. Apply to load it into the editor, then Save to commit it.
      </Text>
      <JsonInput
        value={text}
        onChange={(v) => { setText(v); setError('') }}
        formatOnBlur
        autosize
        minRows={14}
        maxRows={24}
        error={error}
        styles={{ input: { fontFamily: 'ui-monospace, monospace', fontSize: 13 } }}
      />
      <Group justify="flex-end" mt="md">
        <Button variant="default" onClick={onClose}>Cancel</Button>
        <Button onClick={apply}>Apply</Button>
      </Group>
    </Modal>
  )
}
