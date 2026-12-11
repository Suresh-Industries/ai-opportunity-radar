import { getDb } from "@/lib/db";
import { computePersonalMatch, PersonalMatchResult, UserPreferencesData } from "@/lib/matching/scorer";
import { getAiConfigStatus } from "@/lib/ai/provider";

export interface OpportunityRow {
  id: string;
  source_id: string | null;
  title: string;
  slug: string;
  description: string;
  summary: string | null;
  category_slug: string;
  organization: string;
  location: string;
  is_remote: number;
  eligibility: string;
  skills_required: string;
  deadline: string | null;
  published_at: string | null;
  source_url: string;
  collected_at: string;
  ai_status: "pending" | "completed" | "unconfigured" | "failed";
  ai_score: number | null;
  ai_score_breakdown: string | null;
  ai_summary: string | null;
  ai_analysis: string | null;
  compensation_or_value: string | null;
  metadata: string;
  is_duplicate: number;
  status: string;
  source_name?: string | null;
}

export interface EnrichedOpportunity {
  id: string;
  title: string;
  slug: string;
  description: string;
  summary: string;
  categorySlug: string;
  organization: string;
  location: string;
  isRemote: boolean;
  eligibility: string[];
  skillsRequired: string[];
  deadline: string | null;
  publishedAt: string | null;
  sourceUrl: string;
  sourceName: string | null;
  collectedAt: string;
  aiStatus: "pending" | "completed" | "unconfigured" | "failed";
  aiScore: number | null;
  aiScoreBreakdown: Record<string, number> | null;
  aiSummary: string | null;
  aiAnalysis: Record<string, unknown> | null;
  compensationOrValue: string | null;
  isSaved: boolean;
  applicationStatus: string | null;
  personalMatch: PersonalMatchResult;
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getUserPreferences(userId: string): UserPreferencesData | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM user_preferences WHERE user_id = ?")
    .get(userId) as
    | {
        education_level: string;
        experience_level: string;
        skills: string;
        interests: string;
        preferred_categories: string;
        preferred_locations: string;
        job_preferences: string;
        scholarship_preferences: string;
        notification_settings: string;
      }
    | undefined;

  if (!row) return null;
  return {
    educationLevel: row.education_level,
    experienceLevel: row.experience_level,
    skills: safeJsonParse<string[]>(row.skills, []),
    interests: safeJsonParse<string[]>(row.interests, []),
    preferredCategories: safeJsonParse<string[]>(row.preferred_categories, []),
    preferredLocations: safeJsonParse<string[]>(row.preferred_locations, []),
    jobPreferences: safeJsonParse(row.job_preferences, {}),
    scholarshipPreferences: safeJsonParse(row.scholarship_preferences, {}),
    notificationSettings: safeJsonParse(row.notification_settings, {
      inApp: true,
      email: false,
      deadlineReminders: true,
      digestFrequency: "daily",
    }),
  };
}

export function enrichOpportunity(
  row: OpportunityRow,
  prefs: UserPreferencesData | null,
  savedSet: Set<string>,
  appMap: Map<string, string>
): EnrichedOpportunity {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    summary: row.summary || row.description.slice(0, 220),
    categorySlug: row.category_slug,
    organization: row.organization,
    location: row.location,
    isRemote: row.is_remote === 1,
    eligibility: safeJsonParse<string[]>(row.eligibility, []),
    skillsRequired: safeJsonParse<string[]>(row.skills_required, []),
    deadline: row.deadline,
    publishedAt: row.published_at,
    sourceUrl: row.source_url,
    sourceName: row.source_name || null,
    collectedAt: row.collected_at,
    aiStatus: row.ai_status,
    aiScore: row.ai_score,
    aiScoreBreakdown: safeJsonParse<Record<string, number> | null>(row.ai_score_breakdown, null),
    aiSummary: row.ai_summary,
    aiAnalysis: safeJsonParse<Record<string, unknown> | null>(row.ai_analysis, null),
    compensationOrValue: row.compensation_or_value,
    isSaved: savedSet.has(row.id),
    applicationStatus: appMap.get(row.id) || null,
    personalMatch: computePersonalMatch(row, prefs),
  };
}

