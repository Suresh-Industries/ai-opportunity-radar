# Data Source Configuration Guide

AI Opportunity Radar uses a modular connector architecture (`src/lib/discovery/`) designed to collect real, verifiable public opportunities while respecting source policies.

## Compliance & Safeguards

1. **`robots.txt` Verification**: Before fetching a source with `respects_robots = 1`, `src/lib/discovery/robots.ts` checks `Disallow` rules for `User-Agent: *` and aborts if disallowed.
2. **Rate Limiting & Retry Backoff**: Connectors use bounded result limits, request timeouts (`10s`), and exponential backoff on transient `429` / `5xx` responses.
3. **Deduplication**:
   - Exact deduplication via SHA-256 `content_hash` (`normalized(source_url) + normalized(title)`).
   - Near-duplicate detection within the same category using Jaccard token similarity (`>= 0.85`), flagged as `is_duplicate = 1` with `duplicate_of_id` preserved for admin review.
4. **No Fabricated Data**: If an external source fails or times out, the error is logged to `collection_logs` and surfaced in the Admin Console—never replaced with synthetic records.

## Pre-Configured Public Sources

| Slug | Type | Category | Endpoint |
| --- | --- | --- | --- |
| `remotive-jobs` | `api` | `jobs-internships` | `https://remotive.com/api/remote-jobs?limit=25` |
| `arbeitnow-jobs` | `api` | `jobs-internships` | `https://www.arbeitnow.com/api/job-board-api` |
| `grants-gov` | `api` | `grants-competitions` | `https://api.grants.gov/v1/api/search2` |
| `opportunity-desk-rss` | `rss` | `scholarships` | `https://opportunitydesk.org/feed/` |
| `opportunities-for-africans-rss` | `rss` | `scholarships` | `https://www.opportunitiesforafricans.com/feed/` |
| `hn-show` | `api` | `startup-ideas` | `https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&hitsPerPage=20` |
| `product-hunt-feed` | `atom` | `business-opportunities` | `https://www.producthunt.com/feed` |
| `devto-startup` | `api` | `business-opportunities` | `https://dev.to/api/articles?tag=startup&per_page=15` |
| `hn-ask-gaps` | `api` | `market-gaps` | `https://hn.algolia.com/api/v1/search_by_date?tags=ask_hn&hitsPerPage=15` |

## Adding New Sources

Admins can add new RSS, Atom, or JSON API sources directly from `/admin` → **Data Sources** → **Add Data Source**, or register custom connectors inside `src/lib/discovery/connectors.ts`.
