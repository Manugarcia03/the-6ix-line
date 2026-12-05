# The 6ix Line

Hackathon photo app: Board (upload with AI tags + compression), Map (search + grouped filters), Transfer (social ratio crops, PNG/JPEG/WebP, link + QR share).

Stack: Next.js + Tailwind + Supabase (Postgres, Storage, RLS) on Vercel. AI tags use the Vercel AI Gateway (`AI_TAG_MODEL`, default `google/gemini-2.5-flash-lite`).

App name lives in `src/lib/config.ts`.

## Deploy
Pushes to `main` deploy to Vercel automatically.
