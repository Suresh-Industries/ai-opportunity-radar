# AI Opportunity Radar 📡

> **Discover Opportunities Before Everyone Else.**

AI Opportunity Radar is a full-stack opportunity intelligence platform that discovers, normalizes, deduplicates, scores, and tracks scholarships, remote jobs, internships, grants, startup launches, and verified market gaps from public sources.

---

## Key Capabilities

- **Modular Opportunity Discovery Engine**: Scheduled, `robots.txt`-compliant connectors for Remotive, Arbeitnow, Grants.gov, Opportunity Desk RSS, Opportunities For Africans RSS, Hacker News Show HN / Ask HN, Product Hunt Feed, and DEV Community API.
- **Configurable AI Intelligence Engine**: Supports Anthropic Claude, OpenAI, or Gemini via environment variables (`AI_PROVIDER`) for structured summarization, eligibility extraction, deadline interpretation, and 5-factor 0–100 scoring. Displays clear configuration status when API keys are absent without fabricating results.
- **Market Gap Intelligence**: Separates verified source evidence and direct citations from AI-generated product hypotheses and limitation analyses.
- **Personalized Matching**: Ranks opportunities (`0–100%` match) against user skills, education, experience level, preferred categories, and remote/location preferences, highlighting matching skills and gaps.
- **Saved Opportunities & Application Pipeline**: Bookmark listings, attach private notes, set reminders, and manage stages (`Interested`, `Planning to Apply`, `Applied`, `Shortlisted`, `Rejected`, `Completed`).
- **Notifications & Alerts**: In-app alerts with read/unread tracking, approaching deadline reminders, and optional Resend email delivery.
- **Protected Admin Console**: Server-side role-verified console for managing sources, triggering collection jobs, inspecting logs, moderating duplicates, and managing users.

---

## Architecture & Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack, `src/proxy.ts`) + TypeScript
- **Styling & Motion**: Tailwind CSS v4, Motion (`motion/react`), Lucide React
- **Validation & Auth**: Zod, `jose` HS256 HTTP-only signed session cookies, `node:crypto` (`scryptSync` + `timingSafeEqual`)
- **Database**:
  - **Local Zero-Config Runtime**: Built-in `node:sqlite` (`DatabaseSync` in `./data/radar.db` with WAL mode and foreign keys)
  - **Production Cloud Schema**: Full Supabase PostgreSQL DDL + Row-Level Security migrations in [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)

---

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env.local
   ```
   Update `.env.local` with a strong `AUTH_SECRET` and optional `ADMIN_BOOTSTRAP_PASSWORD` / `ANTHROPIC_API_KEY` (or OpenAI/Gemini key).

3. **Run initial discovery collection**:
   ```bash
   npm run collect
   ```

4. **Start development or production server**:
   ```bash
   npm run dev
   # or
   npm run build && npm run start
   ```

5. **Run verification suite**:
   ```bash
   npx tsc --noEmit
   npm run lint
   npm test
   ```

---

## Documentation

- [API Documentation](docs/API.md)
- [Data Source Configuration Guide](docs/DATA_SOURCES.md)
- [Deployment & Database Setup Guide](docs/DEPLOYMENT.md)
- [Supabase Migration SQL](supabase/migrations/0001_initial_schema.sql)
