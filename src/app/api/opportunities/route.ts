import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { queryOpportunities } from "@/lib/db/queries";
import { ensureInitialOpportunitiesCollected } from "@/lib/discovery/scheduler";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    await ensureInitialOpportunitiesCollected();
    const sp = request.nextUrl.searchParams;

    const category = sp.get("category");
    const q = sp.get("q");
    const remoteOnly = sp.get("remote") === "true";
    const sort = sp.get("sort");
    const limit = Number(sp.get("limit") || "30");
    const offset = Number(sp.get("offset") || "0");

    const result = queryOpportunities({
      userId: user?.id ?? null,
      category,
      q,
      remoteOnly,
      sort,
      limit: Number.isFinite(limit) ? limit : 30,
      offset: Number.isFinite(offset) ? offset : 0,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("GET /api/opportunities error:", err);
    return NextResponse.json({ error: "Failed to load opportunities" }, { status: 500 });
  }
}
