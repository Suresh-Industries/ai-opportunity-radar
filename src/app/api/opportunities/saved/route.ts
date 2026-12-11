import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { getDb, generateId } from "@/lib/db";
import { enrichOpportunity, getUserPreferences, OpportunityRow } from "@/lib/db/queries";

const toggleSchema = z.object({
  opportunityId: z.string().trim().min(1),
});

export async function GET() {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT o.*, s.name as source_name
       FROM saved_opportunities sv
       JOIN opportunities o ON o.id = sv.opportunity_id
       LEFT JOIN opportunity_sources s ON s.id = o.source_id
       WHERE sv.user_id = ?
       ORDER BY sv.created_at DESC`
    )
    .all(auth.user.id) as unknown as OpportunityRow[];

  const prefs = getUserPreferences(auth.user.id);
  const savedSet = new Set(rows.map((r) => r.id));
  const appRows = db
    .prepare("SELECT opportunity_id, status FROM application_tracking WHERE user_id = ?")
    .all(auth.user.id) as Array<{ opportunity_id: string; status: string }>;
  const appMap = new Map(appRows.map((a) => [a.opportunity_id, a.status]));

  return NextResponse.json({
    items: rows.map((r) => enrichOpportunity(r, prefs, savedSet, appMap)),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid opportunityId" }, { status: 400 });
    }

    const db = getDb();
    const opp = db
      .prepare("SELECT id FROM opportunities WHERE id = ?")
      .get(parsed.data.opportunityId);
    if (!opp) {
      return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
    }

    db.prepare(
      `INSERT INTO saved_opportunities (id, user_id, opportunity_id, created_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, opportunity_id) DO NOTHING`
    ).run(generateId(), auth.user.id, parsed.data.opportunityId, new Date().toISOString());

    return NextResponse.json({ saved: true, opportunityId: parsed.data.opportunityId });
  } catch (err) {
    console.error("Save opportunity error:", err);
    return NextResponse.json({ error: "Unable to save opportunity" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  try {
    const opportunityId = request.nextUrl.searchParams.get("opportunityId");
    if (!opportunityId) {
      return NextResponse.json({ error: "opportunityId query parameter required" }, { status: 400 });
    }

    const db = getDb();
    db.prepare("DELETE FROM saved_opportunities WHERE user_id = ? AND opportunity_id = ?").run(
      auth.user.id,
      opportunityId
    );

    return NextResponse.json({ saved: false, opportunityId });
  } catch (err) {
    console.error("Remove saved opportunity error:", err);
    return NextResponse.json({ error: "Unable to remove saved opportunity" }, { status: 500 });
  }
}
