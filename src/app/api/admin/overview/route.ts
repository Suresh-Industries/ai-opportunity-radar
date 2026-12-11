import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { getAiConfigStatus } from "@/lib/ai/provider";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const db = getDb();
  const userCount = (db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number }).cnt;
  const activeOpps = (
    db
      .prepare("SELECT COUNT(*) as cnt FROM opportunities WHERE status = 'active' AND is_duplicate = 0")
      .get() as { cnt: number }
  ).cnt;
  const duplicateOpps = (
    db.prepare("SELECT COUNT(*) as cnt FROM opportunities WHERE is_duplicate = 1").get() as {
      cnt: number;
    }
  ).cnt;
  const failedJobs = (
    db.prepare("SELECT COUNT(*) as cnt FROM collection_jobs WHERE status = 'failed'").get() as {
      cnt: number;
    }
  ).cnt;
  const notificationsTotal = (
    db.prepare("SELECT COUNT(*) as cnt FROM notifications").get() as { cnt: number }
  ).cnt;

  const aiCounts = db
    .prepare("SELECT ai_status, COUNT(*) as count FROM opportunities GROUP BY ai_status")
    .all() as Array<{ ai_status: string; count: number }>;

  const jobs = db
    .prepare(
      `SELECT j.*, s.name as source_name
       FROM collection_jobs j
       LEFT JOIN opportunity_sources s ON s.id = j.source_id
       ORDER BY j.started_at DESC
       LIMIT 20`
    )
    .all();

  const logs = db
    .prepare(
      `SELECT l.*, s.name as source_name
       FROM collection_logs l
       LEFT JOIN opportunity_sources s ON s.id = l.source_id
       ORDER BY l.created_at DESC
       LIMIT 50`
    )
    .all();

  const recentNotifications = db
    .prepare(
      `SELECT n.id, n.type, n.title, n.is_read, n.email_sent, n.created_at, u.email as user_email
       FROM notifications n
       JOIN users u ON u.id = n.user_id
       ORDER BY n.created_at DESC
       LIMIT 20`
    )
    .all();

  return NextResponse.json({
    metrics: {
      userCount,
      activeOpps,
      duplicateOpps,
      failedJobs,
      notificationsTotal,
    },
    aiConfig: getAiConfigStatus(),
    aiCounts,
    jobs,
    logs,
    recentNotifications,
    systemHealth: {
      database: "healthy",
      emailConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
      cronConfigured: Boolean(process.env.CRON_SECRET?.trim()),
    },
  });
}
