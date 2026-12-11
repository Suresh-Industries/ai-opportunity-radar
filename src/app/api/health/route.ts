import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getAiConfigStatus } from "@/lib/ai/provider";

export async function GET() {
  try {
    const db = getDb();
    const row = db
      .prepare("SELECT COUNT(*) as opportunities FROM opportunities WHERE is_duplicate = 0")
      .get() as { opportunities: number };

    return NextResponse.json({
      status: "ok",
      database: "connected",
      opportunitiesCount: row.opportunities,
      ai: getAiConfigStatus(),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        error: err instanceof Error ? err.message : "Database unavailable",
      },
      { status: 500 }
    );
  }
}