export function queryOpportunities(params: {
  userId?: string | null;
  category?: string | null;
  q?: string | null;
  remoteOnly?: boolean;
  sort?: string | null;
  limit?: number;
  offset?: number;
}) {
  const db = getDb();
  const where: string[] = ["o.status = 'active'", "o.is_duplicate = 0"];
  const args: Array<string | number> = [];

  if (params.category && params.category !== "all") {
    where.push("o.category_slug = ?");
    args.push(params.category);
  }
  if (params.remoteOnly) {
    where.push("o.is_remote = 1");
  }
  if (params.q && params.q.trim()) {
    const pattern = `%${params.q.trim()}%`;
    where.push("(o.title LIKE ? OR o.description LIKE ? OR o.organization LIKE ? OR o.skills_required LIKE ?)");
    args.push(pattern, pattern, pattern, pattern);
  }

  let orderBy = "COALESCE(o.published_at, o.collected_at) DESC";
  if (params.sort === "deadline") {
    orderBy = "CASE WHEN o.deadline IS NULL THEN 1 ELSE 0 END ASC, o.deadline ASC";
  } else if (params.sort === "ai_score") {
    orderBy = "COALESCE(o.ai_score, -1) DESC, o.collected_at DESC";
  }

  const limit = Math.min(Math.max(params.limit ?? 30, 1), 100);
  const offset = Math.max(params.offset ?? 0, 0);

  const whereClause = where.join(" AND ");
  const totalRow = db
    .prepare(`SELECT COUNT(*) as total FROM opportunities o WHERE ${whereClause}`)
    .get(...args) as { total: number };

  const rows = db
    .prepare(
      `SELECT o.*, s.name as source_name
       FROM opportunities o
       LEFT JOIN opportunity_sources s ON s.id = o.source_id
       WHERE ${whereClause}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`
    )
    .all(...args, limit, offset) as unknown as OpportunityRow[];

  const prefs = params.userId ? getUserPreferences(params.userId) : null;
  const savedSet = new Set<string>();
  const appMap = new Map<string, string>();

  if (params.userId) {
    const savedRows = db
      .prepare("SELECT opportunity_id FROM saved_opportunities WHERE user_id = ?")
      .all(params.userId) as Array<{ opportunity_id: string }>;
    for (const r of savedRows) savedSet.add(r.opportunity_id);

    const appRows = db
      .prepare("SELECT opportunity_id, status FROM application_tracking WHERE user_id = ?")
      .all(params.userId) as Array<{ opportunity_id: string; status: string }>;
    for (const r of appRows) appMap.set(r.opportunity_id, r.status);
  }

  const items = rows.map((r) => enrichOpportunity(r, prefs, savedSet, appMap));
  if (params.sort === "match") {
    items.sort((a, b) => b.personalMatch.matchPercentage - a.personalMatch.matchPercentage);
  }

  return {
    items,
    total: totalRow.total,
    limit,
    offset,
  };
}

