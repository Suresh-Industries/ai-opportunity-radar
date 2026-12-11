import { NextRequest, NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth/guards";
import { getDb, generateId } from "@/lib/db";
import { createSourceSchema, sourceUpdateSchema } from "@/lib/validation/schemas";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const db = getDb();
  const sources = db
    .prepare("SELECT * FROM opportunity_sources ORDER BY name ASC")
    .all();

  return NextResponse.json({ sources });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = createSourceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid source details" },
        { status: 400 }
      );
    }

    const db = getDb();
    const now = new Date().toISOString();
    const id = generateId();
    const s = parsed.data;

    db.prepare(
      `INSERT INTO opportunity_sources (
        id, name, slug, source_type, category_slug, endpoint_url,
        rate_limit_rpm, respects_robots, is_enabled, config, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      s.name,
      s.slug,
      s.sourceType,
      s.categorySlug,
      s.endpointUrl,
      s.rateLimitRpm,
      s.respectsRobots ? 1 : 0,
      s.isEnabled ? 1 : 0,
      JSON.stringify({ kind: s.sourceType, limit: 15 }),
      now,
      now
    );

    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/sources error:", err);
    return NextResponse.json({ error: "Failed to create source" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const sourceId = typeof body?.sourceId === "string" ? body.sourceId : "";
    if (!sourceId) {
      return NextResponse.json({ error: "sourceId is required" }, { status: 400 });
    }

    const parsed = sourceUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid source update" }, { status: 400 });
    }

    const db = getDb();
    const existing = db
      .prepare("SELECT name, endpoint_url, rate_limit_rpm, is_enabled, respects_robots FROM opportunity_sources WHERE id = ?")
      .get(sourceId) as
      | {
          name: string;
          endpoint_url: string;
          rate_limit_rpm: number;
          is_enabled: number;
          respects_robots: number;
        }
      | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Source not found" }, { status: 404 });
    }

    const d = parsed.data;
    db.prepare(
      `UPDATE opportunity_sources
       SET name = ?, endpoint_url = ?, rate_limit_rpm = ?, is_enabled = ?, respects_robots = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      d.name ?? existing.name,
      d.endpointUrl ?? existing.endpoint_url,
      d.rateLimitRpm ?? existing.rate_limit_rpm,
      typeof d.isEnabled === "boolean" ? (d.isEnabled ? 1 : 0) : existing.is_enabled,
      typeof d.respectsRobots === "boolean" ? (d.respectsRobots ? 1 : 0) : existing.respects_robots,
      new Date().toISOString(),
      sourceId
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/admin/sources error:", err);
    return NextResponse.json({ error: "Failed to update source" }, { status: 500 });
  }
}
