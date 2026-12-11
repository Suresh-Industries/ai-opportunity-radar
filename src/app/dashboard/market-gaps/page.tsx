"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatRelativeTime } from "@/lib/utils";

interface MarketGapReport {
  id: string;
  title: string;
  problem: string;
  targetAudience: string;
  verifiedEvidence: Array<{
    quote: string;
    sourceUrl: string;
    author?: string;
    publishedAt?: string;
  }>;
  existingSolutions: string[];
  identifiedLimitations: string[];
  potentialSolution: string | null;
  businessOpportunity: string | null;
  aiHypothesis: string | null;
  sourceUrls: string[];
  confidenceLevel: string;
  aiGenerated: boolean;
  createdAt: string;
}

export default function MarketGapsPage() {
  const [reports, setReports] = useState<MarketGapReport[]>([]);
  const [aiConfig, setAiConfig] = useState<{
    configured: boolean;
    provider: string;
    model: string;
    message: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [problem, setProblem] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [evidenceQuote, setEvidenceQuote] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function loadReports() {
    setLoading(true);
    try {
      const res = await fetch("/api/market-gaps");
      if (!res.ok) return;
      const data = await res.json();
      setReports(data.reports || []);
      setAiConfig(data.aiConfig || null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/market-gaps");
        if (!res.ok) return;
        const data = await res.json();
        if (active) {
          setReports(data.reports || []);
          setAiConfig(data.aiConfig || null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  async function handleAnalyze(reportId: string) {
    setAnalyzingId(reportId);
    setAiMessage(null);
    try {
      const res = await fetch(`/api/market-gaps/${reportId}/analyze`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setAiMessage(data.error || "Unable to analyze market gap.");
        return;
      }
      await loadReports();
    } finally {
      setAnalyzingId(null);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/market-gaps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, problem, targetAudience, evidenceQuote, sourceUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Unable to save observation.");
        return;
      }
      setTitle("");
      setProblem("");
      setTargetAudience("");
      setEvidenceQuote("");
      setSourceUrl("");
      setShowCreate(false);
      await loadReports();
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Market Gap Intelligence
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Verified community complaints and unsolved workflow bottlenecks, clearly separated from
            AI-generated product hypotheses.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowCreate((v) => !v)}>
          <Plus className="h-4 w-4" />
          Log Market Observation
        </Button>
      </div>

      {aiConfig && !aiConfig.configured && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">AI Synthesis Unconfigured ({aiConfig.provider})</p>
            <p className="text-amber-200/80 mt-0.5">
              {aiConfig.message} Verified evidence from collected sources remains fully visible.
            </p>
          </div>
        </div>
      )}

      {aiMessage && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-300">
          {aiMessage}
        </div>
      )}

      {showCreate && (
        <Card className="p-6 bg-[#111115]">
          <form onSubmit={handleCreate} className="space-y-4">
            <h2 className="text-base font-semibold text-white">
              Add Verified Market Gap Signal
            </h2>
            {formError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-zinc-300">Title</label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Multi-currency grant compliance tracking for labs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-zinc-300">Target Audience</label>
                <Input
                  required
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="e.g. University research administrators"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-300">Observed Problem</label>
              <textarea
                required
                rows={3}
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                placeholder="Describe the recurring customer pain point..."
                className="w-full rounded-xl bg-[#18181B] border border-white/10 p-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-zinc-300">Direct Evidence Quote</label>
                <Input
                  required
                  value={evidenceQuote}
                  onChange={(e) => setEvidenceQuote(e.target.value)}
                  placeholder="Verbatim quote or complaint from public thread"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-zinc-300">Verified Source URL</label>
                <Input
                  required
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creating}>
                {creating ? "Saving..." : "Save Market Gap"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-zinc-400 gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
          Loading market gap signals...
        </div>
      ) : reports.length === 0 ? (
        <Card className="p-10 text-center space-y-2 bg-[#111115]">
          <Target className="h-8 w-8 text-amber-400 mx-auto" />
          <p className="text-base font-medium text-white">No market gap signals recorded yet</p>
          <p className="text-xs text-zinc-400">
            Run a discovery scan from Admin or log a verified customer complaint above.
          </p>
        </Card>
      ) : (
        <div className="space-y-5">
          {reports.map((report) => (
            <Card key={report.id} className="p-6 space-y-5 bg-[#18181B]">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="success">
                      <ShieldCheck className="h-3 w-3" />
                      Verified Source Signal
                    </Badge>
                    {report.aiGenerated ? (
                      <Badge variant="warning">
                        <Sparkles className="h-3 w-3" />
                        AI Hypothesis Attached
                      </Badge>
                    ) : (
                      <Badge variant="outline">Evidence Only</Badge>
                    )}
                    <span className="text-xs text-zinc-500">
                      {formatRelativeTime(report.createdAt)}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-white">{report.title}</h2>
                  <p className="text-xs text-cyan-300">
                    Target audience: {report.targetAudience}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  disabled={!aiConfig?.configured || analyzingId === report.id}
                  onClick={() => handleAnalyze(report.id)}
                >
                  {analyzingId === report.id ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Synthesizing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                      {report.aiGenerated ? "Refresh AI Synthesis" : "Synthesize with AI"}
                    </>
                  )}
                </Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Verified Evidence Column */}
                <div className="rounded-xl border border-emerald-500/20 bg-[#111115] p-4 space-y-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                    Verified Evidence &amp; Problem Statement
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">{report.problem}</p>
                  {report.verifiedEvidence.map((ev, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg bg-[#18181B] border border-white/[0.06] p-3 text-xs text-zinc-300 space-y-1.5"
                    >
                      <p className="italic text-zinc-200">&ldquo;{ev.quote}&rdquo;</p>
                      <div className="flex items-center justify-between text-[11px] text-zinc-500">
                        <span>{ev.author ? `Author: ${ev.author}` : "Verified Source"}</span>
                        <a
                          href={ev.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-cyan-400 hover:underline"
                        >
                          View Original
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>

                {/* AI Hypothesis Column (explicitly labeled) */}
                <div className="rounded-xl border border-amber-500/20 bg-[#111115] p-4 space-y-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                    AI-Generated Hypothesis &amp; Product Opportunity
                  </div>
                  {report.aiGenerated ? (
                    <div className="space-y-3 text-xs text-zinc-300">
                      {report.existingSolutions.length > 0 && (
                        <div>
                          <span className="font-medium text-white">Existing Solutions: </span>
                          {report.existingSolutions.join(", ")}
                        </div>
                      )}
                      {report.identifiedLimitations.length > 0 && (
                        <div>
                          <span className="font-medium text-white">Identified Limitations: </span>
                          <ul className="list-disc pl-4 mt-1 space-y-1 text-zinc-400">
                            {report.identifiedLimitations.map((lim, i) => (
                              <li key={i}>{lim}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {report.potentialSolution && (
                        <div>
                          <span className="font-medium text-white">Potential Solution: </span>
                          {report.potentialSolution}
                        </div>
                      )}
                      {report.businessOpportunity && (
                        <div>
                          <span className="font-medium text-white">Business Opportunity: </span>
                          {report.businessOpportunity}
                        </div>
                      )}
                      {report.aiHypothesis && (
                        <p className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-2.5 text-[11px] text-amber-200">
                          Hypothesis (requires validation): {report.aiHypothesis}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500 leading-relaxed">
                      No AI hypothesis has been generated yet for this verified signal. When an AI
                      provider key is configured, click &ldquo;Synthesize with AI&rdquo; to map
                      existing solutions, limitations, and potential product opportunities.
                    </p>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
