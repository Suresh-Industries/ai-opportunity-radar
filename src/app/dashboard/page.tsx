import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getDashboardOverviewData } from "@/lib/db/queries";
import { ensureInitialOpportunitiesCollected } from "@/lib/discovery/scheduler";
import { OverviewClient } from "@/components/dashboard/overview-client";

async function OverviewContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");

  await ensureInitialOpportunitiesCollected();
  const data = getDashboardOverviewData(user.id);
  return <OverviewClient data={data} />;
}

export default function DashboardOverviewPage() {
  return (
    <Suspense fallback={<div className="text-sm text-zinc-400">Loading dashboard metrics...</div>}>
      <OverviewContent />
    </Suspense>
  );
}
