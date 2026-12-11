import React, { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { enrichOpportunity, getUserPreferences, OpportunityRow } from "@/lib/db/queries";
import { getAiConfigStatus } from "@/lib/ai/provider";
import { OpportunityDetailClient } from "@/components/opportunities/opportunity-detail-client";

async function DetailContent({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const db = getDb();

  const row = db
    .prepare(
      `SELECT o.*, s.name as source_name
       FROM opportunities o
       LEFT JOIN opportunity_sources s ON s.id = o.source_id
       WHERE o.id = ?`
    )
    .get(id) as OpportunityRow | undefined;

  if (!row) notFound();

  const prefs = getUserPreferences(user.id);
  const saved = db
    .prepare("SELECT id FROM saved_opportunities WHERE user_id = ? AND opportunity_id = ?")
    .get(user.id, id);
  const savedSet = new Set<string>(saved ? [id] : []);

  const appRow = db
    .prepare(
      "SELECT status, reminder_at, notes, updated_at FROM application_tracking WHERE user_id = ? AND opportunity_id = ?"
    )
    .get(user.id, id) as
    | { status: string; reminder_at: string | null; notes: string | null; updated_at: string }
    | undefined;

  const appMap = new Map<string, string>(appRow ? [[id, appRow.status]] : []);
  const notes = db
    .prepare(
      "SELECT id, content, created_at FROM opportunity_notes WHERE user_id = ? AND opportunity_id = ? ORDER BY created_at DESC"
    )
    .all(user.id, id) as Array<{ id: string; content: string; created_at: string }>;

  const enriched = enrichOpportunity(row, prefs, savedSet, appMap);

  return (
    <OpportunityDetailClient
      initialOpportunity={enriched}
      initialNotes={notes.map((n) => ({ ...n }))}
      initialApplication={appRow ? { ...appRow } : null}
      aiConfig={getAiConfigStatus()}
    />
  );
}

export default function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="text-sm text-zinc-400">Loading opportunity details...</div>}>
      <DetailContent params={params} />
    </Suspense>
  );
}
