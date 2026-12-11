import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { queryOpportunities } from "@/lib/db/queries";
import { ensureInitialOpportunitiesCollected } from "@/lib/discovery/scheduler";
import { DiscoverClient } from "@/components/dashboard/discover-client";

async function DiscoverContent({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; sort?: string; q?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/discover");

  await ensureInitialOpportunitiesCollected();
  const sp = await searchParams;
  const category = sp.category || "all";
  const sort = sp.sort || "newest";
  const q = sp.q || "";

  const result = queryOpportunities({
    userId: user.id,
    category,
    sort,
    q,
    limit: 36,
  });

  return (
    <DiscoverClient
      initialItems={result.items}
      initialTotal={result.total}
      initialCategory={category}
      initialSort={sort}
      initialQuery={q}
    />
  );
}

export default function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; sort?: string; q?: string }>;
}) {
  return (
    <Suspense fallback={<div className="text-sm text-zinc-400">Loading discovery feed...</div>}>
      <DiscoverContent searchParams={searchParams} />
    </Suspense>
  );
}
