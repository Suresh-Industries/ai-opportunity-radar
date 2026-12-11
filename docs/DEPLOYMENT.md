# Deployment & Database Setup Guide

## 1. Environment Variables Requiring Configuration

Copy `.env.example` and configure the following secrets in your hosting provider (never commit real keys):

| Variable | Required | Purpose |
| --- | --- | --- |
| `AUTH_SECRET` | **Yes** | 32+ byte random hex string used to sign `aor_session` HS256 JWT cookies. |
| `ADMIN_BOOTSTRAP_EMAIL` / `ADMIN_BOOTSTRAP_PASSWORD` | Recommended | Creates an initial administrator account if not already present. |
| `AI_PROVIDER` | Optional | `anthropic`, `openai`, or `gemini`. |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` | Optional | Enables live LLM summarization, scoring, and market gap synthesis. |
| `RESEND_API_KEY` / `EMAIL_FROM` | Optional | Enables email password resets and email opportunity alerts. |
| `CRON_SECRET` | Recommended | Protects `/api/cron/collect` from unauthorized triggers. |

## 2. Database Setup

### Local / Single-Node SQLite
By default, `src/lib/db/index.ts` initializes `./data/radar.db` automatically using Node 22's built-in `node:sqlite` (`DatabaseSync`) with WAL mode, foreign keys, indexes, and category/source definitions.

### Production Supabase PostgreSQL
1. Create a Supabase project.
2. Apply [`supabase/migrations/0001_initial_schema.sql`](../supabase/migrations/0001_initial_schema.sql) in the Supabase SQL Editor or via Supabase CLI:
   ```bash
   supabase db push
   ```
   This creates all 13 tables (`users`, `password_reset_tokens`, `user_preferences`, `opportunity_categories`, `opportunity_sources`, `opportunities`, `saved_opportunities`, `opportunity_notes`, `application_tracking`, `notifications`, `collection_jobs`, `collection_logs`, `market_gap_reports`), foreign keys, indexes, update triggers, and Row-Level Security (RLS) policies.
3. Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `DATABASE_URL` in your production environment.

## 3. Deploying to Vercel + Scheduled Worker

1. Push the repository to GitHub (verify `.env.local` and `data/*.db` are ignored).
2. Import the repository into Vercel and set all production environment variables.
3. `vercel.json` configures Vercel Cron to invoke `/api/cron/collect` every 6 hours (`0 */6 * * *`) using `CRON_SECRET`.
4. Note: Because Vercel Serverless Functions have ephemeral local disks, use Supabase PostgreSQL (or a persistent hosted Postgres/Turso volume) for production persistence, or run on a persistent Node container (Fly.io / Railway / Render) with a mounted `/data` volume for SQLite.