export function getDashboardOverviewData(userId: string) {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const dayAgoIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const thirtyDaysIso = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  const totalRow = db
    .prepare("SELECT COUNT(*) as cnt FROM opportunities WHERE status = 'active' AND is_duplicate = 0")
    .get() as { cnt: number };

  const new24hRow = db
    .prepare(
      "SELECT COUNT(*) as cnt FROM opportunities WHERE status = 'active' AND is_duplicate = 0 AND collected_at >= ?"
    )
    .get(dayAgoIso) as { cnt: number };

  const savedRow = db
    .prepare("SELECT COUNT(*) as cnt FROM saved_opportunities WHERE user_id = ?")
    .get(userId) as { cnt: number };

  const upcomingRow = db
    .prepare(
      `SELECT COUNT(*) as cnt FROM opportunities
       WHERE status = 'active' AND is_duplicate = 0 AND deadline IS NOT NULL AND deadline >= ? AND deadline <= ?`
    )
    .get(nowIso, thirtyDaysIso) as { cnt: number };

  const categoryDistribution = db
    .prepare(
      `SELECT c.slug, c.name, c.color, COUNT(o.id) as count
       FROM opportunity_categories c
       LEFT JOIN opportunities o ON o.category_slug = c.slug AND o.status = 'active' AND o.is_duplicate = 0
       GROUP BY c.slug, c.name, c.color
       ORDER BY count DESC`
    )
    .all() as Array<{ slug: string; name: string; color: string; count: number }>;

  const prefs = getUserPreferences(userId);
  const { items: recentOpportunities } = queryOpportunities({ userId, limit: 6, sort: "newest" });
  const { items: poolForRecs } = queryOpportunities({ userId, limit: 40, sort: "newest" });
  const recommendedOpportunities = [...poolForRecs]
    .sort((a, b) => b.personalMatch.matchPercentage - a.personalMatch.matchPercentage)
    .slice(0, 6);

  const upcomingDeadlineRows = db
    .prepare(
      `SELECT o.*, s.name as source_name
       FROM opportunities o
       LEFT JOIN opportunity_sources s ON s.id = o.source_id
       WHERE o.status = 'active' AND o.is_duplicate = 0 AND o.deadline IS NOT NULL AND o.deadline >= ?
       ORDER BY o.deadline ASC
       LIMIT 6`
    )
    .all(nowIso) as unknown as OpportunityRow[];

  const savedSet = new Set<string>(
    (
      db
        .prepare("SELECT opportunity_id FROM saved_opportunities WHERE user_id = ?")
        .all(userId) as Array<{ opportunity_id: string }>
    ).map((r) => r.opportunity_id)
  );
  const appMap = new Map<string, string>(
    (
      db
        .prepare("SELECT opportunity_id, status FROM application_tracking WHERE user_id = ?")
        .all(userId) as Array<{ opportunity_id: string; status: string }>
    ).map((r) => [r.opportunity_id, r.status])
  );

  const upcomingDeadlines = upcomingDeadlineRows.map((r) =>
    enrichOpportunity(r, prefs, savedSet, appMap)
  );

  const recentNotifications = db
    .prepare(
      `SELECT id, type, title, message, action_url, is_read, created_at
       FROM notifications WHERE user_id = ?
       ORDER BY created_at DESC LIMIT 6`
    )
    .all(userId) as Array<{
    id: string;
    type: string;
    title: string;
    message: string;
    action_url: string | null;
    is_read: number;
    created_at: string;
  }>;

  const scheduleInfo = db
    .prepare(
      `SELECT MAX(last_collected_at) as lastCollectedAt, MIN(next_scheduled_at) as nextScheduledAt
       FROM opportunity_sources WHERE is_enabled = 1`
    )
    .get() as { lastCollectedAt: string | null; nextScheduledAt: string | null };

  const applicationSummary = db
    .prepare(
      `SELECT status, COUNT(*) as count FROM application_tracking WHERE user_id = ? GROUP BY status`
    )
    .all(userId) as Array<{ status: string; count: number }>;

  return {
    stats: {
      totalOpportunities: totalRow.cnt,
      newlyDiscovered24h: new24hRow.cnt,
      savedOpportunities: savedRow.cnt,
      upcomingDeadlines: upcomingRow.cnt,
    },
    categoryDistribution: categoryDistribution.map((c) => ({ ...c })),
    recentOpportunities,
    recommendedOpportunities,
    upcomingDeadlines,
    recentNotifications: recentNotifications.map((n) => ({ ...n })),
    applicationSummary: applicationSummary.map((a) => ({ ...a })),
    collectionSchedule: {
      lastCollectedAt: scheduleInfo?.lastCollectedAt ?? null,
      nextScheduledAt: scheduleInfo?.nextScheduledAt ?? null,
    },
    aiConfig: getAiConfigStatus(),
  };
}
