import { getDb, generateId } from "@/lib/db";
import { getAiConfigStatus } from "@/lib/ai/provider";
import { runSourceConnector } from "./connectors";
import { computeContentHash, slugify, titleTokenSimilarity } from "./normalizer";
import { CollectionRunResult, SourceRecord } from "./types";

const DEFAULT_INTERVAL_MINUTES = Number(process.env.COLLECTION_INTERVAL_MINUTES || "360") || 360;

declare global {
  var __collectionRunning: boolean | undefined;
}

export async function runCollection(options: {
  sourceId?: string;
  triggeredBy: "scheduler" | "admin" | "startup";
  userId?: string | null;
}): Promise<CollectionRunResult> {
  const db = getDb();
  const jobId = generateId();
  const startedAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO collection_jobs (id, source_id, triggered_by, triggered_by_user_id, status, started_at)
     VALUES (?, ?, ?, ?, 'running', ?)`
  ).run(jobId, options.sourceId ?? null, options.triggeredBy, options.userId ?? null, startedAt);

  const insertLog = db.prepare(
    `INSERT INTO collection_logs (id, job_id, source_id, level, message, details, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  const logEvent = (
    level: "info" | "warn" | "error",
    message: string,
    sourceId: string | null = null,
    details: Record<string, unknown> = {}
  ) => {
    insertLog.run(
      generateId(),
      jobId,
      sourceId,
      level,
      message,
      JSON.stringify(details),
      new Date().toISOString()
    );
  };

  if (globalThis.__collectionRunning) {
    const errMsg = "Another collection job is already running.";
    logEvent("warn", errMsg);
    db.prepare(
      `UPDATE collection_jobs SET status = 'failed', error_message = ?, finished_at = ? WHERE id = ?`
    ).run(errMsg, new Date().toISOString(), jobId);
    return {
      jobId,
      status: "failed",
      sourcesProcessed: 0,
      itemsFetched: 0,
      itemsCreated: 0,
      itemsDuplicates: 0,
      marketGapsCreated: 0,
      notificationsCreated: 0,
      errors: [{ sourceSlug: "orchestrator", error: errMsg }],
    };
  }

  globalThis.__collectionRunning = true;

  let itemsFetched = 0;
  let itemsCreated = 0;
  let itemsDuplicates = 0;
  let marketGapsCreated = 0;
  let notificationsCreated = 0;
  const errors: Array<{ sourceSlug: string; error: string }> = [];

  try {
    const sources = (
      options.sourceId
        ? db.prepare("SELECT * FROM opportunity_sources WHERE id = ?").all(options.sourceId)
        : db.prepare("SELECT * FROM opportunity_sources WHERE is_enabled = 1 ORDER BY name ASC").all()
    ) as unknown as SourceRecord[];

    logEvent("info", `Starting discovery run across ${sources.length} configured source(s).`);

    const aiStatus = getAiConfigStatus();
    const initialAiStatus = aiStatus.configured ? "pending" : "unconfigured";

    const existingRecent = db
      .prepare(
        `SELECT id, title, category_slug FROM opportunities
         WHERE is_duplicate = 0
         ORDER BY collected_at DESC LIMIT 300`
      )
      .all() as Array<{ id: string; title: string; category_slug: string }>;

    const findByHash = db.prepare("SELECT id FROM opportunities WHERE content_hash = ?");
    const insertOpp = db.prepare(`
      INSERT INTO opportunities (
        id, source_id, external_id, content_hash, title, slug, description, summary,
        category_slug, organization, location, is_remote, eligibility, skills_required,
        deadline, published_at, source_url, collected_at, ai_status, compensation_or_value,
        metadata, is_duplicate, duplicate_of_id, status, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
    `);

    const findGapByTitle = db.prepare("SELECT id FROM market_gap_reports WHERE title = ?");
    const insertGap = db.prepare(`
      INSERT INTO market_gap_reports (
        id, title, problem, target_audience, verified_evidence, source_urls,
        confidence_level, ai_generated, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, 'medium', 0, ?, ?)
    `);

    const newlyCreatedOpps: Array<{
      id: string;
      title: string;
      categorySlug: string;
      skillsRequired: string[];
    }> = [];

    for (const source of sources) {
      const nowIso = new Date().toISOString();
      const nextIso = new Date(Date.now() + DEFAULT_INTERVAL_MINUTES * 60_000).toISOString();
      try {
        logEvent("info", `Fetching ${source.name}`, source.id, { url: source.endpoint_url });
        const result = await runSourceConnector(source);
        itemsFetched += result.opportunities.length;

        let sourceCreated = 0;
        let sourceDupes = 0;

        for (const opp of result.opportunities) {
          const contentHash = computeContentHash(opp.sourceUrl, opp.title);
          const hashMatch = findByHash.get(contentHash) as { id: string } | undefined;
          if (hashMatch) {
            itemsDuplicates += 1;
            sourceDupes += 1;
            continue;
          }

          // Fuzzy near-duplicate detection within the same category
          let duplicateOfId: string | null = null;
          for (const candidate of existingRecent) {
            if (
              candidate.category_slug === opp.categorySlug &&
              titleTokenSimilarity(candidate.title, opp.title) >= 0.85
            ) {
              duplicateOfId = candidate.id;
              break;
            }
          }

          const oppId = generateId();
          const isDup = duplicateOfId ? 1 : 0;

          insertOpp.run(
            oppId,
            source.id,
            opp.externalId,
            contentHash,
            opp.title,
            slugify(opp.title),
            opp.description,
            opp.summary,
            opp.categorySlug,
            opp.organization,
            opp.location,
            opp.isRemote ? 1 : 0,
            JSON.stringify(opp.eligibility),
            JSON.stringify(opp.skillsRequired),
            opp.deadline,
            opp.publishedAt,
            opp.sourceUrl,
            nowIso,
            initialAiStatus,
            opp.compensationOrValue,
            JSON.stringify(opp.metadata),
            isDup,
            duplicateOfId,
            nowIso,
            nowIso
          );

          if (isDup) {
            itemsDuplicates += 1;
            sourceDupes += 1;
          } else {
            itemsCreated += 1;
            sourceCreated += 1;
            existingRecent.unshift({
              id: oppId,
              title: opp.title,
              category_slug: opp.categorySlug,
            });
            newlyCreatedOpps.push({
              id: oppId,
              title: opp.title,
              categorySlug: opp.categorySlug,
              skillsRequired: opp.skillsRequired,
            });
          }
        }

        for (const gap of result.marketGaps) {
          const existingGap = findGapByTitle.get(gap.title) as { id: string } | undefined;
          if (existingGap) continue;
          insertGap.run(
            generateId(),
            gap.title,
            gap.problem,
            gap.targetAudience,
            JSON.stringify(gap.verifiedEvidence),
            JSON.stringify(gap.sourceUrls),
            nowIso,
            nowIso
          );
          marketGapsCreated += 1;
        }

        db.prepare(
          `UPDATE opportunity_sources
           SET last_collected_at = ?, next_scheduled_at = ?, last_status = 'success', last_error = NULL, updated_at = ?
           WHERE id = ?`
        ).run(nowIso, nextIso, nowIso, source.id);

        logEvent(
          "info",
          `Completed ${source.name}: ${sourceCreated} new, ${sourceDupes} duplicates.`,
          source.id
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown source error";
        errors.push({ sourceSlug: source.slug, error: msg });
        db.prepare(
          `UPDATE opportunity_sources
           SET last_collected_at = ?, next_scheduled_at = ?, last_status = 'error', last_error = ?, updated_at = ?
           WHERE id = ?`
        ).run(nowIso, nextIso, msg, nowIso, source.id);
        logEvent("error", `Failed ${source.name}: ${msg}`, source.id);
      }
    }

    notificationsCreated = generateCollectionNotifications(newlyCreatedOpps);

    const status: CollectionRunResult["status"] =
      errors.length === 0
        ? "completed"
        : errors.length < sources.length
          ? "partial"
          : "failed";

    db.prepare(
      `UPDATE collection_jobs
       SET status = ?, items_fetched = ?, items_created = ?, items_duplicates = ?,
           error_message = ?, finished_at = ?
       WHERE id = ?`
    ).run(
      status,
      itemsFetched,
      itemsCreated,
      itemsDuplicates,
      errors.length > 0 ? errors.map((e) => `${e.sourceSlug}: ${e.error}`).join("; ") : null,
      new Date().toISOString(),
      jobId
    );

    return {
      jobId,
      status,
      sourcesProcessed: sources.length,
      itemsFetched,
      itemsCreated,
      itemsDuplicates,
      marketGapsCreated,
      notificationsCreated,
      errors,
    };
  } finally {
    globalThis.__collectionRunning = false;
  }
}

function mapCategoryToNotificationType(categorySlug: string): string {
  switch (categorySlug) {
    case "scholarships":
      return "new_scholarship";
    case "jobs-internships":
      return "relevant_job";
    case "business-opportunities":
      return "new_business_opportunity";
    case "market-gaps":
      return "market_gap_discovered";
    default:
      return "new_business_opportunity";
  }
}

function generateCollectionNotifications(
  newOpps: Array<{ id: string; title: string; categorySlug: string; skillsRequired: string[] }>
): number {
  if (newOpps.length === 0) return 0;
  const db = getDb();
  const users = db
    .prepare(
      `SELECT u.id, p.preferred_categories, p.skills, p.notification_settings
       FROM users u
       LEFT JOIN user_preferences p ON p.user_id = u.id
       WHERE u.is_active = 1`
    )
    .all() as Array<{
    id: string;
    preferred_categories: string | null;
    skills: string | null;
    notification_settings: string | null;
  }>;

  const insertNotif = db.prepare(`
    INSERT INTO notifications (id, user_id, opportunity_id, type, title, message, action_url, is_read, email_sent, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
  `);

  const nowIso = new Date().toISOString();
  let created = 0;

  for (const user of users) {
    let settings = { inApp: true, deadlineReminders: true };
    try {
      if (user.notification_settings) settings = JSON.parse(user.notification_settings);
    } catch {
      // default
    }
    if (!settings.inApp) continue;

    let prefCats: string[] = [];
    let userSkills: string[] = [];
    try {
      prefCats = JSON.parse(user.preferred_categories || "[]");
      userSkills = JSON.parse(user.skills || "[]").map((s: string) => s.toLowerCase());
    } catch {
      // ignore
    }

    // Pick top 2 matching new opportunities for this user
    const matched = newOpps
      .filter((opp) => {
        const catMatch = prefCats.length === 0 || prefCats.includes(opp.categorySlug);
        const skillMatch =
          userSkills.length === 0 ||
          opp.skillsRequired.some((s) => userSkills.includes(s.toLowerCase()));
        return catMatch || skillMatch;
      })
      .slice(0, 2);

    for (const opp of matched) {
      const notifType =
        opp.categorySlug === "jobs-internships" && /\bintern/i.test(opp.title)
          ? "new_internship"
          : mapCategoryToNotificationType(opp.categorySlug);
      insertNotif.run(
        generateId(),
        user.id,
        opp.id,
        notifType,
        `New Opportunity: ${opp.title.slice(0, 72)}`,
        `Discovered in ${opp.categorySlug.replace("-", " ")}. Review match details and deadlines.`,
        `/dashboard/opportunities/${opp.id}`,
        nowIso
      );
      created += 1;
    }

    // Also check approaching deadlines (next 7 days) for saved/tracked opportunities
    if (settings.deadlineReminders) {
      const upcoming = db
        .prepare(
          `SELECT o.id, o.title, o.deadline
           FROM opportunities o
           LEFT JOIN saved_opportunities s ON s.opportunity_id = o.id AND s.user_id = ?
           LEFT JOIN application_tracking a ON a.opportunity_id = o.id AND a.user_id = ?
           WHERE (s.user_id IS NOT NULL OR a.user_id IS NOT NULL)
             AND o.deadline IS NOT NULL
             AND o.deadline > ?
             AND o.deadline <= ?
             AND NOT EXISTS (
               SELECT 1 FROM notifications n
               WHERE n.user_id = ? AND n.opportunity_id = o.id AND n.type = 'deadline_approaching'
             )`
        )
        .all(
          user.id,
          user.id,
          nowIso,
          new Date(Date.now() + 7 * 86400_000).toISOString(),
          user.id
        ) as Array<{ id: string; title: string; deadline: string }>;

      for (const item of upcoming) {
        insertNotif.run(
          generateId(),
          user.id,
          item.id,
          "deadline_approaching",
          `Deadline Approaching: ${item.title.slice(0, 64)}`,
          `Closes on ${new Date(item.deadline).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}.`,
          `/dashboard/opportunities/${item.id}`,
          nowIso
        );
        created += 1;
      }
    }
  }

  return created;
}
