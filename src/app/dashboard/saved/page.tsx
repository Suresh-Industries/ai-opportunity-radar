"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OpportunityCard } from "@/components/opportunities/opportunity-card";
import type { EnrichedOpportunity } from "@/lib/db/queries";

export default function SavedOpportunitiesPage() {
  const [items, setItems] = useState<EnrichedOpportunity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/opportunities/saved");
        if (!res.ok) return;
        const data = (await res.json()) as { items: EnrichedOpportunity[] };
        setItems(data.items || []);
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  function handleSavedChange(oppId: string, saved: boolean) {
    if (!saved) {
      setItems((prev) => prev.filter((item) => item.id !== oppId));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
          Saved Opportunities
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Bookmarked opportunities stored in your workspace for quick review and application tracking.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-zinc-400 gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
          Loading saved opportunities...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-12 text-center space-y-3">
          <Bookmark className="h-8 w-8 text-indigo-400 mx-auto" />
          <p className="text-base font-medium text-white">No saved opportunities yet</p>
          <p className="text-xs text-zinc-400">
            Bookmark any opportunity from the Discover feed to keep track of it here.
          </p>
          <Link href="/dashboard/discover" className="inline-block pt-2">
            <Button size="sm">Explore Opportunities</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((opp) => (
            <OpportunityCard
              key={opp.id}
              opportunity={opp}
              onSavedChange={handleSavedChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}
