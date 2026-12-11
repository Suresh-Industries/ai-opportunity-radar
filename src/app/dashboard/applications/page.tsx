"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardCheck, ExternalLink, Loader2, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { APPLICATION_STATUSES } from "@/lib/validation/schemas";
import { formatDate, formatRelativeTime, getCategoryMeta } from "@/lib/utils";

interface TrackedApplication {
  id: string;
  opportunity_id: string;
  status: string;
  reminder_at: string | null;
  notes: string | null;
  applied_at: string | null;
  completed_at: string | null;
  updated_at: string;
  title: string;
  organization: string;
  category_slug: string;
  location: string;
  deadline: string | null;
  source_url: string;
}

export default function ApplicationsPage() {
  const [items, setItems] = useState<TrackedApplication[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/applications");
        if (!res.ok) return;
        const data = (await res.json()) as { items: TrackedApplication[] };
        if (active) setItems(data.items || []);
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  async function updateStatus(opportunityId: string, status: string) {
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opportunityId, status }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((item) =>
          item.opportunity_id === opportunityId
            ? { ...item, status, updated_at: new Date().toISOString() }
            : item
        )
      );
    }
  }

  async function removeTracking(opportunityId: string) {
    const res = await fetch(
      `/api/applications?opportunityId=${encodeURIComponent(opportunityId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.opportunity_id !== opportunityId));
    }
  }

  const visible =
    filterStatus === "all" ? items : items.filter((item) => item.status === filterStatus);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
          My Applications
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Manage your pipeline from initial interest through submission and completion.
        </p>
      </div>

      {/* Stage Summary Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterStatus("all")}
          className={`rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer ${
            filterStatus === "all"
              ? "bg-[#6366F1] text-white"
              : "bg-[#18181B] text-zinc-400 border border-white/[0.07]"
          }`}
        >
          All ({items.length})
        </button>
        {APPLICATION_STATUSES.map((st) => {
          const cnt = items.filter((i) => i.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer ${
                filterStatus === st
                  ? "bg-[#6366F1] text-white"
                  : "bg-[#18181B] text-zinc-400 border border-white/[0.07]"
              }`}
            >
              {st} ({cnt})
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-zinc-400 gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
          Loading application pipeline...
        </div>
      ) : visible.length === 0 ? (
        <Card className="p-12 text-center space-y-3 bg-[#111115]">
          <ClipboardCheck className="h-8 w-8 text-emerald-400 mx-auto" />
          <p className="text-base font-medium text-white">No tracked applications in this stage</p>
          <p className="text-xs text-zinc-400">
            Open any opportunity details page to start tracking your application status.
          </p>
          <Link href="/dashboard/discover" className="inline-block pt-2">
            <Button size="sm">Browse Opportunities</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {visible.map((app) => {
            const cat = getCategoryMeta(app.category_slug);
            return (
              <Card
                key={app.id}
                className="p-5 bg-[#18181B] flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] ${cat.badgeClass}`}
                    >
                      {cat.label}
                    </span>
                    <span className="text-zinc-400">{app.organization}</span>
                    {app.deadline && (
                      <span className="text-amber-300">Due {formatDate(app.deadline)}</span>
                    )}
                  </div>
                  <Link
                    href={`/dashboard/opportunities/${app.opportunity_id}`}
                    className="block text-base font-semibold text-white hover:text-indigo-300 truncate"
                  >
                    {app.title}
                  </Link>
                  <div className="text-[11px] text-zinc-500 flex flex-wrap gap-3">
                    <span>Updated {formatRelativeTime(app.updated_at)}</span>
                    {app.reminder_at && (
                      <span className="text-cyan-400">
                        Reminder: {formatDate(app.reminder_at)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <select
                    value={app.status}
                    onChange={(e) => updateStatus(app.opportunity_id, e.target.value)}
                    aria-label={`Application status for ${app.title}`}
                    className="h-9 rounded-xl bg-[#111115] border border-white/10 px-3 text-xs text-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
                  >
                    {APPLICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <a
                    href={app.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/10 bg-[#111115] px-3 text-xs text-zinc-300 hover:text-white"
                  >
                    Source
                    <ExternalLink className="h-3 w-3" />
                  </a>

                  <button
                    type="button"
                    onClick={() => removeTracking(app.opportunity_id)}
                    aria-label="Remove from tracker"
                    className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-white/10 bg-[#111115] text-zinc-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
