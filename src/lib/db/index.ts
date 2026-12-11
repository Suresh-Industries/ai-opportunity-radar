import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";

declare global {
  var __radarDb: DatabaseSync | undefined;
  var __radarDbInitialized: boolean | undefined;
}

const DEFAULT_CATEGORIES = [
  {
    id: "cat-business",
    slug: "business-opportunities",
    name: "Business Opportunities",
    description:
      "Commercial partnerships, B2B market openings, ecosystem launches, and emerging industry plays.",
    icon: "BriefcaseBusiness",
    color: "#6366F1",
  },
  {
    id: "cat-scholarships",
    slug: "scholarships",
    name: "Scholarships",
    description:
      "Academic scholarships, funded fellowships, exchange programs, and merit-based awards.",
    icon: "GraduationCap",
    color: "#06B6D4",
  },
  {
    id: "cat-jobs",
    slug: "jobs-internships",
    name: "Jobs & Internships",
    description:
      "Verified remote roles, engineering positions, research internships, and early-career tracks.",
    icon: "Laptop",
    color: "#22C55E",
  },
  {
    id: "cat-startups",
    slug: "startup-ideas",
    name: "Startup Ideas",
    description:
      "Emerging product launches, Show HN prototypes, founder trends, and early-stage ventures.",
    icon: "Rocket",
    color: "#A855F7",
  },
  {
    id: "cat-market-gaps",
    slug: "market-gaps",
    name: "Market Gaps",
    description:
      "Underserved customer needs, recurring user complaints, and product limitations.",
    icon: "Target",
    color: "#F59E0B",
  },
  {
    id: "cat-grants",
    slug: "grants-competitions",
    name: "Grants & Competitions",
    description:
      "Government R&D grants, non-dilutive innovation funding, hackathons, and global prizes.",
    icon: "Award",
    color: "#EC4899",
  },
] as const;

const DEFAULT_SOURCES = [
  {
    id: "src-remotive",
    name: "Remotive Remote Jobs API",
    slug: "remotive-jobs",
    source_type: "api",
    category_slug: "jobs-internships",
    endpoint_url: "https://remotive.com/api/remote-jobs?limit=25",
    rate_limit_rpm: 15,
    respects_robots: 1,
    is_enabled: 1,
    config: JSON.stringify({ kind: "remotive", limit: 20 }),
  },
  {
    id: "src-arbeitnow",
    name: "Arbeitnow Job Board API",
    slug: "arbeitnow-jobs",
    source_type: "api",
    category_slug: "jobs-internships",
    endpoint_url: "https://www.arbeitnow.com/api/job-board-api",
    rate_limit_rpm: 20,
    respects_robots: 1,
    is_enabled: 1,
    config: JSON.stringify({ kind: "arbeitnow", limit: 20 }),
  },
  {
    id: "src-grants-gov",
    name: "Grants.gov Federal Opportunities API",
    slug: "grants-gov",
    source_type: "api",
    category_slug: "grants-competitions",
    endpoint_url: "https://api.grants.gov/v1/api/search2",
    rate_limit_rpm: 15,
    respects_robots: 1,
    is_enabled: 1,
    config: JSON.stringify({ kind: "grants_gov", limit: 15 }),
  },
  {
    id: "src-opportunitydesk",
    name: "Opportunity Desk Fellowships & Scholarships RSS",
    slug: "opportunity-desk-rss",
    source_type: "rss",
    category_slug: "scholarships",
    endpoint_url: "https://opportunitydesk.org/feed/",
    rate_limit_rpm: 10,
    respects_robots: 1,
    is_enabled: 1,
    config: JSON.stringify({ kind: "rss", limit: 15 }),
  },
  {
    id: "src-ofa",
    name: "Opportunities For Africans Scholarships RSS",
    slug: "opportunities-for-africans-rss",
    source_type: "rss",
    category_slug: "scholarships",
    endpoint_url: "https://www.opportunitiesforafricans.com/feed/",
    rate_limit_rpm: 10,
    respects_robots: 1,
    is_enabled: 1,
    config: JSON.stringify({ kind: "rss", limit: 12 }),
  },
  {
    id: "src-hn-show",
    name: "Hacker News Show HN (Startups & Launches)",
    slug: "hn-show",
    source_type: "api",
    category_slug: "startup-ideas",
    endpoint_url: "https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&hitsPerPage=20",
    rate_limit_rpm: 30,
    respects_robots: 1,
    is_enabled: 1,
    config: JSON.stringify({ kind: "hn_algolia", limit: 15 }),
  },
  {
    id: "src-producthunt",
    name: "Product Hunt Daily Feed",
    slug: "product-hunt-feed",
    source_type: "atom",
    category_slug: "business-opportunities",
    endpoint_url: "https://www.producthunt.com/feed",
    rate_limit_rpm: 10,
    respects_robots: 1,
    is_enabled: 1,
    config: JSON.stringify({ kind: "rss", limit: 15 }),
  },
  {
    id: "src-devto-startup",
    name: "DEV Community Startup Ecosystem API",
    slug: "devto-startup",
    source_type: "api",
    category_slug: "business-opportunities",
    endpoint_url: "https://dev.to/api/articles?tag=startup&per_page=15",
    rate_limit_rpm: 20,
    respects_robots: 1,
    is_enabled: 1,
    config: JSON.stringify({ kind: "devto", limit: 12 }),
  },
  {
    id: "src-hn-gaps",
    name: "Hacker News Ask HN Pain Points & Market Gaps",
    slug: "hn-ask-gaps",
    source_type: "api",
    category_slug: "market-gaps",
    endpoint_url: "https://hn.algolia.com/api/v1/search_by_date?tags=ask_hn&hitsPerPage=15",
    rate_limit_rpm: 30,
    respects_robots: 1,
    is_enabled: 1,
    config: JSON.stringify({ kind: "hn_market_gaps", limit: 12 }),
  },
] as const;

