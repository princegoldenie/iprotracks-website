# IPPN iProTracks

The modernization branch of IPPN Global Academy's iProTracks learning platform.

## Stack
- Next.js App Router + TypeScript
- Supabase Auth, Postgres, and Row Level Security
- Responsive custom UI with IPPN brown / gold / cream identity

## Local setup
1. Install Node.js 24.x (the project runtime pinned on Vercel).
2. Copy `.env.example` to `.env.local`.
3. Add the Supabase project URL and publishable key from the Supabase Connect panel.
4. Install dependencies: `npm install`.
5. Run locally: `npm run dev`.

## Environment variables
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Never place a Supabase secret/service-role key in a `NEXT_PUBLIC_*` variable or client-side source.

## Project status
The first commit establishes the Next.js foundation, branded public landing page, and Supabase SSR client helpers. Authenticated areas and data operations are being built incrementally. Database migrations will be designed only after auditing the existing schema and RLS policies.
