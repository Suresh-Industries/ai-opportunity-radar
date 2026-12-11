"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Bookmark,
  CalendarClock,
  Clock,
  Compass,
  Layers,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OpportunityCard } from "@/components/opportunities/opportunity-card";
import { formatDate, formatRelativeTime } from "@/lib/utils";
import type { EnrichedOpportunity } from "@/lib/db/queries";

export interface OverviewPayload {
  stats: {
    totalOpportunities: number;
    newlyDiscovered24h: number;
    savedOpportunities: number;
    upcomingDeadlines: number;
  };
  categoryDistribution: Array<{
    slug: string;
    name: string;
    color: string;
    count: number;
  }>;
  recentOpportunities: EnrichedOpportunity[];
  recommendedOpportunities: EnrichedOpportunity[];
  upcomingDeadlines: EnrichedOpportunity[];
  recentNotifications: Array<{
    id: string;
    type: string;
    title: string;
    message: string;
    action_url: string | null;
    is_read: number;
    created_at: string;
  }>;
  applicationSummary: Array<{ status: string; count: number }>;
  collectionSchedule: {
    lastCollectedAt: string | null;
    nextScheduledAt: string | null;
  };
  aiConfig: {
    configured: boolean;
    provider: string;
    model: string;
    message: string;
  };
}

export function OverviewClient({ data }: { data: OverviewPayload }) {
  const maxCatCount = Math.max(1, ...data.categoryDistribution.map((c) => c.count));

  const statCards = [
    {
      label: "Total Opportunities",
      value: data.stats.totalOpportunities,
      sub: "Deduplicated active records",
      icon: <Layers className="h-4 w-4 text-indigo-400" />,
      href: "/dashboard/discover",
    },
    {
      label: "New Last 24h",
      value: data.stats.newlyDiscovered24h,
      sub: "Collected in recent window",
      icon: <Sparkles className="h-4 w-4 text-cyan-400" />,
      href: "/dashboard/discover?sort=newest",
    },
    {
      label: "Saved Opportunities",
      value: data.stats.savedOpportunities,
      sub: "Bookmarked in workspace",
      icon: <Bookmark className="h-4 w-4 text-emerald-400" />,
      href: "/dashboard/saved",
    },
    {
      label: "Upcoming Deadlines",
      value: data.stats.upcomingDeadlines,
      sub: "Closing within 30 days",
      icon: <CalendarClock className="h-4 w-4 text-amber-400" />,
      href: "/dashboard/discover?sort=deadline",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header + Schedule Status */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Radar Overview
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Live database intelligence across scholarships, jobs, grants, startups, and market gaps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#111115] px-3 py-2 text-zinc-300">
            <Clock className="h-3.5 w-3.5 text-cyan-400" />
            <span>
              Last scan:{" "}
              <strong className="font-medium text-white" suppressHydrationWarning>
                {data.collectionSchedule.lastCollectedAt
                  ? formatRelativeTime(data.collectionSchedule.lastCollectedAt)
                  : "Not run yet"}
              </strong>
            </span>
          </div>
          {data.collectionSchedule.nextScheduledAt && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#111115] px-3 py-2 text-zinc-400">
              <span>Next scheduled: {formatDate(data.collectionSchedule.nextScheduledAt)}</span>
            </div>
          )}
          <Badge variant={data.aiConfig.configured ? "success" : "warning"}>
            AI: {data.aiConfig.configured ? `${data.aiConfig.provider} ready` : "Unconfigured"}
          </Badge>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <Link key={card.label} href={card.href} className="group">
            <Card className="p-5 hover:border-white/20 transition-colors bg-[#18181B]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-400">{card.label}</span>
                <div className="h-8 w-8 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-center">
                  {card.icon}
                </div>
              </div>
              <div className="mt-3 text-3xl font-semibold tracking-tight text-white font-mono">
                {card.value}
              </div>
              <div className="mt-1 text-xs text-zinc-500 group-hover:text-zinc-400 transition-colors">
                {card.sub}
              </div>
            </Card>
          </Link>
        ))}
      </div>

      {/* Category Distribution + Upcoming Deadlines + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 p-6 space-y-5 bg-[#18181B]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">Category Distribution</h2>
              <p className="text-xs text-zinc-400">Active deduplicated opportunities by track</p>
            </div>
            <Link href="/dashboard/discover" className="text-xs text-indigo-400 hover:underline">
              Explore →
            </Link>
          </div>
          <div className="space-y-3.5">
            {data.categoryDistribution.map((cat) => {
              const pct = Math.round((cat.count / maxCatCount) * 100);
              return (
                <Link
                  key={cat.slug}
                  href={`/dashboard/discover?category=${cat.slug}`}
                  className="block group"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-zinc-300 group-hover:text-white transition-colors">
                      {cat.name}
                    </span>
                    <span className="font-mono text-zinc-400">{cat.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#111115] overflow-hidden border border-white/[0.04]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(4, pct)}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-4 p-6 space-y-4 bg-[#18181B]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">Upcoming Deadlines</h2>
              <p className="text-xs text-zinc-400">Earliest closing opportunities</p>
            </div>
            <CalendarClock className="h-4 w-4 text-amber-400" />
          </div>
          {data.upcomingDeadlines.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6">
              No explicit closing deadlines indexed yet. Check grants or refresh discovery sources.
            </p>
          ) : (
            <div className="space-y-3">
              {data.upcomingDeadlines.slice(0, 4).map((opp) => (
                <Link
                  key={opp.id}
                  href={`/dashboard/opportunities/${opp.id}`}
                  className="block rounded-xl border border-white/[0.06] bg-[#111115] p-3 hover:border-white/15 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-amber-300 font-medium">{formatDate(opp.deadline)}</span>
                    <span className="text-zinc-500 truncate">{opp.organization}</span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-zinc-200 line-clamp-1">{opp.title}</p>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-3 p-6 space-y-4 bg-[#18181B]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">Recent Alerts</h2>
              <p className="text-xs text-zinc-400">In-app notification feed</p>
            </div>
            <Link
              href="/dashboard/notifications"
              className="text-xs text-indigo-400 hover:underline"
            >
              All
            </Link>
          </div>
          {data.recentNotifications.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6">No notifications yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentNotifications.slice(0, 4).map((n) => (
                <Link
                  key={n.id}
                  href={n.action_url || "/dashboard/notifications"}
                  className="block rounded-xl border border-white/[0.06] bg-[#111115] p-3 hover:border-white/15 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Bell className="h-3 w-3 text-indigo-400 shrink-0" />
                    <span className="text-xs font-medium text-zinc-200 line-clamp-1">
                      {n.title}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-500 line-clamp-2">{n.message}</p>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recommended For You */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Recommended For You</h2>
            <p className="text-xs text-zinc-400">
              Ranked dynamically using your skills, categories, and location preferences
            </p>
          </div>
          <Link href="/dashboard/settings">
            <Button variant="outline" size="sm">
              Tune Preferences
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.recommendedOpportunities.slice(0, 3).map((opp) => (
            <OpportunityCard key={opp.id} opportunity={opp} />
          ))}
        </div>
      </section>

      {/* Recent Discoveries */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Recent Discoveries</h2>
            <p className="text-xs text-zinc-400">Latest opportunities collected from verified sources</p>
          </div>
          <Link href="/dashboard/discover">
            <Button variant="ghost" size="sm">
              <Compass className="h-4 w-4" />
              View All
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.recentOpportunities.slice(0, 6).map((opp) => (
            <OpportunityCard key={opp.id} opportunity={opp} />
          ))}
        </div>
      </section>
    </div>
  );
}
