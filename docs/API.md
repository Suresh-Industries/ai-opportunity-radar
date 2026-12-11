# API Documentation

All API routes live under `src/app/api/` and validate payloads with `zod`. Protected routes enforce server-side session verification via HTTP-only signed JWT cookies (`aor_session`).

## Authentication

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create user account (`fullName`, `email`, `password`), initialize preferences, set session cookie. |
| `POST` | `/api/auth/login` | Public | Verify credentials and set `aor_session` cookie. |
| `POST` | `/api/auth/logout` | Public | Clear `aor_session` cookie. |
| `GET` | `/api/auth/me` | User | Return authenticated user profile. |
| `PATCH` | `/api/auth/me` | User | Update `fullName` / `avatarUrl`. |
| `POST` | `/api/auth/forgot-password` | Public | Generate expiring SHA-256 hashed reset token and dispatch email when `RESEND_API_KEY` is configured. |
| `POST` | `/api/auth/reset-password` | Public | Validate reset token and update password. |

## Opportunities & Discovery

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/opportunities` | Optional User | Filter by `category`, `q`, `remote=true`, `sort` (`newest` \| `match` \| `deadline` \| `ai_score`), `limit`, `offset`. |
| `GET` | `/api/opportunities/[id]` | Optional User | Full opportunity details, source attribution, AI config status, user notes, and tracking status. |
| `POST` | `/api/opportunities/[id]/analyze` | User | Run configured LLM analysis (`503` with clear message if API key is unconfigured). |
| `GET/POST/DELETE` | `/api/opportunities/saved` | User | List, bookmark, or unbookmark opportunities. |
| `POST/DELETE` | `/api/opportunities/notes` | User | Create or delete private opportunity notes. |

## Personalization, Applications, Market Gaps & Notifications

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard/overview` | User | Real DB counts, category distribution, personalized recommendations, deadlines, and collection schedule. |
| `GET/PUT` | `/api/preferences` | User | Read or update education, experience, skills, interests, categories, locations, and notification rules. |
| `GET/POST/DELETE` | `/api/applications` | User | Manage application pipeline (`Interested`, `Planning to Apply`, `Applied`, `Shortlisted`, `Rejected`, `Completed`). |
| `GET/POST` | `/api/market-gaps` | User | List verified market gap reports or log a new sourced observation. |
| `POST` | `/api/market-gaps/[id]/analyze` | User | Run AI synthesis on verified market gap evidence. |
| `GET/PATCH` | `/api/notifications` | User | List notifications and mark single or all items read. |

## Admin & Scheduled Jobs

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/admin/overview` | Admin (`403` otherwise) | System metrics, AI breakdown, collection jobs, logs, and recent alerts. |
| `GET/POST/PATCH` | `/api/admin/sources` | Admin | View, create, enable/disable, and update discovery sources. |
| `POST` | `/api/admin/collect` | Admin | Trigger full or single-source collection job. |
| `GET/PATCH` | `/api/admin/users` | Admin | List users, update roles, or suspend/activate accounts. |
| `GET/PATCH` | `/api/admin/opportunities` | Admin | Inspect duplicates and archive/restore listings. |
| `GET/POST` | `/api/cron/collect` | `Bearer CRON_SECRET` | External / Vercel Cron endpoint for scheduled discovery runs. |
| `GET` | `/api/health` | Public | Database connectivity, opportunity count, and AI configuration readiness check. |
