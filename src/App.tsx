import { useEffect, useState } from 'react'
import {
  ActionIcon, AppShell, Badge, Burger, Button, FileButton, Group, Loader, Menu, Modal, Stack, Text,
  TextInput, ThemeIcon, Title, Tooltip, useComputedColorScheme, useMantineColorScheme,
} from '@mantine/core'
import { useDisclosure, useHotkeys } from '@mantine/hooks'
import { notifications } from '@mantine/notifications'
import {
  IconBraces, IconBrandGithub, IconCheck, IconDeviceFloppy, IconDotsVertical, IconDownload, IconFileImport,
  IconInfoCircle, IconLock, IconMoon, IconNotebook, IconPencil, IconSun,
} from '@tabler/icons-react'
import {
  fetchNotesFromGithub, fetchPublishedNotes, finishGithubLogin, loadSettings, saveNotesToGithub, saveSettings,
  type GithubSettings, type Note,
} from './github'
import Sidebar from './components/Sidebar'
import NoteEditor from './components/NoteEditor'
import AuthModal from './components/AuthModal'
import JsonModal from './components/JsonModal'
import { download } from './lib/markdown'
import { BRAND } from './brand'
import { AboutModal, IntroBanner } from './components/About'

const newNote = (folder = '', title = 'Untitled', body = ''): Note => ({
  id: crypto.randomUUID(),
  title,
  body,
  folder,
  updatedAt: new Date().toISOString(),
})

