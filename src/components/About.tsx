import { useState } from 'react'
import { Anchor, Box, Button, CloseButton, Code, Group, List, Modal, Paper, Stack, Text, ThemeIcon, Title } from '@mantine/core'
import { IconBrandGithub, IconHeart, IconSparkles } from '@tabler/icons-react'
import { BRAND } from '../brand'

const DISMISS_KEY = 'notes-app:intro-dismissed'
const wasDismissed = () => {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

interface Props {
  repoUrl: string
}

/** Short note at the top of the read-only view: whose notes these are. */
export function IntroBanner({ repoUrl, onMore }: Props & { onMore: () => void }) {
  const [hidden, setHidden] = useState(wasDismissed)
  if (hidden) return null
  const dismiss = () => {
    setHidden(true)
    try {
      localStorage.setItem(DISMISS_KEY, '1')
    } catch {
      /* private mode: just hide for this visit */
    }
  }
  return (
    <Paper withBorder radius="md" p="sm" m="md" className="no-print banner-in"
      style={{ background: 'light-dark(var(--mantine-color-indigo-0), var(--mantine-color-dark-6))' }}>
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <Group gap="sm" align="flex-start" wrap="nowrap">
          <ThemeIcon className="sparkle" variant="light" size={30} radius="xl" color="pink"><IconSparkles size={17} /></ThemeIcon>
          <Box>
            <Text fw={600} size="sm">These are my personal notes.</Text>
            <Text size="sm" c="dimmed">
              A little notes collection I built for my own use. You’re reading the public, read-only copy.{' '}
              Want one like it? Clone it, add your own credentials, and it’s yours.{' '}
              <Anchor size="sm" component="button" type="button" onClick={onMore}>How to get your own</Anchor>
              {repoUrl && <> · <Anchor size="sm" href={repoUrl} target="_blank" rel="noreferrer">View source</Anchor></>}
            </Text>
          </Box>
        </Group>
        <CloseButton aria-label="Dismiss intro" onClick={dismiss} />
      </Group>
    </Paper>
  )
}

export function AboutModal({ opened, onClose, repoUrl }: Props & { opened: boolean; onClose: () => void }) {
  return (
    <Modal opened={opened} onClose={onClose} size="lg" centered title={<Title order={4}>About {BRAND}</Title>}>
      <Stack gap="md">
        <Text>
          This is my <b>personal notes collection</b>, a small app I made for my own use. I write in Markdown (diagrams
          included), save straight to GitHub, and Vercel publishes it so I can read it anywhere.
        </Text>
        <Text>
          What you’re seeing is the public, read-only version. Only I can edit, because editing needs my GitHub
          credentials. It’s not a hosted service you can sign up to.
        </Text>

        <Paper withBorder p="md" radius="md">
          <Group gap="xs" mb="xs">
            <ThemeIcon variant="light" size="sm" color="pink"><IconHeart size={14} /></ThemeIcon>
            <Text fw={600}>Want your own? Clone it and add your credentials</Text>
          </Group>
          <List type="ordered" spacing="xs" size="sm">
            <List.Item>Fork or clone the repo{repoUrl && <> (<Anchor href={repoUrl} target="_blank" rel="noreferrer">{repoUrl.replace('https://github.com/', '')}</Anchor>)</>}, then empty <Code>public/notes.json</Code> (set it to <Code>[]</Code>).</List.Item>
            <List.Item>Push it to your own GitHub repo and import that repo in Vercel.</List.Item>
            <List.Item>In GitHub → Developer settings, create an <b>OAuth App</b> (callback URL = your Vercel URL).</List.Item>
            <List.Item>
              In Vercel add the env vars <Code>VITE_GITHUB_OWNER</Code>, <Code>VITE_GITHUB_REPO</Code>, <Code>VITE_GITHUB_CLIENT_ID</Code>,{' '}
              <Code>GITHUB_CLIENT_ID</Code> and <Code>GITHUB_CLIENT_SECRET</Code>, then redeploy. (Or skip OAuth and paste a personal access token.)
            </List.Item>
            <List.Item>Open your site, click <b>Sign in to edit</b>, and write. Saving commits to <i>your</i> repo.</List.Item>
          </List>
        </Paper>

        <Group justify="space-between">
          {repoUrl ? (
            <Button component="a" href={repoUrl} target="_blank" rel="noreferrer" variant="light" leftSection={<IconBrandGithub size={18} />}>View on GitHub</Button>
          ) : <span />}
          <Button onClick={onClose}>Got it</Button>
        </Group>
      </Stack>
    </Modal>
  )
}
