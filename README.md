# Secret Santa (Vercel + Supabase)

1. **Supabase**: create a project, open SQL Editor, run `supabase.sql`.
2. **config.js**: paste your project URL and the *publishable* key (`sb_publishable_...`).
3. **Vercel**: import this folder as a project (no build step; framework "Other").
   Add the environment variable `ANTHROPIC_API_KEY` (optional: `ANTHROPIC_MODEL`).
4. Deploy. Open the site, create an event, run the draw, share the private links.

Never commit or paste `sb_secret_...`, `sbp_...`, GitHub or Anthropic keys into the page code.
Only `ANTHROPIC_API_KEY` is used, and only server-side in `api/ai.js`.

Notes
- No sign-in. Each person's link holds the key that unseals their match; the host's link holds the host secret.
- Anyone who has the site and Supabase URL could overwrite rows (RLS allows anon updates). Fine for friends and family; add Supabase Auth or edge functions for stricter protection.
- Data refreshes by polling every few seconds.
