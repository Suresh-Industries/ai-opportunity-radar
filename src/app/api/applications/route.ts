import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { getDb, generateId } from "@/lib/db";
import { applicationUpdateSchema } from "@/lib/validation/schemas";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT a.id, a.opportunity_id, a.status, a.reminder_at, a.notes, a.applied_at, a.completed_at, a.updated_at,
              o.title, o.organization, o.category_slug, o.location, o.deadline, o.source_url
       FROM application_tracking a
       JOIN opportunities o ON o.id = a.opportunity_id
       WHERE a.user_id = ?
       ORDER BY a.updated_at DESC`
    )
    .all(auth.user.id);

  return NextResponse.json({ items: rows });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = applicationUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid application payload" },
        { status: 400 }
      );
    }

    const db = getDb();
    const opp = db
      .prepare("SELECT id FROM opportunities WHERE id = ?")
      .get(parsed.data.opportunityId);
    if (!opp) {
      return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
    }

    const now = new Date().toISOString();
    const appliedAt = parsed.data.status === "Applied" ? now : null;
    const completedAt = parsed.data.status === "Completed" ? now : null;
    const reminderAt = parsed.data.reminderAt ? parsed.data.reminderAt : null;
    const notes = parsed.data.notes ?? null;

    db.prepare(
      `INSERT INTO application_tracking (
        id, user_id, opportunity_id, status, reminder_at, notes, applied_at, completed_at, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, opportunity_id) DO UPDATE SET
        status = excluded.status,
        reminder_at = COALESCE(excluded.reminder_at, application_tracking.reminder_at),
        notes = COALESCE(excluded.notes, application_tracking.notes),
        applied_at = COALESCE(application_tracking.applied_at, excluded.applied_at),
        completed_at = CASE WHEN excluded.status = 'Completed' THEN excluded.completed_at ELSE application_tracking.completed_at END,
        updated_at = excluded.updated_at`
    ).run(
      generateId(),
      auth.user.id,
      parsed.data.opportunityId,
      parsed.data.status,
      reminderAt,
      notes,
      appliedAt,
      completedAt,
      now,
      now
    );

    const updated = db
      .prepare(
        "SELECT * FROM application_tracking WHERE user_id = ? AND opportunity_id = ?"
      )
      .get(auth.user.id, parsed.data.opportunityId);

    return NextResponse.json({ application: updated });
  } catch (err) {
    console.error("Update application tracking error:", err);
    return NextResponse.json({ error: "Unable to update application status" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const opportunityId = request.nextUrl.searchParams.get("opportunityId");
  if (!opportunityId) {
    return NextResponse.json({ error: "opportunityId required" }, { status: 400 });
  }

  const db = getDb();
  db.prepare("DELETE FROM application_tracking WHERE user_id = ? AND opportunity_id = ?").run(
    auth.user.id,
    opportunityId
  );

  return NextResponse.json({ ok: true });
}
