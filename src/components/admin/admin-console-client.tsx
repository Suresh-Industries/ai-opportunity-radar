"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Database,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Shield,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatRelativeTime } from "@/lib/utils";

type TabId = "overview" | "sources" | "jobs" | "users" | "opportunities" | "notifications";

interface AdminOverviewData {
  metrics: {
    userCount: number;
    activeOpps: number;
    duplicateOpps: number;
    failedJobs: number;
    notificationsTotal: number;
  };
  aiConfig: { configured: boolean; provider: string; model: string; message: string };
  aiCounts: Array<{ ai_status: string; count: number }>;
  jobs: Array<{
    id: string;
    source_name: string | null;
    triggered_by: string;
    status: string;
    items_fetched: number;
    items_created: number;
    items_duplicates: number;
    error_message: string | null;
    started_at: string;
    finished_at: string | null;
  }>;
  logs: Array<{
    id: string;
    level: string;
    message: string;
    source_name: string | null;
    created_at: string;
  }>;
  recentNotifications: Array<{
    id: string;
    type: string;
    title: string;
    is_read: number;
    email_sent: number;
    user_email: string;
    created_at: string;
  }>;
  systemHealth: {
    database: string;
    emailConfigured: boolean;
    cronConfigured: boolean;
  };
}

interface SourceRow {
  id: string;
  name: string;
  slug: string;
  source_type: string;
  category_slug: string;
  endpoint_url: string;
  rate_limit_rpm: number;
  is_enabled: number;
  last_collected_at: string | null;
  last_status: string | null;
  last_error: string | null;
}

interface UserRow {
  id: string;
  email: string;
  full_name: string;
  role: "user" | "admin";
  is_active: number;
  created_at: string;
}

interface OppRow {
  id: string;
  title: string;
  category_slug: string;
  organization: string;
  status: string;
  is_duplicate: number;
  ai_status: string;
  collected_at: string;
}

