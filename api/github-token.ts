// Vercel serverless function: swaps the OAuth `code` for an access token.
// The client secret lives only here (Vercel env vars), never in the browser.
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })

  const { code } = typeof req.body === 'string' ? JSON.parse(req.body) : req.body ?? {}
  const clientId = process.env.GITHUB_CLIENT_ID
  const clientSecret = process.env.GITHUB_CLIENT_SECRET
  if (!code || !clientId || !clientSecret)
    return res.status(400).json({ error: 'Missing code or server configuration' })

  const r = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code }),
  })
  const data = await r.json()
  if (!data.access_token)
    return res.status(400).json({ error: data.error_description ?? 'GitHub rejected the code' })
  return res.status(200).json({ token: data.access_token })
}
