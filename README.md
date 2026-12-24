# VLSS League Manager

A responsive React dashboard for VLSS (Viet League Soccer San Jose). Manage teams and player rosters, set team logos, set the season dates, schedule fixtures, update match scores, and review standings and league statistics.

## Supabase cloud setup

The app runs locally with browser storage until Supabase is configured. To enable shared league data, admin authentication, live scoreboard sync, and team/player image uploads:

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql). It creates the shared JSONB league-state table, private admin allow-list, row-level security rules, realtime publication, and public image buckets for player portraits and team logos. Email/password credentials are handled by Supabase Auth and are not stored in the VLSS tables.
3. In Supabase Authentication, keep public sign-ups disabled and create an account for each trusted administrator under **Authentication → Users**. Set a strong password there and confirm the email if email confirmation is enabled. In the final enrollment block of `supabase/schema.sql`, replace `thuhaile@gmail.com` with the exact Auth email and run the block in the SQL Editor. It links the Auth user to `league_admins`; only enrolled accounts can manage league data or upload images. The SQL block intentionally does not set or require a password.
4. In Supabase Authentication → URL Configuration, add the deployed app URL (and local development URL) to the allowed redirect URLs so password-reset links can return to the app.
5. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the project's API settings. The anon/publishable key is intended for browser use; never put a service-role key in this app.
6. Restart the development server. Viewers can read the public schedule and scoreboard; admins choose **Sign in** to sign in with their email and password. **Forgot password?** sends a Supabase Auth reset email and returns the user to the app to set a new password. Updates are stored in Supabase and broadcast to connected clients. Existing local data is used to initialize the league row the first time an admin signs in and no cloud row exists.

Supabase quotas and free-plan policies can change. Check current limits before relying on the free tier for production.

## Run locally

1. Install Node.js (18+ recommended).
2. Run `npm install` in this folder.
3. Run `npm run dev` and open the local address Vite prints.

Run `npm run build` to create a production build. League data can be viewed from the local browser cache, but updates are disabled until Supabase is configured and an authenticated account is enrolled in `league_admins`. With Supabase configured, signed-in admins sync shared changes to the cloud; anonymous visitors and authenticated non-admins have read-only access. Use **Reset demo data** in League settings while signed in as an admin to restore sample league data.

## Features

- Overview dashboard with league health, live score, next fixture, recent results, and table preview.
- Dedicated scoreboard for live matches, matchday results, and quick score updates.
- Admins can attach a YouTube live link to a match; the stream is embedded on the scoreboard while the game is live.
- Team directory with public team and player profile pages, roster/player profile management, and admin-uploadable team/player images.
- Fixture schedule with match date, kickoff, home/away teams, venue, and score editing.
- Standings calculated from completed scores (points, goal difference, and goals for).
- Admins can record yellow and red cards for each rostered player in a match; team and player season totals appear in the team directory and league statistics.
- League-wide statistics and season duration configuration.
- A public league rules page with admin-only rich-text editing, formatting controls, and publishing to shared league data.
- Responsive layout for desktop and mobile.
