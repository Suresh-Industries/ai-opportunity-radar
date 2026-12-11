"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { OpportunityCard } from "@/components/opportunities/opportunity-card";
import type { EnrichedOpportunity } from "@/lib/db/queries";

const CATEGORIES = [
  { slug: "all", label: "All Categories" },
  { slug: "business-opportunities", label: "Business Opportunities" },
  { slug: "scholarships", label: "Scholarships" },
  { slug: "jobs-internships", label: "Jobs & Internships" },
  { slug: "startup-ideas", label: "Startup Ideas" },
  { slug: "grants-competitions", label: "Grants & Competitions" },
  { slug: "market-gaps", label: "Market Gaps" },
];

export function DiscoverClient({
  initialItems,
  initialTotal,
  initialCategory,
  initialSort,
  initialQuery,
}: {
  initialItems: EnrichedOpportunity[];
  initialTotal: number;
  initialCategory: string;
  initialSort: string;
  initialQuery: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlCat = searchParams.get("category") || initialCategory || "all";
  const urlSort = searchParams.get("sort") || initialSort || "newest";
  const urlQ = searchParams.get("q") || initialQuery || "";

  const [sort, setSort] = useState(urlSort);
  const [q, setQ] = useState(urlQ);
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [items, setItems] = useState<EnrichedOpportunity[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);

  const category = urlCat;

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const sp = new URLSearchParams();
        if (category && category !== "all") sp.set("category", category);
        if (q.trim()) sp.set("q", q.trim());
        if (remoteOnly) sp.set("remote", "true");
        if (sort) sp.set("sort", sort);
        sp.set("limit", "36");

        const res = await fetch(`/api/opportunities?${sp.toString()}`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          items: EnrichedOpportunity[];
          total: number;
        };
        if (!cancelled) {
          setItems(data.items);
          setTotal(data.total);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [category, q, remoteOnly, sort]);

  function selectCategory(nextCat: string) {
    setLoading(true);
    const sp = new URLSearchParams(searchParams.toString());
    if (nextCat === "all") sp.delete("category");
    else sp.set("category", nextCat);
    router.replace(`/dashboard/discover${sp.toString() ? `?${sp.toString()}` : ""}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Discover Opportunities
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Search, filter, and rank {total} active opportunities from verified public feeds.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search title, skills, organization..."
              className="pl-10"
              aria-label="Search opportunities"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort opportunities"
              className="h-10 w-full rounded-xl bg-[#18181B] border border-white/10 px-3 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="match">Sort: Highest Personal Match</option>
              <option value="deadline">Sort: Earliest Deadline</option>
              <option value="ai_score">Sort: Highest AI Score</option>
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <Button
              type="button"
              variant={remoteOnly ? "primary" : "outline"}
              onClick={() => setRemoteOnly((v) => !v)}
              className="w-full"
            >
              <SlidersHorizontal className="h-4 w-4" />
              {remoteOnly ? "Remote Only: ON" : "Remote Only"}
            </Button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => selectCategory(cat.slug)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                category === cat.slug
                  ? "bg-[#6366F1] text-white"
                  : "bg-[#18181B] text-zinc-400 hover:text-white border border-white/[0.07]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-zinc-400 gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
          Filtering opportunities...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-12 text-center space-y-3">
          <p className="text-base font-medium text-white">No matching opportunities found</p>
          <p className="text-xs text-zinc-400">
            Try clearing your search query, toggling off Remote Only, or switching categories.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setQ("");
              setRemoteOnly(false);
              selectCategory("all");
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((opp) => (
            <OpportunityCard key={opp.id} opportunity={opp} />
          ))}
        </div>
      )}
    </div>
  );
}
