import { Alert, Button, Collapse, Modal, PasswordInput, Stack, Text, TextInput } from '@mantine/core'
import { IconBrandGithub, IconInfoCircle } from '@tabler/icons-react'
import { useState } from 'react'
import { oauthClientId, startGithubLogin, type GithubSettings } from '../github'

interface Props {
  opened: boolean
  onClose: () => void
  settings: GithubSettings
  onChange: (patch: Partial<GithubSettings>) => void
}

export default function AuthModal({ opened, onClose, settings, onChange }: Props) {
  const [showToken, setShowToken] = useState(false)
  const signedIn = Boolean(settings.token)

  return (
    <Modal opened={opened} onClose={onClose} title={signedIn ? 'GitHub connection' : 'Sign in to edit'} centered>
      <Stack>
        <Text size="sm" c="dimmed">
          Anyone can read the notes. Signing in with GitHub lets you edit them; saving commits <code>public/notes.json</code> to your repo
          and Vercel redeploys.
        </Text>
        <TextInput label="GitHub owner" value={settings.owner} onChange={(e) => onChange({ owner: e.currentTarget.value })} />
        <TextInput label="Repository" value={settings.repo} onChange={(e) => onChange({ repo: e.currentTarget.value })} />
        <TextInput label="Branch" value={settings.branch} onChange={(e) => onChange({ branch: e.currentTarget.value })} />

        {signedIn ? (
          <Button color="red" variant="light" onClick={() => { onChange({ token: '' }); onClose() }}>Sign out</Button>
        ) : (
          <>
            <Button leftSection={<IconBrandGithub size={18} />} disabled={!oauthClientId} onClick={startGithubLogin}>
              Sign in with GitHub
            </Button>
            {!oauthClientId && (
              <Alert icon={<IconInfoCircle size={16} />} color="gray">
                GitHub sign-in isn't configured yet (<code>VITE_GITHUB_CLIENT_ID</code>, see README). You can use a personal access token below.
              </Alert>
            )}
            <Button variant="subtle" size="compact-sm" onClick={() => setShowToken((v) => !v)}>
              {showToken ? 'Hide' : 'Use a personal access token instead'}
            </Button>
            <Collapse expanded={showToken || !oauthClientId}>
              <PasswordInput label="Personal access token" placeholder="github_pat_…" value={settings.token} onChange={(e) => onChange({ token: e.currentTarget.value })} />
              <Text size="xs" c="dimmed" mt={4}>Stored only in this browser (localStorage), never in the code.</Text>
            </Collapse>
          </>
        )}
      </Stack>
    </Modal>
  )
}