export function AdminConsoleClient() {
  const [tab, setTab] = useState<TabId>("overview");
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [sources, setSources] = useState<SourceRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [opportunities, setOpportunities] = useState<OppRow[]>([]);
  const [onlyDupes, setOnlyDupes] = useState(false);

  const [loading, setLoading] = useState(true);
  const [collecting, setCollecting] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  // Add source form
  const [showAddSource, setShowAddSource] = useState(false);
  const [srcName, setSrcName] = useState("");
  const [srcSlug, setSrcSlug] = useState("");
  const [srcType, setSrcType] = useState<"rss" | "atom" | "api">("rss");
  const [srcCat, setSrcCat] = useState("scholarships");
  const [srcUrl, setSrcUrl] = useState("");

  async function loadAll() {
    setLoading(true);
    try {
      const [ovRes, srcRes, usrRes, oppRes] = await Promise.all([
        fetch("/api/admin/overview"),
        fetch("/api/admin/sources"),
        fetch("/api/admin/users"),
        fetch(`/api/admin/opportunities?duplicates=${onlyDupes ? "true" : "false"}`),
      ]);
      if (ovRes.ok) setOverview(await ovRes.json());
      if (srcRes.ok) setSources(((await srcRes.json()) as { sources: SourceRow[] }).sources || []);
      if (usrRes.ok) setUsers(((await usrRes.json()) as { users: UserRow[] }).users || []);
      if (oppRes.ok) {
        setOpportunities(((await oppRes.json()) as { opportunities: OppRow[] }).opportunities || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [ovRes, srcRes, usrRes, oppRes] = await Promise.all([
          fetch("/api/admin/overview"),
          fetch("/api/admin/sources"),
          fetch("/api/admin/users"),
          fetch(`/api/admin/opportunities?duplicates=${onlyDupes ? "true" : "false"}`),
        ]);
        if (!active) return;
        if (ovRes.ok) setOverview(await ovRes.json());
        if (srcRes.ok) setSources(((await srcRes.json()) as { sources: SourceRow[] }).sources || []);
        if (usrRes.ok) setUsers(((await usrRes.json()) as { users: UserRow[] }).users || []);
        if (oppRes.ok) {
          setOpportunities(
            ((await oppRes.json()) as { opportunities: OppRow[] }).opportunities || []
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [onlyDupes]);

  async function triggerCollection(sourceId?: string) {
    setCollecting(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/collect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sourceId ? { sourceId } : {}),
      });
      const data = await res.json();
      setBanner(
        `Collection ${data.status}: ${data.itemsFetched} fetched, ${data.itemsCreated} created, ${data.itemsDuplicates} duplicates.`
      );
      await loadAll();
    } finally {
      setCollecting(false);
    }
  }

  async function toggleSource(sourceId: string, currentEnabled: number) {
    await fetch("/api/admin/sources", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceId, isEnabled: currentEnabled !== 1 }),
    });
    await loadAll();
  }

  async function createSource(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/sources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: srcName,
        slug: srcSlug,
        sourceType: srcType,
        categorySlug: srcCat,
        endpointUrl: srcUrl,
      }),
    });
    if (res.ok) {
      setShowAddSource(false);
      setSrcName("");
      setSrcSlug("");
      setSrcUrl("");
      await loadAll();
    }
  }

  async function updateUser(userId: string, patch: { role?: "user" | "admin"; isActive?: boolean }) {
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    await loadAll();
  }

  async function updateOpportunity(
    opportunityId: string,
    patch: { status?: "active" | "archived"; isDuplicate?: boolean }
  ) {
    await fetch("/api/admin/opportunities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opportunityId, ...patch }),
    });
    await loadAll();
  }

  if (loading && !overview) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-zinc-400 gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
        Loading admin telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Platform Administration
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Manage data sources, trigger discovery jobs, inspect logs, and govern users &amp;
            duplicates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => loadAll()} disabled={loading}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button size="sm" onClick={() => triggerCollection()} disabled={collecting}>
            {collecting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Scanning Sources...
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Run Full Discovery Scan
              </>
            )}
          </Button>
        </div>
      </div>

      {banner && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          {banner}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {(
          [
            { id: "overview", label: "System Health & AI" },
            { id: "sources", label: `Data Sources (${sources.length})` },
            { id: "jobs", label: "Jobs & Logs" },
            { id: "users", label: `Users (${users.length})` },
            { id: "opportunities", label: "Opportunities & Duplicates" },
            { id: "notifications", label: "Notification Monitor" },
          ] as Array<{ id: TabId; label: string }>
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors ${
              tab === t.id
                ? "bg-[#6366F1] text-white"
                : "bg-[#111115] text-zinc-400 hover:text-white border border-white/[0.07]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: OVERVIEW */}
      {tab === "overview" && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <Card className="p-4 bg-[#18181B]">
              <div className="text-xs text-zinc-400 flex items-center justify-between">
                Users <Users className="h-4 w-4 text-indigo-400" />
              </div>
              <div className="mt-2 text-2xl font-mono font-semibold text-white">
                {overview.metrics.userCount}
              </div>
            </Card>
            <Card className="p-4 bg-[#18181B]">
              <div className="text-xs text-zinc-400 flex items-center justify-between">
                Active Opps <Database className="h-4 w-4 text-cyan-400" />
              </div>
              <div className="mt-2 text-2xl font-mono font-semibold text-white">
                {overview.metrics.activeOpps}
              </div>
            </Card>
            <Card className="p-4 bg-[#18181B]">
              <div className="text-xs text-zinc-400 flex items-center justify-between">
                Duplicates Caught <Shield className="h-4 w-4 text-amber-400" />
              </div>
              <div className="mt-2 text-2xl font-mono font-semibold text-white">
                {overview.metrics.duplicateOpps}
              </div>
            </Card>
            <Card className="p-4 bg-[#18181B]">
              <div className="text-xs text-zinc-400 flex items-center justify-between">
                Failed Jobs <AlertTriangle className="h-4 w-4 text-rose-400" />
              </div>
              <div className="mt-2 text-2xl font-mono font-semibold text-white">
                {overview.metrics.failedJobs}
              </div>
            </Card>
            <Card className="p-4 bg-[#18181B]">
              <div className="text-xs text-zinc-400 flex items-center justify-between">
                Alerts Sent <Activity className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="mt-2 text-2xl font-mono font-semibold text-white">
                {overview.metrics.notificationsTotal}
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-5 space-y-3 bg-[#18181B]">
              <h2 className="text-sm font-semibold text-white">System Health &amp; Integrations</h2>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                  <span className="text-zinc-400">Database Engine</span>
                  <Badge variant="success">{overview.systemHealth.database}</Badge>
                </div>
                <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                  <span className="text-zinc-400">AI Provider ({overview.aiConfig.provider})</span>
                  <Badge variant={overview.aiConfig.configured ? "success" : "warning"}>
                    {overview.aiConfig.configured ? overview.aiConfig.model : "Unconfigured"}
                  </Badge>
                </div>
                <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                  <span className="text-zinc-400">Email Alerts (Resend)</span>
                  <Badge variant={overview.systemHealth.emailConfigured ? "success" : "outline"}>
                    {overview.systemHealth.emailConfigured ? "Configured" : "In-App Only"}
                  </Badge>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-zinc-400">External Cron Secret</span>
                  <Badge variant={overview.systemHealth.cronConfigured ? "success" : "outline"}>
                    {overview.systemHealth.cronConfigured ? "Configured" : "Not Set"}
                  </Badge>
                </div>
              </div>
            </Card>

            <Card className="p-5 space-y-3 bg-[#18181B]">
              <h2 className="text-sm font-semibold text-white">AI Processing Breakdown</h2>
              <div className="space-y-2 text-xs">
                {overview.aiCounts.map((row) => (
                  <div
                    key={row.ai_status}
                    className="flex items-center justify-between py-1.5 border-b border-white/[0.06]"
                  >
                    <span className="capitalize text-zinc-300">{row.ai_status}</span>
                    <span className="font-mono text-white">{row.count}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB: SOURCES */}
      {tab === "sources" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setShowAddSource((v) => !v)}>
              <Plus className="h-3.5 w-3.5" />
              Add Data Source
            </Button>
          </div>

          {showAddSource && (
            <Card className="p-5 bg-[#111115]">
              <form onSubmit={createSource} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  required
                  placeholder="Source Name"
                  value={srcName}
                  onChange={(e) => setSrcName(e.target.value)}
                />
                <Input
                  required
                  placeholder="slug-name"
                  value={srcSlug}
                  onChange={(e) => setSrcSlug(e.target.value)}
                />
                <select
                  value={srcType}
                  onChange={(e) => setSrcType(e.target.value as "rss" | "atom" | "api")}
                  className="h-10 rounded-xl bg-[#18181B] border border-white/10 px-3 text-sm text-zinc-200"
                >
                  <option value="rss">RSS Feed</option>
                  <option value="atom">Atom Feed</option>
                  <option value="api">JSON API</option>
                </select>
                <select
                  value={srcCat}
                  onChange={(e) => setSrcCat(e.target.value)}
                  className="h-10 rounded-xl bg-[#18181B] border border-white/10 px-3 text-sm text-zinc-200"
                >
                  <option value="scholarships">Scholarships</option>
                  <option value="jobs-internships">Jobs &amp; Internships</option>
                  <option value="grants-competitions">Grants &amp; Competitions</option>
                  <option value="startup-ideas">Startup Ideas</option>
                  <option value="business-opportunities">Business Opportunities</option>
                </select>
                <Input
                  required
                  type="url"
                  placeholder="https://example.org/feed.xml"
                  value={srcUrl}
                  onChange={(e) => setSrcUrl(e.target.value)}
                  className="sm:col-span-2"
                />
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <Button type="button" variant="ghost" onClick={() => setShowAddSource(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Create Source</Button>
                </div>
              </form>
            </Card>
          )}

          <div className="space-y-3">
            {sources.map((src) => (
              <Card
                key={src.id}
                className="p-4 bg-[#18181B] flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white">{src.name}</span>
                    <Badge variant="outline">{src.source_type}</Badge>
                    <Badge variant={src.last_status === "error" ? "warning" : "success"}>
                      {src.last_status || "idle"}
                    </Badge>
                  </div>
                  <p className="text-xs text-zinc-500 truncate">{src.endpoint_url}</p>
                  <p className="text-[11px] text-zinc-400">
                    Category: {src.category_slug} • Rate limit: {src.rate_limit_rpm} rpm • Last run:{" "}
                    {src.last_collected_at ? formatRelativeTime(src.last_collected_at) : "Never"}
                  </p>
                  {src.last_error && (
                    <p className="text-[11px] text-rose-300">Error: {src.last_error}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => triggerCollection(src.id)}
                    disabled={collecting}
                  >
                    <Play className="h-3 w-3" />
                    Collect Now
                  </Button>
                  <Button
                    size="sm"
                    variant={src.is_enabled === 1 ? "secondary" : "ghost"}
                    onClick={() => toggleSource(src.id, src.is_enabled)}
                  >
                    {src.is_enabled === 1 ? "Enabled" : "Disabled"}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB: JOBS & LOGS */}
      {tab === "jobs" && overview && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-5 space-y-3 bg-[#18181B]">
            <h2 className="text-sm font-semibold text-white">Recent Collection Jobs</h2>
            <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
              {overview.jobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-xl border border-white/[0.06] bg-[#111115] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-white">
                      {job.source_name || "All Enabled Sources"} ({job.triggered_by})
                    </span>
                    <Badge
                      variant={
                        job.status === "completed"
                          ? "success"
                          : job.status === "failed"
                            ? "warning"
                            : "accent"
                      }
                    >
                      {job.status}
                    </Badge>
                  </div>
                  <div className="text-zinc-400">
                    Fetched {job.items_fetched} • Created {job.items_created} • Duplicates{" "}
                    {job.items_duplicates}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    Started {formatRelativeTime(job.started_at)}
                  </div>
                  {job.error_message && (
                    <div className="text-[11px] text-rose-300">{job.error_message}</div>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 space-y-3 bg-[#18181B]">
            <h2 className="text-sm font-semibold text-white">Collection Execution Logs</h2>
            <div className="space-y-2 max-h-[500px] overflow-y-auto font-mono text-[11px]">
              {overview.logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-lg border border-white/[0.05] bg-[#111115] p-2.5 space-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={
                        log.level === "error"
                          ? "text-rose-400"
                          : log.level === "warn"
                            ? "text-amber-300"
                            : "text-cyan-400"
                      }
                    >
                      [{log.level.toUpperCase()}] {log.source_name || "core"}
                    </span>
                    <span className="text-zinc-500">{formatRelativeTime(log.created_at)}</span>
                  </div>
                  <p className="text-zinc-300">{log.message}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* TAB: USERS */}
      {tab === "users" && (
        <div className="space-y-3">
          {users.map((u) => (
            <Card
              key={u.id}
              className="p-4 bg-[#18181B] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">{u.full_name}</span>
                  <Badge variant={u.role === "admin" ? "cyan" : "outline"}>{u.role}</Badge>
                  <Badge variant={u.is_active === 1 ? "success" : "warning"}>
                    {u.is_active === 1 ? "Active" : "Suspended"}
                  </Badge>
                </div>
                <p className="text-xs text-zinc-400">{u.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateUser(u.id, { role: u.role === "admin" ? "user" : "admin" })}
                >
                  Make {u.role === "admin" ? "User" : "Admin"}
                </Button>
                <Button
                  size="sm"
                  variant={u.is_active === 1 ? "danger" : "secondary"}
                  onClick={() => updateUser(u.id, { isActive: u.is_active !== 1 })}
                >
                  {u.is_active === 1 ? "Suspend" : "Activate"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* TAB: OPPORTUNITIES & DUPLICATES */}
      {tab === "opportunities" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Button
              size="sm"
              variant={onlyDupes ? "primary" : "outline"}
              onClick={() => setOnlyDupes((v) => !v)}
            >
              {onlyDupes ? "Showing Duplicates Only" : "Filter: Duplicates Only"}
            </Button>
          </div>
          <div className="space-y-2.5">
            {opportunities.map((opp) => (
              <Card
                key={opp.id}
                className="p-4 bg-[#18181B] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant="outline">{opp.category_slug}</Badge>
                    {opp.is_duplicate === 1 && <Badge variant="warning">Duplicate</Badge>}
                    <Badge variant={opp.status === "active" ? "success" : "outline"}>
                      {opp.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm font-medium text-white truncate">{opp.title}</p>
                  <p className="text-xs text-zinc-500">
                    {opp.organization} • AI: {opp.ai_status}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {opp.is_duplicate === 1 && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateOpportunity(opp.id, { isDuplicate: false })}
                    >
                      Mark Unique
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      updateOpportunity(opp.id, {
                        status: opp.status === "active" ? "archived" : "active",
                      })
                    }
                  >
                    {opp.status === "active" ? "Archive" : "Restore"}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB: NOTIFICATIONS */}
      {tab === "notifications" && overview && (
        <div className="space-y-2.5">
          {overview.recentNotifications.map((n) => (
            <Card key={n.id} className="p-4 bg-[#18181B] flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <Badge variant="outline">{n.type}</Badge>
                  <span className="text-zinc-400">{n.user_email}</span>
                </div>
                <p className="mt-1 text-sm font-medium text-white">{n.title}</p>
              </div>
              <div className="text-xs text-zinc-400 text-right">
                <div>{n.is_read === 1 ? "Read" : "Unread"}</div>
                <div className="text-[11px] text-zinc-500">
                  {formatRelativeTime(n.created_at)}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
