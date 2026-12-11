import { NextRequest, NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth/guards";
import { runCollection } from "@/lib/discovery/collector";

export async function POST(request: NextRequest) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  try {
    const body = (await request.json().catch(() => ({}))) as { sourceId?: string };
    const result = await runCollection({
      sourceId: typeof body.sourceId === "string" ? body.sourceId : undefined,
      triggeredBy: "admin",
      userId: auth.user.id,
    });
    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/admin/collect error:", err);
    return NextResponse.json({ error: "Collection job failed" }, { status: 500 });
  }
}
