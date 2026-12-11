import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";

const patchSchema = z.object({
  id: z.string().optional(),
  markAllRead: z.boolean().optional(),
  isRead: z.boolean().optional(),
});

export async function GET() {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const db = getDb();
  const items = db
    .prepare(
      `SELECT id, opportunity_id, type, title, message, action_url, is_read, email_sent, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 60`
    )
    .all(auth.user.id) as Array<{
    id: string;
    opportunity_id: string | null;
    type: string;
    title: string;
    message: string;
    action_url: string | null;
    is_read: number;
    email_sent: number;
    created_at: string;
  }>;

  const unreadCount = items.filter((n) => n.is_read === 0).length;
  const emailConfigured = Boolean(process.env.RESEND_API_KEY?.trim());

  const scheduleInfo = db
    .prepare(
      `SELECT MAX(last_collected_at) as lastCollectedAt, MIN(next_scheduled_at) as nextScheduledAt
       FROM opportunity_sources WHERE is_enabled = 1`
    )
    .get() as { lastCollectedAt: string | null; nextScheduledAt: string | null };

  return NextResponse.json({
    items,
    unreadCount,
    emailConfigured,
    collectionSchedule: scheduleInfo,
  });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const db = getDb();
    if (parsed.data.markAllRead) {
      db.prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?").run(auth.user.id);
    } else if (parsed.data.id) {
      db.prepare("UPDATE notifications SET is_read = ? WHERE id = ? AND user_id = ?").run(
        parsed.data.isRead === false ? 0 : 1,
        parsed.data.id,
        auth.user.id
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Notification update error:", err);
    return NextResponse.json({ error: "Failed to update notifications" }, { status: 500 });
  }
}
