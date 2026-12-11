import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { getDashboardOverviewData } from "@/lib/db/queries";
import { ensureInitialOpportunitiesCollected } from "@/lib/discovery/scheduler";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  await ensureInitialOpportunitiesCollected();
  const data = getDashboardOverviewData(auth.user.id);
  return NextResponse.json(data);
}