const hashId = () => window.location.hash.replace(/^#\/?/, '')

export default function App() {
  const [settings, setSettings] = useState<GithubSettings>(loadSettings)
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [folderName, setFolderName] = useState('')
  const [navOpened, nav] = useDisclosure(false)
  const [authOpen, auth] = useDisclosure(false)
  const [jsonOpen, json] = useDisclosure(false)
  const [folderOpen, folderModal] = useDisclosure(false)
  const [deleteOpen, del] = useDisclosure(false)
  const [aboutOpen, about] = useDisclosure(false)
  const [folderToDelete, setFolderToDelete] = useState<string | null>(null)
  const { setColorScheme } = useMantineColorScheme()
  const scheme = useComputedColorScheme('light', { getInitialValueInEffect: true })

  const repoUrl = (import.meta.env.VITE_REPO_URL as string | undefined) || (settings.owner && settings.repo ? `https://github.com/${settings.owner}/${settings.repo}` : '')
  const canEdit = Boolean(settings.token && settings.owner && settings.repo)
  const active = notes.find((n) => n.id === activeId) ?? null
  const folders = [...new Set(notes.map((n) => n.folder ?? '').filter(Boolean))].sort()

  const updateSettings = (patch: Partial<GithubSettings>) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    saveSettings(next)
  }

  const select = (id: string | null) => {
    setActiveId(id)
    window.history.replaceState(null, '', id ? `#/${id}` : window.location.pathname)
    nav.close()
  }

  useEffect(() => {
    finishGithubLogin()
      .then((token) => {
        if (token) {
          updateSettings({ token })
          notifications.show({ message: 'Signed in with GitHub', color: 'teal' })
        }
      })
      .catch((e) => notifications.show({ message: e instanceof Error ? e.message : 'Login failed', color: 'red' }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    setLoading(true)
    const load = canEdit ? fetchNotesFromGithub(settings).catch(() => fetchPublishedNotes()) : fetchPublishedNotes()
    load.then((n) => {
      setNotes(n)
      const wanted = hashId()
      setActiveId(n.find((x) => x.id === wanted)?.id ?? n[0]?.id ?? null)
      setLoading(false)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canEdit])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const update = (patch: Partial<Note>) => {
    setNotes((ns) => ns.map((n) => (n.id === activeId ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n)))
    setDirty(true)
  }

  const add = (folder = '', title?: string, body?: string) => {
    const n = newNote(folder, title, body)
    setNotes((ns) => [n, ...ns])
    select(n.id)
    setDirty(true)
  }

  const createFolder = () => {
    const name = folderName.trim()
    if (name) add(name)
    setFolderName('')
    folderModal.close()
  }

  const remove = () => {
    if (!active) return
    const rest = notes.filter((n) => n.id !== active.id)
    setNotes(rest)
    select(rest[0]?.id ?? null)
    setDirty(true)
    del.close()
  }

  const deleteFolder = (mode: 'unfile' | 'delete') => {
    if (folderToDelete === null) return
    const next =
      mode === 'delete'
        ? notes.filter((n) => n.folder !== folderToDelete)
        : notes.map((n) => (n.folder === folderToDelete ? { ...n, folder: '' } : n))
    setNotes(next)
    if (!next.some((n) => n.id === activeId)) select(next[0]?.id ?? null)
    setDirty(true)
    setFolderToDelete(null)
  }

  const importMd = async (file: File | null) => {
    if (!file) return
    const text = await file.text()
    const heading = text.match(/^#\s+(.+)$/m)?.[1]
    add('', heading ?? file.name.replace(/\.(md|markdown|txt)$/i, ''), text)
    notifications.show({ message: `Imported ${file.name}`, color: 'teal' })
  }

  const save = async () => {
    if (!canEdit || saving || !dirty) return
    setSaving(true)
    notifications.show({ id: 'save', loading: true, message: 'Saving to GitHub…', autoClose: false, withCloseButton: false })
    try {
      await saveNotesToGithub(settings, notes)
      setDirty(false)
      notifications.update({ id: 'save', loading: false, color: 'teal', icon: <IconCheck size={16} />, message: 'Saved. Vercel will redeploy shortly.', autoClose: 3500, withCloseButton: true })
    } catch (e) {
      notifications.update({ id: 'save', loading: false, color: 'red', message: e instanceof Error ? e.message : 'Save failed', autoClose: 6000, withCloseButton: true })
    } finally {
      setSaving(false)
    }
  }

  useHotkeys([['mod+S', (e) => { e.preventDefault(); void save() }]], [])

  return (
    <AppShell header={{ height: 60 }} navbar={{ width: 310, breakpoint: 'sm', collapsed: { mobile: !navOpened } }}>
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger opened={navOpened} onClick={nav.toggle} hiddenFrom="sm" size="sm" aria-label="Toggle sidebar" />
            <ThemeIcon className="logo" variant="gradient" gradient={{ from: 'indigo', to: 'pink' }} size={34} radius="md" visibleFrom="xs"><IconNotebook size={20} /></ThemeIcon>
            <Text component="span" aria-label={BRAND} style={{ display: 'inline-flex', alignItems: 'baseline', whiteSpace: 'nowrap', lineHeight: 1.1 }}>
              <Text component="span" fz={{ base: 9, sm: 12 }} fw={600} c="dimmed" style={{ letterSpacing: 0.4 }}>notesby</Text>
              <Text component="span" className="brand-handle" fz={{ base: 13.5, sm: 22 }} fw={800}>@sabmohmaayahai</Text>
            </Text>
            {!canEdit && <Badge variant="light" color="gray" visibleFrom="xs" leftSection={<IconLock size={12} />}>Read-only</Badge>}
            {canEdit && <Badge variant="light" color={dirty ? 'orange' : 'teal'} visibleFrom="xs">{dirty ? 'Unsaved changes' : 'All saved'}</Badge>}
          </Group>

          <Group gap="xs" wrap="nowrap">
            <Tooltip label="About these notes">
              <ActionIcon variant="subtle" color="gray" size="lg" aria-label="About" onClick={about.open}><IconInfoCircle size={20} /></ActionIcon>
            </Tooltip>
            <Tooltip label={scheme === 'dark' ? 'Light mode' : 'Dark mode'}>
              <ActionIcon variant="subtle" color="gray" size="lg" aria-label="Toggle colour scheme" onClick={() => setColorScheme(scheme === 'dark' ? 'light' : 'dark')}>
                {scheme === 'dark' ? <IconSun size={20} /> : <IconMoon size={20} />}
              </ActionIcon>
            </Tooltip>
            {canEdit ? (
              <>
                <Tooltip label="Save to GitHub (Ctrl/⌘+S)">
                  <Button className={dirty ? 'save-pulse' : undefined} leftSection={<IconDeviceFloppy size={18} />} onClick={save} loading={saving} disabled={!dirty}>Save</Button>
                </Tooltip>
                <Menu position="bottom-end" width={230}>
                  <Menu.Target><ActionIcon variant="subtle" color="gray" size="lg" aria-label="More actions"><IconDotsVertical size={20} /></ActionIcon></Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Item leftSection={<IconBraces size={16} />} onClick={json.open}>Edit notes.json</Menu.Item>
                    <FileButton onChange={importMd} accept=".md,.markdown,.txt">
                      {(props) => <Menu.Item leftSection={<IconFileImport size={16} />} closeMenuOnClick={false} {...props}>Import Markdown file</Menu.Item>}
                    </FileButton>
                    <Menu.Item leftSection={<IconDownload size={16} />} onClick={() => download('notes.json', JSON.stringify(notes, null, 2) + '\n', 'application/json')}>Export notes.json</Menu.Item>
                    <Menu.Divider />
                    <Menu.Item leftSection={<IconBrandGithub size={16} />} onClick={auth.open}>GitHub connection</Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              </>
            ) : (
              <Button
                leftSection={<IconPencil size={18} />}
                variant="light"
                onClick={auth.open}
                aria-label="Sign in to edit"
                px={{ base: 10, xs: 'md' }}
                styles={{ section: { marginInlineEnd: 0 } }}
              >
                <Text component="span" inherit visibleFrom="xs" ml={10}>Sign in to edit</Text>
              </Button>
            )}
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar>
        <Sidebar notes={notes} activeId={activeId} query={query} canEdit={canEdit} onQuery={setQuery} onSelect={select} onAdd={(f) => add(f)} onAddFolder={folderModal.open} onDeleteFolder={setFolderToDelete} />
      </AppShell.Navbar>

      <AppShell.Main>
        <div className="main-inner">
          <div className="ambient" aria-hidden="true"><span /><span /><span /></div>
          {!canEdit && !loading && <IntroBanner repoUrl={repoUrl} onMore={about.open} />}
          <div className="main-content">
          {loading ? (
            <Stack align="center" justify="center" h="100%"><Loader /></Stack>
          ) : active ? (
            <NoteEditor key={active.id} note={active} canEdit={canEdit} folders={folders} onChange={update} onDelete={del.open} />
          ) : (
            <Stack align="center" justify="center" h="100%" gap="xs" p="xl">
              <ThemeIcon size={64} radius="xl" variant="light"><IconNotebook size={34} /></ThemeIcon>
              <Title order={3}>{canEdit ? 'Create your first note' : 'Nothing here yet'}</Title>
              <Text c="dimmed" ta="center" maw={420}>
                {canEdit ? 'Use “New note” in the sidebar. Notes support Markdown and Mermaid diagrams.' : 'Notes appear here once the owner publishes them.'}
              </Text>
              {canEdit && <Button onClick={() => add()}>New note</Button>}
            </Stack>
          )}
          </div>
        </div>
      </AppShell.Main>

      <AboutModal opened={aboutOpen} onClose={about.close} repoUrl={repoUrl} />
      <AuthModal opened={authOpen} onClose={auth.close} settings={settings} onChange={updateSettings} />
      <JsonModal opened={jsonOpen} onClose={json.close} notes={notes} onApply={(n) => { setNotes(n); setActiveId(n[0]?.id ?? null); setDirty(true) }} />

      <Modal opened={folderOpen} onClose={folderModal.close} title="New folder" centered>
        <TextInput data-autofocus placeholder="Folder name" value={folderName} onChange={(e) => setFolderName(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && createFolder()} />
        <Group justify="flex-end" mt="md"><Button onClick={createFolder}>Create</Button></Group>
      </Modal>

      <Modal opened={folderToDelete !== null} onClose={() => setFolderToDelete(null)} title={`Delete folder “${folderToDelete ?? ''}”?`} centered>
        <Text size="sm">
          This folder has {notes.filter((n) => n.folder === folderToDelete).length} note(s). Nothing is removed from the repo until you save.
        </Text>
        <Stack gap="xs" mt="md">
          <Button variant="light" onClick={() => deleteFolder('unfile')}>Delete folder, keep the notes</Button>
          <Button color="red" onClick={() => deleteFolder('delete')}>Delete folder and its notes</Button>
          <Button variant="default" onClick={() => setFolderToDelete(null)}>Cancel</Button>
        </Stack>
      </Modal>

      <Modal opened={deleteOpen} onClose={del.close} title="Delete note?" centered>
        <Text size="sm">“{active?.title || 'Untitled'}” will be removed. It's only deleted from the repo once you save.</Text>
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={del.close}>Cancel</Button>
          <Button color="red" onClick={remove}>Delete</Button>
        </Group>
      </Modal>
    </AppShell>
  )
}
