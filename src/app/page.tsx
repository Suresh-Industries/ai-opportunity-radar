import React, { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { ensureInitialOpportunitiesCollected } from "@/lib/discovery/scheduler";
import { LandingData, LandingPage } from "@/components/landing/landing-page";
import { CATEGORY_META } from "@/lib/utils";

async function LandingContent() {
  await ensureInitialOpportunitiesCollected();
  const user = await getCurrentUser();
  const db = getDb();

  const totalRow = db
    .prepare("SELECT COUNT(*) as cnt FROM opportunities WHERE status = 'active' AND is_duplicate = 0")
    .get() as { cnt: number };

  const sourcesRow = db
    .prepare("SELECT COUNT(*) as cnt FROM opportunity_sources WHERE is_enabled = 1")
    .get() as { cnt: number };

  const scheduleRow = db
    .prepare("SELECT MAX(last_collected_at) as lastCollectedAt FROM opportunity_sources")
    .get() as { lastCollectedAt: string | null };

  const categories = db
    .prepare(
      `SELECT c.slug, c.name, c.description, c.color, COUNT(o.id) as count
       FROM opportunity_categories c
       LEFT JOIN opportunities o ON o.category_slug = c.slug AND o.status = 'active' AND o.is_duplicate = 0
       GROUP BY c.slug, c.name, c.description, c.color
       ORDER BY count DESC`
    )
    .all() as Array<{
    slug: string;
    name: string;
    description: string;
    color: string;
    count: number;
  }>;

  const previewRows = db
    .prepare(
      `SELECT id, title, category_slug, organization, location, source_url, summary, description
       FROM opportunities
       WHERE status = 'active' AND is_duplicate = 0
       ORDER BY COALESCE(published_at, collected_at) DESC
       LIMIT 6`
    )
    .all() as Array<{
    id: string;
    title: string;
    category_slug: string;
    organization: string;
    location: string;
    source_url: string;
    summary: string | null;
    description: string;
  }>;

  const radarSignals = previewRows.slice(0, 5).map((r) => {
    const meta = CATEGORY_META[r.category_slug];
    return {
      id: r.id,
      title: r.title,
      category: meta?.label || r.category_slug,
      organization: r.organization,
      color: meta?.color || "#6366F1",
    };
  });

  const data: LandingData = {
    isAuthenticated: Boolean(user),
    userRole: user?.role,
    totalOpportunities: totalRow.cnt,
    sourcesCount: sourcesRow.cnt,
    lastCollectedAt: scheduleRow.lastCollectedAt,
    categories: categories.map((c) => ({
      slug: c.slug,
      name: c.name,
      description: c.description,
      color: c.color,
      count: c.count,
    })),
    previewOpportunities: previewRows.map((r) => ({
      id: r.id,
      title: r.title,
      categorySlug: r.category_slug,
      organization: r.organization,
      location: r.location,
      sourceUrl: r.source_url,
      summary: r.summary || r.description.slice(0, 180),
    })),
    radarSignals,
  };

  return <LandingPage data={data} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#09090B] flex items-center justify-center text-zinc-400 text-sm">
          Initializing AI Opportunity Radar...
        </div>
      }
    >
      <LandingContent />
    </Suspense>
  );
}
