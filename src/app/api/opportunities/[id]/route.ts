import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { enrichOpportunity, getUserPreferences, OpportunityRow } from "@/lib/db/queries";
import { getAiConfigStatus } from "@/lib/ai/provider";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    const db = getDb();

    const row = db
      .prepare(
        `SELECT o.*, s.name as source_name
         FROM opportunities o
         LEFT JOIN opportunity_sources s ON s.id = o.source_id
         WHERE o.id = ?`
      )
      .get(id) as OpportunityRow | undefined;

    if (!row) {
      return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
    }

    const prefs = user ? getUserPreferences(user.id) : null;
    const savedSet = new Set<string>();
    const appMap = new Map<string, string>();
    let notes: Array<{ id: string; content: string; created_at: string }> = [];
    let application: {
      status: string;
      reminder_at: string | null;
      notes: string | null;
      updated_at: string;
    } | null = null;

    if (user) {
      const saved = db
        .prepare("SELECT id FROM saved_opportunities WHERE user_id = ? AND opportunity_id = ?")
        .get(user.id, id);
      if (saved) savedSet.add(id);

      const appRow = db
        .prepare(
          "SELECT status, reminder_at, notes, updated_at FROM application_tracking WHERE user_id = ? AND opportunity_id = ?"
        )
        .get(user.id, id) as
        | {
            status: string;
            reminder_at: string | null;
            notes: string | null;
            updated_at: string;
          }
        | undefined;
      if (appRow) {
        application = appRow;
        appMap.set(id, appRow.status);
      }

      notes = db
        .prepare(
          "SELECT id, content, created_at FROM opportunity_notes WHERE user_id = ? AND opportunity_id = ? ORDER BY created_at DESC"
        )
        .all(user.id, id) as typeof notes;
    }

    return NextResponse.json({
      opportunity: enrichOpportunity(row, prefs, savedSet, appMap),
      notes,
      application,
      aiConfig: getAiConfigStatus(),
    });
  } catch (err) {
    console.error("GET /api/opportunities/[id] error:", err);
    return NextResponse.json({ error: "Failed to load opportunity details" }, { status: 500 });
  }
}
