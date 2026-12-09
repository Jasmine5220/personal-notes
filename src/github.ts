export interface Note {
  id: string
  title: string
  body: string
  folder?: string
  color?: string
  diagramTheme?: string
  pinned?: boolean
  updatedAt: string
}

export interface GithubSettings {
  owner: string
  repo: string
  branch: string
  token: string
}

const PATH = 'public/notes.json'
const SETTINGS_KEY = 'notes-app:github'

export function loadSettings(): GithubSettings {
  const defaults: GithubSettings = {
    owner: import.meta.env.VITE_GITHUB_OWNER ?? '',
    repo: import.meta.env.VITE_GITHUB_REPO ?? '',
    branch: import.meta.env.VITE_GITHUB_BRANCH ?? 'main',
    token: '',
  }
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults
  } catch {
    return defaults
  }
}

export function saveSettings(s: GithubSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
}

const toBase64 = (text: string) => {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin)
}

const fromBase64 = (b64: string) => {
  const bin = atob(b64.replace(/\n/g, ''))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

const api = (s: GithubSettings) =>
  `https://api.github.com/repos/${s.owner}/${s.repo}/contents/${PATH}`

const headers = (s: GithubSettings) => ({
  Authorization: `Bearer ${s.token}`,
  Accept: 'application/vnd.github+json',
})

/** Notes as deployed (what every visitor sees). */
export async function fetchPublishedNotes(): Promise<Note[]> {
  const res = await fetch(`/notes.json?t=${Date.now()}`)
  if (!res.ok) return []
  try {
    return await res.json()
  } catch {
    return []
  }
}

/** Latest notes straight from the repo (for the editor). */
export async function fetchNotesFromGithub(s: GithubSettings): Promise<Note[]> {
  const res = await fetch(`${api(s)}?ref=${encodeURIComponent(s.branch)}`, {
    headers: headers(s),
    cache: 'no-store',
  })
  if (res.status === 404) return []
  if (!res.ok) throw new Error(`GitHub: ${res.status} ${res.statusText}`)
  const json = await res.json()
  return JSON.parse(fromBase64(json.content))
}

/** Commits notes.json to the repo; Vercel redeploys on push. */
export async function saveNotesToGithub(s: GithubSettings, notes: Note[]) {
  let sha: string | undefined
  const current = await fetch(`${api(s)}?ref=${encodeURIComponent(s.branch)}`, {
    headers: headers(s),
    cache: 'no-store',
  })
  if (current.ok) sha = (await current.json()).sha
  else if (current.status !== 404)
    throw new Error(`GitHub: ${current.status} ${current.statusText}`)

  const res = await fetch(api(s), {
    method: 'PUT',
    headers: { ...headers(s), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: `Update notes (${new Date().toISOString()})`,
      content: toBase64(JSON.stringify(notes, null, 2) + '\n'),
      branch: s.branch,
      sha,
    }),
  })
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}))
    throw new Error(`GitHub: ${res.status} ${detail.message ?? res.statusText}`)
  }
}

const STATE_KEY = 'notes-app:oauth-state'
export const oauthClientId: string = import.meta.env.VITE_GITHUB_CLIENT_ID ?? ''

/** Sends the browser to GitHub to approve access. */
export function startGithubLogin() {
  const state = crypto.randomUUID()
  sessionStorage.setItem(STATE_KEY, state)
  const params = new URLSearchParams({
    client_id: oauthClientId,
    scope: import.meta.env.VITE_GITHUB_SCOPE ?? 'public_repo',
    state,
    redirect_uri: window.location.origin,
  })
  window.location.href = `https://github.com/login/oauth/authorize?${params}`
}

/** If we just came back from GitHub, trade the code for a token. */
export async function finishGithubLogin(): Promise<string | null> {
  const url = new URL(window.location.href)
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  if (!code) return null
  window.history.replaceState({}, '', url.origin + url.pathname)
  if (!state || state !== sessionStorage.getItem(STATE_KEY)) throw new Error('Login state mismatch')
  sessionStorage.removeItem(STATE_KEY)
  const res = await fetch('/api/github-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? 'Login failed')
  return data.token as string
}
