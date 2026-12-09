# notesby@sabmohmaayahai

My **personal notes collection**, built for my own use. Visitors see a read-only copy; only I can edit.
**Want your own?** Clone this repo, empty `public/notes.json` (`[]`), add your own credentials (below), and deploy to Vercel.


React + TypeScript + Vite. Notes live in `public/notes.json` in this repo.

- **Visitors** see the notes bundled in the deployed site (read-only).
- **You** open "Sign in to edit", enter your GitHub owner/repo/branch and a
  fine-grained personal access token (Contents: read & write on this repo).
  "Save to GitHub" commits `public/notes.json`; Vercel redeploys on push.

The token is stored only in your browser's localStorage, never in the code.

## Features
- Public read-only view for visitors (rendered Markdown, Mermaid diagrams, deep links like `/#/<note-id>`)
- After signing in: Markdown editor with toolbar, Write/Split/Preview, Ctrl/Cmd+S to save
- Folders, pinned notes, colour labels, search, dark mode
- Mermaid diagrams with themes (including a colourful one)
- Delete notes or whole folders (keep or delete the notes inside); nothing is removed from the repo until you save
- Print any note or save it as a PDF (works for visitors too)
- Edit the raw `notes.json`, export it, import `.md` files, download any note as `.md`

## Run
    npm install
    npm run dev

## Deploy
1. Push this folder to a GitHub repo.
2. Import the repo in Vercel (Vite is auto-detected).

## Sign in with GitHub (no token pasting)
1. Create an OAuth App at github.com/settings/developers; set the callback URL to your Vercel URL.
2. In Vercel env vars add `VITE_GITHUB_CLIENT_ID`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`,
   `VITE_GITHUB_OWNER`, `VITE_GITHUB_REPO` (and `VITE_GITHUB_SCOPE=repo` for a private repo), then redeploy.
3. Open the site, click "Sign in to edit" -> "Sign in with GitHub". The OAuth flow needs the
   serverless function in `api/`, so locally use `vercel dev` (plain `npm run dev` can't run it).
