"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, formatRelativeTime, getCategoryMeta } from "@/lib/utils";
import type { EnrichedOpportunity } from "@/lib/db/queries";
import type { OpportunityAiAnalysis } from "@/lib/ai/analyzer";
import { APPLICATION_STATUSES } from "@/lib/validation/schemas";

export function OpportunityDetailClient({
  initialOpportunity,
  initialNotes,
  initialApplication,
  aiConfig,
}: {
  initialOpportunity: EnrichedOpportunity;
  initialNotes: Array<{ id: string; content: string; created_at: string }>;
  initialApplication: {
    status: string;
    reminder_at: string | null;
    notes: string | null;
    updated_at: string;
  } | null;
  aiConfig: {
    configured: boolean;
    provider: string;
    model: string;
    message: string;
  };
}) {
  const [opp, setOpp] = useState(initialOpportunity);
  const [saved, setSaved] = useState(initialOpportunity.isSaved);
  const [savingBookmark, setSavingBookmark] = useState(false);

  const [appStatus, setAppStatus] = useState<string>(initialApplication?.status || "");
  const [reminderDate, setReminderDate] = useState<string>(
    initialApplication?.reminder_at ? initialApplication.reminder_at.slice(0, 10) : ""
  );
  const [savingApp, setSavingApp] = useState(false);

  const [notes, setNotes] = useState(initialNotes);
  const [noteInput, setNoteInput] = useState("");
  const [addingNote, setAddingNote] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const catMeta = getCategoryMeta(opp.categorySlug);
  const aiAnalysis = opp.aiAnalysis as OpportunityAiAnalysis | null;

  async function toggleSave() {
    setSavingBookmark(true);
    try {
      const res = await fetch(
        saved
          ? `/api/opportunities/saved?opportunityId=${encodeURIComponent(opp.id)}`
          : "/api/opportunities/saved",
        {
          method: saved ? "DELETE" : "POST",
          headers: saved ? undefined : { "Content-Type": "application/json" },
          body: saved ? undefined : JSON.stringify({ opportunityId: opp.id }),
        }
      );
      if (res.ok) setSaved(!saved);
    } finally {
      setSavingBookmark(false);
    }
  }

  async function handleStatusUpdate(nextStatus: string) {
    if (!nextStatus) return;
    setSavingApp(true);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunityId: opp.id,
          status: nextStatus,
          reminderAt: reminderDate ? new Date(`${reminderDate}T09:00:00Z`).toISOString() : null,
        }),
      });
      if (res.ok) {
        setAppStatus(nextStatus);
      }
    } finally {
      setSavingApp(false);
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteInput.trim()) return;
    setAddingNote(true);
    try {
      const res = await fetch("/api/opportunities/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId: opp.id, content: noteInput.trim() }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          note: { id: string; content: string; created_at: string };
        };
        setNotes((prev) => [data.note, ...prev]);
        setNoteInput("");
      }
    } finally {
      setAddingNote(false);
    }
  }

  async function handleDeleteNote(noteId: string) {
    const res = await fetch(
      `/api/opportunities/notes?noteId=${encodeURIComponent(noteId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    }
  }

  async function handleRunAiAnalysis() {
    setAnalyzing(true);
    setAiError(null);
    try {
      const res = await fetch(`/api/opportunities/${opp.id}/analyze`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "Unable to complete AI analysis.");
        return;
      }
      if (data.analysis) {
        setOpp((prev) => ({
          ...prev,
          aiStatus: "completed",
          aiScore: data.analysis.score,
          aiSummary: data.analysis.summary,
          aiScoreBreakdown: data.analysis.scoreBreakdown,
          aiAnalysis: data.analysis,
          eligibility:
            data.analysis.eligibility?.length > 0 ? data.analysis.eligibility : prev.eligibility,
          skillsRequired:
            data.analysis.skillsRequired?.length > 0
              ? data.analysis.skillsRequired
              : prev.skillsRequired,
        }));
      }
    } catch {
      setAiError("Network error while contacting AI analysis endpoint.");
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/discover"
          className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Discover
        </Link>
        <div className="flex items-center gap-2">
          <Button
            variant={saved ? "secondary" : "outline"}
            size="sm"
            onClick={toggleSave}
            disabled={savingBookmark}
          >
            {saved ? (
              <>
                <BookmarkCheck className="h-4 w-4 text-indigo-400" />
                Saved
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4" />
                Save Opportunity
              </>
            )}
          </Button>
          <a href={opp.sourceUrl} target="_blank" rel="noreferrer">
            <Button size="sm">
              Official Source
              <ExternalLink className="h-4 w-4" />
            </Button>
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Opportunity Body */}
        <div className="lg:col-span-8 space-y-6">
          <Card className="p-6 sm:p-7 space-y-5 bg-[#18181B]">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${catMeta.badgeClass}`}
              >
                {catMeta.label}
              </span>
              {opp.isRemote && <Badge variant="success">Remote Eligible</Badge>}
              {opp.sourceName && <Badge variant="outline">Source: {opp.sourceName}</Badge>}
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              {opp.title}
            </h1>

            <div className="flex flex-wrap gap-4 text-xs text-zinc-400 border-y border-white/[0.07] py-3.5">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-zinc-500" />
                {opp.organization}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-zinc-500" />
                {opp.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-amber-400" />
                Deadline: {formatDate(opp.deadline)}
              </span>
              {opp.compensationOrValue && (
                <span className="text-emerald-300 font-medium">{opp.compensationOrValue}</span>
              )}
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
                Description
              </h2>
              <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                {opp.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Skills &amp; Keywords
                </h3>
                {opp.skillsRequired.length === 0 ? (
                  <p className="text-xs text-zinc-500">None extracted from listing.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {opp.skillsRequired.map((s) => (
                      <Badge key={s}>{s}</Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Eligibility Signals
                </h3>
                {opp.eligibility.length === 0 ? (
                  <p className="text-xs text-zinc-500">See official listing for criteria.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {opp.eligibility.map((el) => (
                      <Badge key={el} variant="cyan">
                        {el}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-white/[0.07] text-[11px] text-zinc-500 flex flex-wrap justify-between gap-2">
              <span>Published: {opp.publishedAt ? formatDate(opp.publishedAt) : "Not listed"}</span>
              <span suppressHydrationWarning>Collected: {formatRelativeTime(opp.collectedAt)}</span>
            </div>
          </Card>

          {/* Dedicated AI Analysis Panel */}
          <Card className="p-6 sm:p-7 space-y-5 bg-[#111115] border-indigo-500/20">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-white">AI Intelligence Panel</h2>
                  <p className="text-xs text-zinc-400">
                    Provider: {aiConfig.provider} ({aiConfig.model})
                  </p>
                </div>
              </div>

              <Button
                size="sm"
                onClick={handleRunAiAnalysis}
                disabled={analyzing || !aiConfig.configured}
              >
                {analyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : aiAnalysis ? (
                  "Re-run AI Analysis"
                ) : (
                  "Run AI Analysis"
                )}
              </Button>
            </div>

            {!aiConfig.configured && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-200">
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-medium">AI Provider API Key Not Configured</p>
                  <p className="text-amber-200/80">{aiConfig.message}</p>
                  <p className="text-zinc-400">
                    All discovery, personalized matching, saving, and application tracking features
                    continue working normally.
                  </p>
                </div>
              </div>
            )}

            {aiError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-300">
                {aiError}
              </div>
            )}

            {aiAnalysis ? (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#18181B] p-4">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                      Overall Analytical Score
                    </span>
                    <div className="text-3xl font-semibold text-white font-mono mt-0.5">
                      {aiAnalysis.score}
                      <span className="text-sm text-zinc-500"> / 100</span>
                    </div>
                  </div>
                  <div className="text-xs text-zinc-300 max-w-md">
                    <span className="font-medium text-cyan-300">Deadline interpretation: </span>
                    {aiAnalysis.deadlineInterpretation}
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Executive Summary
                  </h3>
                  <p className="text-sm text-zinc-200 leading-relaxed">{aiAnalysis.summary}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.entries(aiAnalysis.scoreBreakdown || {}).map(([key, val]) => (
                    <div key={key} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="capitalize text-zinc-300">
                          {key.replace(/([A-Z])/g, " $1")}
                        </span>
                        <span className="font-mono text-zinc-400">{val}/100</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-500"
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-white/[0.07] bg-[#18181B] p-4 space-y-2 text-xs">
                  <p className="text-zinc-300">
                    <strong className="text-white">Score Explanation: </strong>
                    {aiAnalysis.scoreExplanation}
                  </p>
                  <p className="text-emerald-300">
                    <strong>Recommended Next Action: </strong>
                    {aiAnalysis.recommendedNextAction}
                  </p>
                  <p className="text-[11px] text-zinc-500 pt-1">{aiAnalysis.disclaimer}</p>
                </div>
              </div>
            ) : (
              aiConfig.configured && (
                <p className="text-xs text-zinc-400">
                  Click &ldquo;Run AI Analysis&rdquo; to generate a structured summary, eligibility
                  breakdown, and transparent 5-factor score using {aiConfig.provider}.
                </p>
              )
            )}
          </Card>
        </div>

        {/* Right Column: Personalized Match, Application Tracker, Private Notes */}
        <div className="lg:col-span-4 space-y-6">
          {/* Personalized Match */}
          <Card className="p-5 space-y-4 bg-[#18181B]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Personalized Match</h2>
              <span className="rounded-full bg-[#6366F1]/20 border border-[#6366F1]/40 px-2.5 py-0.5 font-mono text-xs font-semibold text-indigo-300">
                {opp.personalMatch.matchPercentage}%
              </span>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                Why it matches
              </div>
              <ul className="space-y-1.5 text-xs text-zinc-300">
                {opp.personalMatch.reasons.map((r) => (
                  <li key={r} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 mt-0.5 shrink-0" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            {opp.personalMatch.relevantSkills.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  Your Matching Skills
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {opp.personalMatch.relevantSkills.map((s) => (
                    <Badge key={s} variant="success">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {opp.personalMatch.missingRequirements.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  Skills / Criteria Not in Profile
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {opp.personalMatch.missingRequirements.map((s) => (
                    <Badge key={s} variant="outline">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl bg-[#111115] border border-white/[0.06] p-3 text-xs text-zinc-300">
              <span className="font-medium text-cyan-300">Next Action: </span>
              {opp.personalMatch.recommendedNextAction}
            </div>
          </Card>

          {/* Application Tracker */}
          <Card className="p-5 space-y-4 bg-[#18181B]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Application Tracker</h2>
              {savingApp && <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />}
            </div>

            <div className="space-y-2">
              <label htmlFor="appStatus" className="text-xs text-zinc-400">
                Pipeline status
              </label>
              <select
                id="appStatus"
                value={appStatus}
                onChange={(e) => handleStatusUpdate(e.target.value)}
                className="h-10 w-full rounded-xl bg-[#111115] border border-white/10 px-3 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
              >
                <option value="">Not tracked yet</option>
                {APPLICATION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="reminderDate" className="text-xs text-zinc-400">
                Reminder date
              </label>
              <div className="flex gap-2">
                <Input
                  id="reminderDate"
                  type="date"
                  value={reminderDate}
                  onChange={(e) => setReminderDate(e.target.value)}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="h-10 shrink-0"
                  onClick={() => handleStatusUpdate(appStatus || "Interested")}
                >
                  Save
                </Button>
              </div>
            </div>
          </Card>

          {/* Private Notes */}
          <Card className="p-5 space-y-4 bg-[#18181B]">
            <h2 className="text-sm font-semibold text-white">Private Notes</h2>
            <form onSubmit={handleAddNote} className="space-y-2">
              <textarea
                rows={3}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Add eligibility notes, contacts, or draft ideas..."
                className="w-full rounded-xl bg-[#111115] border border-white/10 p-3 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
              />
              <Button type="submit" size="sm" className="w-full" disabled={addingNote}>
                <Plus className="h-3.5 w-3.5" />
                Add Note
              </Button>
            </form>

            <div className="space-y-2.5">
              {notes.length === 0 ? (
                <p className="text-xs text-zinc-500">No private notes added yet.</p>
              ) : (
                notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-white/[0.07] bg-[#111115] p-3 text-xs text-zinc-300 space-y-1.5"
                  >
                    <p className="whitespace-pre-wrap">{n.content}</p>
                    <div className="flex items-center justify-between text-[11px] text-zinc-500">
                      <span>{formatRelativeTime(n.created_at)}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteNote(n.id)}
                        aria-label="Delete note"
                        className="text-zinc-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
