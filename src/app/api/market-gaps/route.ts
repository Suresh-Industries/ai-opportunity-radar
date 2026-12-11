import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { getDb, generateId } from "@/lib/db";
import { getAiConfigStatus } from "@/lib/ai/provider";
import { ensureInitialOpportunitiesCollected } from "@/lib/discovery/scheduler";

const createGapSchema = z.object({
  title: z.string().trim().min(4).max(160),
  problem: z.string().trim().min(10).max(2000),
  targetAudience: z.string().trim().min(3).max(200),
  evidenceQuote: z.string().trim().min(5).max(600),
  sourceUrl: z.string().trim().url(),
});

export async function GET() {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  await ensureInitialOpportunitiesCollected();
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM market_gap_reports ORDER BY created_at DESC LIMIT 40")
    .all() as Array<Record<string, unknown>>;

  const parseArr = (v: unknown) => {
    try {
      const p = JSON.parse(String(v || "[]"));
      return Array.isArray(p) ? p : [];
    } catch {
      return [];
    }
  };

  const reports = rows.map((r) => ({
    id: r.id,
    title: r.title,
    problem: r.problem,
    targetAudience: r.target_audience,
    verifiedEvidence: parseArr(r.verified_evidence),
    existingSolutions: parseArr(r.existing_solutions),
    identifiedLimitations: parseArr(r.identified_limitations),
    potentialSolution: r.potential_solution,
    businessOpportunity: r.business_opportunity,
    aiHypothesis: r.ai_hypothesis,
    sourceUrls: parseArr(r.source_urls),
    confidenceLevel: r.confidence_level,
    aiGenerated: r.ai_generated === 1,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));

  return NextResponse.json({
    reports,
    aiConfig: getAiConfigStatus(),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = createGapSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid market gap submission" },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = generateId();
    const now = new Date().toISOString();
    const evidence = [
      {
        quote: parsed.data.evidenceQuote,
        sourceUrl: parsed.data.sourceUrl,
        publishedAt: now,
      },
    ];

    db.prepare(
      `INSERT INTO market_gap_reports (
        id, title, problem, target_audience, verified_evidence, source_urls,
        confidence_level, ai_generated, created_by_user_id, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, 'medium', 0, ?, ?, ?)`
    ).run(
      id,
      parsed.data.title,
      parsed.data.problem,
      parsed.data.targetAudience,
      JSON.stringify(evidence),
      JSON.stringify([parsed.data.sourceUrl]),
      auth.user.id,
      now,
      now
    );

    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    console.error("POST /api/market-gaps error:", err);
    return NextResponse.json({ error: "Failed to save market gap observation" }, { status: 500 });
  }
}
