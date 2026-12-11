import { NextRequest, NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { adminOpportunityUpdateSchema } from "@/lib/validation/schemas";

export async function GET(request: NextRequest) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const onlyDuplicates = request.nextUrl.searchParams.get("duplicates") === "true";
  const db = getDb();
  const sql = onlyDuplicates
    ? `SELECT o.id, o.title, o.category_slug, o.organization, o.source_url, o.status, o.is_duplicate, o.duplicate_of_id, o.ai_status, o.collected_at
       FROM opportunities o WHERE o.is_duplicate = 1 ORDER BY o.collected_at DESC LIMIT 80`
    : `SELECT o.id, o.title, o.category_slug, o.organization, o.source_url, o.status, o.is_duplicate, o.duplicate_of_id, o.ai_status, o.collected_at
       FROM opportunities o ORDER BY o.collected_at DESC LIMIT 80`;

  const opportunities = db.prepare(sql).all();
  return NextResponse.json({ opportunities });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const opportunityId = typeof body?.opportunityId === "string" ? body.opportunityId : "";
    if (!opportunityId) {
      return NextResponse.json({ error: "opportunityId is required" }, { status: 400 });
    }

    const parsed = adminOpportunityUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }

    const db = getDb();
    const existing = db
      .prepare("SELECT status, is_duplicate, category_slug FROM opportunities WHERE id = ?")
      .get(opportunityId) as { status: string; is_duplicate: number; category_slug: string } | undefined;

    if (!existing) {
      return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
    }

    db.prepare(
      `UPDATE opportunities SET status = ?, is_duplicate = ?, category_slug = ?, updated_at = ? WHERE id = ?`
    ).run(
      parsed.data.status ?? existing.status,
      typeof parsed.data.isDuplicate === "boolean"
        ? parsed.data.isDuplicate
          ? 1
          : 0
        : existing.is_duplicate,
      parsed.data.categorySlug ?? existing.category_slug,
      new Date().toISOString(),
      opportunityId
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/admin/opportunities error:", err);
    return NextResponse.json({ error: "Failed to update opportunity" }, { status: 500 });
  }
}
