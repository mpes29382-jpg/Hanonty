# Hanonty♥️ (Phase 1–3 core)
## Run locally
1. Install Node.js 20+ from nodejs.org.
2. `npm install`
3. `cp .env.example .env` then fill in the two values (Supabase > Project Settings > API: Project URL and anon key. Never the service_role key).
4. Supabase > SQL Editor > New query > paste `supabase/schema.sql` > Run.
5. Supabase > Authentication > URL Configuration: set Site URL to `http://localhost:5173` (and your deployed URL later) so password-reset links work.
6. `npm run dev` and open http://localhost:5173
7. Optional: after you sign up, uncomment the last line of schema.sql to make yourself admin. Haneen's account gets no admin rights.
## Deploy
Push to GitHub, import in Vercel or Netlify, add the same two env vars, build command `npm run build`, output `dist`.
## Admin
After you sign up, run in SQL Editor: `insert into public.admin_users select id from auth.users where email='YOUR-EMAIL';` Then an "الإدارة" tab appears for you only (Haneen's account never gets it). Uploads, edits and deletes are enforced by RLS and storage policies, not by the hidden tab.
## YouTube API key (for Her Music Corner)
1. Go to console.cloud.google.com and create a project.
2. APIs & Services > Library > search "YouTube Data API v3" > Enable.
3. APIs & Services > Credentials > Create credentials > API key.
4. Click the key > API restrictions > Restrict key > choose YouTube Data API v3 only. Save.
5. Put it in the SERVER environment only, never in a VITE_ variable: locally in `.env.local` as `YOUTUBE_API_KEY=...`, online in Vercel > Project > Settings > Environment Variables.
The free quota allows roughly 100 searches per day (each search costs 100 units of 10,000).
## Running with music search
Search runs in `api/search.ts`, a Vercel function, so plain `npm run dev` shows a clear "search unavailable" message. To test locally: `npx vercel dev` (log in when asked). Deploying on Vercel works with no extra steps besides the env vars: YOUTUBE_API_KEY, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY.
If you ran the older schema already, also run `supabase/migration_music.sql` once.
## Welcome ambience
Add your own licensed track as `public/ambience.mp3`. Nothing plays until she taps the button.
Some songs cannot be embedded; the app then shows a link to open them on YouTube.
