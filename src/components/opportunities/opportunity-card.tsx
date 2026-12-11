"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  Building2,
  Calendar,
  ExternalLink,
  MapPin,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatDate, formatRelativeTime, getCategoryMeta } from "@/lib/utils";
import type { EnrichedOpportunity } from "@/lib/db/queries";

export function OpportunityCard({
  opportunity,
  onSavedChange,
}: {
  opportunity: EnrichedOpportunity;
  onSavedChange?: (opportunityId: string, saved: boolean) => void;
}) {
  const [saved, setSaved] = useState(opportunity.isSaved);
  const [saving, setSaving] = useState(false);
  const catMeta = getCategoryMeta(opportunity.categorySlug);

  async function toggleSave() {
    setSaving(true);
    try {
      const res = await fetch(
        saved
          ? `/api/opportunities/saved?opportunityId=${encodeURIComponent(opportunity.id)}`
          : "/api/opportunities/saved",
        {
          method: saved ? "DELETE" : "POST",
          headers: saved ? undefined : { "Content-Type": "application/json" },
          body: saved ? undefined : JSON.stringify({ opportunityId: opportunity.id }),
        }
      );
      if (res.ok) {
        const next = !saved;
        setSaved(next);
        onSavedChange?.(opportunity.id, next);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-5 flex flex-col justify-between gap-4 hover:border-white/20 transition-all duration-150 bg-[#18181B]/90">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${catMeta.badgeClass}`}
          >
            {catMeta.label}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className="rounded-full bg-[#6366F1]/15 border border-[#6366F1]/30 px-2 py-0.5 font-mono text-[11px] font-medium text-indigo-300"
              title="Personalized match based on your profile"
            >
              {opportunity.personalMatch.matchPercentage}% match
            </span>
            {opportunity.aiScore !== null && (
              <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
                <Sparkles className="h-3 w-3" />
                {opportunity.aiScore}
              </span>
            )}
            <button
              type="button"
              onClick={toggleSave}
              disabled={saving}
              aria-label={saved ? "Remove from saved" : "Save opportunity"}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#111115] text-zinc-300 hover:text-white hover:border-white/20 transition-colors cursor-pointer"
            >
              {saved ? (
                <BookmarkCheck className="h-4 w-4 text-indigo-400" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <div>
          <Link
            href={`/dashboard/opportunities/${opportunity.id}`}
            className="text-base font-semibold text-white hover:text-indigo-300 transition-colors line-clamp-2"
          >
            {opportunity.title}
          </Link>
          <p className="mt-1.5 text-xs text-zinc-400 line-clamp-3 leading-relaxed">
            {opportunity.aiSummary || opportunity.summary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-400">
          <span className="inline-flex items-center gap-1.5 truncate max-w-[200px]">
            <Building2 className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
            <span className="truncate">{opportunity.organization}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 truncate max-w-[180px]">
            <MapPin className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
            <span className="truncate">{opportunity.location}</span>
          </span>
          {opportunity.deadline && (
            <span className="inline-flex items-center gap-1.5 text-amber-300/90">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>Due {formatDate(opportunity.deadline)}</span>
            </span>
          )}
        </div>

        {opportunity.skillsRequired.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {opportunity.skillsRequired.slice(0, 4).map((skill) => (
              <span
                key={skill}
                className="rounded-md bg-white/[0.04] border border-white/[0.06] px-2 py-0.5 text-[11px] text-zinc-300"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-3 text-xs">
        <span className="text-zinc-500" suppressHydrationWarning>
          {opportunity.applicationStatus ? (
            <span className="text-emerald-400 font-medium">
              Status: {opportunity.applicationStatus}
            </span>
          ) : (
            `Collected ${formatRelativeTime(opportunity.collectedAt)}`
          )}
        </span>
        <div className="flex items-center gap-3">
          <a
            href={opportunity.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            Source
            <ExternalLink className="h-3 w-3" />
          </a>
          <Link
            href={`/dashboard/opportunities/${opportunity.id}`}
            className="font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            Details &amp; AI →
          </Link>
        </div>
      </div>
    </Card>
  );
}