function resolveDbPath(): string {
  const configured = process.env.DATABASE_PATH?.trim();
  if (configured && path.isAbsolute(configured)) {
    return configured;
  }
  const rel = configured ? configured.replace(/^\.?\//, "") : "data/radar.db";
  return path.join(/*turbopackIgnore: true*/ process.cwd(), rel);
}

function initializeSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
      avatar_url TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      email_verified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
    CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);

    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_reset_user ON password_reset_tokens (user_id);

    CREATE TABLE IF NOT EXISTS user_preferences (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      education_level TEXT NOT NULL DEFAULT 'bachelors',
      experience_level TEXT NOT NULL DEFAULT 'intermediate',
      skills TEXT NOT NULL DEFAULT '[]',
      interests TEXT NOT NULL DEFAULT '[]',
      preferred_categories TEXT NOT NULL DEFAULT '[]',
      preferred_locations TEXT NOT NULL DEFAULT '[]',
      job_preferences TEXT NOT NULL DEFAULT '{}',
      scholarship_preferences TEXT NOT NULL DEFAULT '{}',
      notification_settings TEXT NOT NULL DEFAULT '{"inApp":true,"email":false,"deadlineReminders":true,"digestFrequency":"daily"}',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS opportunity_categories (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT 'Radar',
      color TEXT NOT NULL DEFAULT '#6366F1',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS opportunity_sources (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      source_type TEXT NOT NULL CHECK (source_type IN ('api', 'rss', 'atom', 'web')),
      category_slug TEXT NOT NULL REFERENCES opportunity_categories(slug) ON UPDATE CASCADE,
      endpoint_url TEXT NOT NULL,
      rate_limit_rpm INTEGER NOT NULL DEFAULT 30,
      respects_robots INTEGER NOT NULL DEFAULT 1,
      is_enabled INTEGER NOT NULL DEFAULT 1,
      config TEXT NOT NULL DEFAULT '{}',
      last_collected_at TEXT,
      next_scheduled_at TEXT,
      last_status TEXT DEFAULT 'idle',
      last_error TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sources_category ON opportunity_sources (category_slug);
    CREATE INDEX IF NOT EXISTS idx_sources_enabled ON opportunity_sources (is_enabled);

    CREATE TABLE IF NOT EXISTS opportunities (
      id TEXT PRIMARY KEY,
      source_id TEXT REFERENCES opportunity_sources(id) ON DELETE SET NULL,
      external_id TEXT,
      content_hash TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      slug TEXT NOT NULL,
      description TEXT NOT NULL,
      summary TEXT,
      category_slug TEXT NOT NULL REFERENCES opportunity_categories(slug) ON UPDATE CASCADE,
      organization TEXT NOT NULL,
      location TEXT NOT NULL DEFAULT 'Global / Remote',
      is_remote INTEGER NOT NULL DEFAULT 0,
      eligibility TEXT NOT NULL DEFAULT '[]',
      skills_required TEXT NOT NULL DEFAULT '[]',
      deadline TEXT,
      published_at TEXT,
      source_url TEXT NOT NULL,
      collected_at TEXT NOT NULL,
      ai_status TEXT NOT NULL DEFAULT 'pending' CHECK (ai_status IN ('pending', 'completed', 'unconfigured', 'failed')),
      ai_score INTEGER CHECK (ai_score IS NULL OR (ai_score >= 0 AND ai_score <= 100)),
      ai_score_breakdown TEXT,
      ai_summary TEXT,
      ai_analysis TEXT,
      compensation_or_value TEXT,
      metadata TEXT NOT NULL DEFAULT '{}',
      is_duplicate INTEGER NOT NULL DEFAULT 0,
      duplicate_of_id TEXT REFERENCES opportunities(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived', 'expired')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_opps_category ON opportunities (category_slug);
    CREATE INDEX IF NOT EXISTS idx_opps_deadline ON opportunities (deadline);
    CREATE INDEX IF NOT EXISTS idx_opps_collected ON opportunities (collected_at DESC);
    CREATE INDEX IF NOT EXISTS idx_opps_source ON opportunities (source_id);
    CREATE INDEX IF NOT EXISTS idx_opps_status ON opportunities (status, is_duplicate);

    CREATE TABLE IF NOT EXISTS saved_opportunities (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      UNIQUE (user_id, opportunity_id)
    );
    CREATE INDEX IF NOT EXISTS idx_saved_user ON saved_opportunities (user_id);

    CREATE TABLE IF NOT EXISTS opportunity_notes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_notes_user_opp ON opportunity_notes (user_id, opportunity_id);

    CREATE TABLE IF NOT EXISTS application_tracking (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'Interested' CHECK (
        status IN ('Interested', 'Planning to Apply', 'Applied', 'Shortlisted', 'Rejected', 'Completed')
      ),
      reminder_at TEXT,
      notes TEXT,
      applied_at TEXT,
      completed_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (user_id, opportunity_id)
    );
    CREATE INDEX IF NOT EXISTS idx_apps_user_status ON application_tracking (user_id, status);

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      opportunity_id TEXT REFERENCES opportunities(id) ON DELETE SET NULL,
      type TEXT NOT NULL CHECK (
        type IN (
          'new_scholarship',
          'new_internship',
          'relevant_job',
          'new_business_opportunity',
          'market_gap_discovered',
          'deadline_approaching',
          'system'
        )
      ),
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      action_url TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      email_sent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_notifs_user_read ON notifications (user_id, is_read, created_at DESC);

    CREATE TABLE IF NOT EXISTS collection_jobs (
      id TEXT PRIMARY KEY,
      source_id TEXT REFERENCES opportunity_sources(id) ON DELETE SET NULL,
      triggered_by TEXT NOT NULL CHECK (triggered_by IN ('scheduler', 'admin', 'startup')),
      triggered_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'partial', 'failed')),
      items_fetched INTEGER NOT NULL DEFAULT 0,
      items_created INTEGER NOT NULL DEFAULT 0,
      items_duplicates INTEGER NOT NULL DEFAULT 0,
      error_message TEXT,
      started_at TEXT NOT NULL,
      finished_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_jobs_started ON collection_jobs (started_at DESC);

    CREATE TABLE IF NOT EXISTS collection_logs (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL REFERENCES collection_jobs(id) ON DELETE CASCADE,
      source_id TEXT REFERENCES opportunity_sources(id) ON DELETE SET NULL,
      level TEXT NOT NULL CHECK (level IN ('info', 'warn', 'error')),
      message TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_logs_job ON collection_logs (job_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS market_gap_reports (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      problem TEXT NOT NULL,
      target_audience TEXT NOT NULL,
      verified_evidence TEXT NOT NULL DEFAULT '[]',
      existing_solutions TEXT NOT NULL DEFAULT '[]',
      identified_limitations TEXT NOT NULL DEFAULT '[]',
      potential_solution TEXT,
      business_opportunity TEXT,
      ai_hypothesis TEXT,
      source_urls TEXT NOT NULL DEFAULT '[]',
      confidence_level TEXT NOT NULL DEFAULT 'medium' CHECK (confidence_level IN ('low', 'medium', 'high')),
      ai_generated INTEGER NOT NULL DEFAULT 0,
      created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_gaps_created ON market_gap_reports (created_at DESC);
  `);

  const now = new Date().toISOString();

  const insertCat = db.prepare(`
    INSERT INTO opportunity_categories (id, slug, name, description, icon, color, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      description = excluded.description,
      icon = excluded.icon,
      color = excluded.color
  `);

  for (const cat of DEFAULT_CATEGORIES) {
    insertCat.run(cat.id, cat.slug, cat.name, cat.description, cat.icon, cat.color, now);
  }

  const insertSrc = db.prepare(`
    INSERT INTO opportunity_sources (
      id, name, slug, source_type, category_slug, endpoint_url,
      rate_limit_rpm, respects_robots, is_enabled, config, created_at, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO NOTHING
  `);

  for (const src of DEFAULT_SOURCES) {
    insertSrc.run(
      src.id,
      src.name,
      src.slug,
      src.source_type,
      src.category_slug,
      src.endpoint_url,
      src.rate_limit_rpm,
      src.respects_robots,
      src.is_enabled,
      src.config,
      now,
      now
    );
  }

  // Optional admin bootstrap via explicit env var
  const bootstrapEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
  const bootstrapPassword = process.env.ADMIN_BOOTSTRAP_PASSWORD?.trim();
  if (bootstrapEmail && bootstrapPassword) {
    const existingAdmin = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(bootstrapEmail) as { id: string } | undefined;

    if (!existingAdmin) {
      const salt = crypto.randomBytes(16).toString("hex");
      const derived = crypto.scryptSync(bootstrapPassword, salt, 64).toString("hex");
      const userId = crypto.randomUUID();
      db.prepare(`
        INSERT INTO users (id, email, password_hash, full_name, role, is_active, email_verified, created_at, updated_at)
        VALUES (?, ?, ?, ?, 'admin', 1, 1, ?, ?)
      `).run(userId, bootstrapEmail, `${salt}:${derived}`, "Platform Administrator", now, now);

      db.prepare(`
        INSERT INTO user_preferences (id, user_id, updated_at)
        VALUES (?, ?, ?)
      `).run(crypto.randomUUID(), userId, now);
    }
  }
}

export function getDb(): DatabaseSync {
  if (!globalThis.__radarDb) {
    const dbPath = resolveDbPath();
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    globalThis.__radarDb = new DatabaseSync(dbPath);
  }
  if (!globalThis.__radarDbInitialized) {
    initializeSchema(globalThis.__radarDb);
    globalThis.__radarDbInitialized = true;
  }
  return globalThis.__radarDb;
}

export function generateId(): string {
  return crypto.randomUUID();
}
