# 75 Day Challenge — Production Web App

A deployable multi-user habit challenge app built with Next.js, TypeScript, Supabase and Lucide.

## Features

- Passwordless email authentication
- Create a 75-day challenge with custom habits
- Shareable challenge invite URLs
- Join challenges with a display name
- Daily habit check-ins with optimistic UI
- Completion percentage and streak calculation
- 75-day visual progress grid
- Group leaderboard
- Responsive dark/amber UI
- PostgreSQL persistence
- Row Level Security policies

## 1. Install locally

```bash
npm install
cp .env.example .env.local
```

## 2. Create Supabase project

Create a project at Supabase. Open SQL Editor and run the complete contents of:

```text
supabase/schema.sql
```

Then go to Project Settings → API and copy your project URL and anon/publishable key into `.env.local`:

```text
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

In Authentication → URL Configuration, set:

- Site URL: `http://localhost:3000` for local development
- Add `http://localhost:3000/auth/callback` to redirect URLs

## 3. Run locally

```bash
npm run dev
```

Open `http://localhost:3000`.

## 4. Deploy to Vercel

1. Push this folder to a GitHub repository.
2. Import that repository into Vercel.
3. Add both environment variables from `.env.local`.
4. Deploy.
5. Copy your Vercel production URL.
6. In Supabase Authentication → URL Configuration:
   - Set Site URL to your production URL.
   - Add `https://YOUR-DOMAIN/auth/callback` as an allowed redirect URL.

## Production notes

The included database policies intentionally make challenge titles, tasks, member display names and progress readable to anyone with access to a challenge URL, which matches the shared-group design. If challenges need to be private, replace public read policies with membership-based policies and add an invite-token flow.

For higher-scale production use, add:
- transactional RPC for challenge creation
- rate limiting / abuse protection
- error monitoring
- automated tests and CI
- account/profile management
- owner settings UI
- delete/export account workflows
