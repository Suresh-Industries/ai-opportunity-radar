"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  Award,
  BellRing,
  BriefcaseBusiness,
  CheckCircle2,
  Compass,
  Cpu,
  Database,
  ExternalLink,
  Filter,
  GraduationCap,
  Laptop,
  Layers,
  Radar,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { RadarVisual } from "@/components/radar/radar-visual";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export interface LandingData {
  isAuthenticated: boolean;
  userRole?: "user" | "admin";
  totalOpportunities: number;
  sourcesCount: number;
  lastCollectedAt: string | null;
  categories: Array<{
    slug: string;
    name: string;
    description: string;
    color: string;
    count: number;
  }>;
  previewOpportunities: Array<{
    id: string;
    title: string;
    categorySlug: string;
    organization: string;
    location: string;
    sourceUrl: string;
    summary: string;
  }>;
  radarSignals: Array<{
    id: string;
    title: string;
    category: string;
    organization: string;
    color: string;
  }>;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  "business-opportunities": <BriefcaseBusiness className="h-5 w-5" />,
  scholarships: <GraduationCap className="h-5 w-5" />,
  "jobs-internships": <Laptop className="h-5 w-5" />,
  "startup-ideas": <Rocket className="h-5 w-5" />,
  "market-gaps": <Target className="h-5 w-5" />,
  "grants-competitions": <Award className="h-5 w-5" />,
};

export function LandingPage({ data }: { data: LandingData }) {
  const [previewTab, setPreviewTab] = useState<"feed" | "ai" | "gaps" | "tracker">("feed");

  return (
    <div className="min-h-screen flex flex-col bg-[#09090B] text-[#FAFAFA]">
      <Navbar isAuthenticated={data.isAuthenticated} userRole={data.userRole} />

      <main className="flex-1">
        {/* 2 & 3. HERO SECTION + ANIMATED RADAR VISUALIZATION */}
        <section className="relative overflow-hidden border-b border-white/[0.06] bg-radar-grid">
          <div
            className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[780px] -translate-x-1/2 rounded-full opacity-25 blur-[130px]"
            style={{
              background:
                "radial-gradient(circle, rgba(99,102,241,0.75) 0%, rgba(6,182,212,0.45) 55%, transparent 100%)",
            }}
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-7 space-y-7"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#111115]/90 px-3.5 py-1.5 text-xs text-zinc-300">
                  <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                  <span>
                    {data.totalOpportunities} verified opportunities indexed across {data.sourcesCount} public sources
                  </span>
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.06] text-white">
                  Don&apos;t Chase Opportunities.{" "}
                  <span className="bg-gradient-to-r from-[#818CF8] via-[#6366F1] to-[#06B6D4] bg-clip-text text-transparent">
                    Discover Them Before Everyone Else.
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-[#A1A1AA] max-w-2xl leading-relaxed">
                  Your intelligent opportunity discovery platform. Discover scholarships, jobs,
                  startup opportunities, business ideas, and emerging market gaps in one place.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <Link href={data.isAuthenticated ? "/dashboard/discover" : "/register"}>
                    <Button size="lg" className="px-6">
                      Explore Opportunities
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href={data.isAuthenticated ? "/dashboard" : "/register"}>
                    <Button size="lg" variant="outline" className="px-6">
                      Get Started
                    </Button>
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg border-t border-white/[0.08]">
                  <div>
                    <div className="text-xl sm:text-2xl font-semibold text-white font-mono">
                      {data.totalOpportunities}
                    </div>
                    <div className="text-xs text-zinc-400">Active Signals</div>
                  </div>
                  <div>
                    <div className="text-xl sm:text-2xl font-semibold text-cyan-400 font-mono">
                      {data.categories.length}
                    </div>
                    <div className="text-xs text-zinc-400">Opportunity Tracks</div>
                  </div>
                  <div>
                    <div className="text-xl sm:text-2xl font-semibold text-emerald-400 font-mono">
                      100%
                    </div>
                    <div className="text-xs text-zinc-400">Source Attributed</div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="lg:col-span-5"
              >
                <RadarVisual
                  totalCount={data.totalOpportunities}
                  sourcesCount={data.sourcesCount}
                  liveSignals={data.radarSignals}
                />
              </motion.div>
            </div>
          </div>
        </section>

        {/* 4. PROBLEM & SOLUTION SECTION */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-2xl mb-12">
            <Badge variant="accent" className="mb-3">
              Why AI Opportunity Radar
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              High-value opportunities are scattered across hundreds of silent portals.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="bg-[#111115] border-white/[0.07]">
              <CardContent className="p-7 space-y-4">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
                  <Filter className="h-5 w-5" />
                </div>
                <h3 className="text-xl font-semibold text-white">The Fragmented Search Problem</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Scholarships, government grants, remote roles, startup launches, and market gaps
                  live on disconnected boards with inconsistent formats and noisy duplicates.
                </p>
                <ul className="space-y-2.5 pt-2 text-sm text-zinc-400">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-rose-400 shrink-0" />
                    Missed application deadlines buried inside PDFs or RSS feeds
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-rose-400 shrink-0" />
                    Hours wasted filtering irrelevant listings manually
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-rose-400 shrink-0" />
                    No structured way to track applications or validate market pain points
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="bg-[#18181B] border-indigo-500/25 relative overflow-hidden">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/[0.08] via-transparent to-cyan-500/[0.06]" />
              <CardContent className="relative p-7 space-y-4">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
                  <Radar className="h-5 w-5" />
                </div>
                <h3 className="text-xl font-semibold text-white">The Unified Signal Solution</h3>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  AI Opportunity Radar runs scheduled, robots-compliant collectors across official
                  APIs and feeds, deduplicates records, and scores fit against your profile.
                </p>
                <ul className="space-y-2.5 pt-2 text-sm text-zinc-300">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#22C55E] mt-0.5 shrink-0" />
                    Normalized eligibility, skills, deadlines, and direct publisher links
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#22C55E] mt-0.5 shrink-0" />
                    Transparent 0–100 AI relevance scoring and personalized skill gap match
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#22C55E] mt-0.5 shrink-0" />
                    Built-in Application Tracker, deadline reminders, and Market Gap workspace
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* 5. HOW IT WORKS SECTION */}
        <section
          id="how-it-works"
          className="border-y border-white/[0.06] bg-[#111115]/60 py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <Badge variant="cyan" className="mb-3">
                Architecture Workflow
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                From raw public feeds to ranked action in four steps
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  step: "01",
                  title: "Scheduled Collection",
                  desc: "Modular connectors fetch permitted APIs, RSS, and Atom feeds while honoring robots.txt and rate limits.",
                  icon: <Database className="h-5 w-5 text-cyan-400" />,
                },
                {
                  step: "02",
                  title: "Normalize & Deduplicate",
                  desc: "Records are cleaned, SHA-256 hashed, and checked for fuzzy similarity to remove duplicates.",
                  icon: <Layers className="h-5 w-5 text-indigo-400" />,
                },
                {
                  step: "03",
                  title: "AI & Profile Scoring",
                  desc: "Configurable LLM intelligence summarizes requirements while your profile computes match percentages.",
                  icon: <Cpu className="h-5 w-5 text-purple-400" />,
                },
                {
                  step: "04",
                  title: "Alert & Track",
                  desc: "Receive targeted alerts for matching openings and manage statuses from Interested to Completed.",
                  icon: <BellRing className="h-5 w-5 text-emerald-400" />,
                },
              ].map((item) => (
                <Card key={item.step} className="bg-[#18181B]/90 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="h-10 w-10 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
                      {item.icon}
                    </div>
                    <span className="font-mono text-xs text-zinc-500">STEP {item.step}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-white">{item.title}</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{item.desc}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 6. OPPORTUNITY CATEGORY CARDS */}
        <section id="categories" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <Badge variant="accent" className="mb-3">
                Six Intelligence Tracks
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                Every high-leverage opportunity track
              </h2>
            </div>
            <Link href={data.isAuthenticated ? "/dashboard/discover" : "/register"}>
              <Button variant="outline" size="sm">
                Browse All Categories
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.categories.map((cat) => (
              <Link
                key={cat.slug}
                href={
                  data.isAuthenticated
                    ? `/dashboard/discover?category=${cat.slug}`
                    : "/register"
                }
                className="group"
              >
                <Card className="h-full p-6 transition-all duration-200 hover:border-white/20 hover:bg-[#1C1C21]">
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div
                      className="h-11 w-11 rounded-xl flex items-center justify-center border"
                      style={{
                        backgroundColor: `${cat.color}18`,
                        borderColor: `${cat.color}40`,
                        color: cat.color,
                      }}
                    >
                      {CATEGORY_ICONS[cat.slug] || <Compass className="h-5 w-5" />}
                    </div>
                    <span className="rounded-full bg-white/[0.05] px-2.5 py-1 font-mono text-xs text-zinc-300">
                      {cat.count} live
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-white group-hover:text-indigo-300 transition-colors">
                    {cat.name}
                  </h3>
                  <p className="mt-2 text-sm text-zinc-400 leading-relaxed">{cat.description}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        {/* 7. FEATURES SECTION */}
        <section id="features" className="border-t border-white/[0.06] bg-[#111115]/40 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <Badge variant="success" className="mb-3">
                Core Capabilities
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                Engineered for signal precision, not noise.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  icon: <Sparkles className="h-5 w-5 text-indigo-400" />,
                  title: "Configurable AI Analysis",
                  desc: "Connect Anthropic Claude, OpenAI, or Gemini via environment variables for structured summaries, eligibility extraction, and 5-factor scoring.",
                },
                {
                  icon: <Target className="h-5 w-5 text-amber-400" />,
                  title: "Market Gap Intelligence",
                  desc: "Separates verified user complaints and source URLs from AI-generated product hypotheses so founders build on real demand.",
                },
                {
                  icon: <TrendingUp className="h-5 w-5 text-cyan-400" />,
                  title: "Personalized Fit Matching",
                  desc: "Ranks opportunities against your skills, education, remote preferences, and target categories with clear missing-skill diagnostics.",
                },
                {
                  icon: <BellRing className="h-5 w-5 text-emerald-400" />,
                  title: "Deadline & Discovery Alerts",
                  desc: "In-app and configurable email alerts notify you when matching grants, scholarships, or roles arrive or deadlines approach.",
                },
                {
                  icon: <CheckCircle2 className="h-5 w-5 text-purple-400" />,
                  title: "Application Pipeline Tracker",
                  desc: "Move opportunities from Interested to Planning to Apply, Applied, Shortlisted, and Completed with private notes and reminders.",
                },
                {
                  icon: <ShieldCheck className="h-5 w-5 text-zinc-200" />,
                  title: "Protected Admin Operations",
                  desc: "Server-verified administrator console to configure sources, trigger collection jobs, monitor logs, and manage duplicates.",
                },
              ].map((feat) => (
                <Card key={feat.title} className="p-6 space-y-3 bg-[#18181B]/80">
                  <div className="h-10 w-10 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
                    {feat.icon}
                  </div>
                  <h3 className="text-base font-semibold text-white">{feat.title}</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{feat.desc}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 8. PLATFORM PREVIEW */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <Badge variant="accent" className="mb-3">
              Live Workspace Preview
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              Inspect the intelligence workspace
            </h2>
          </div>

          <div className="rounded-3xl border border-white/[0.09] bg-[#111115] overflow-hidden shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-3.5 bg-[#18181B]/70">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-zinc-700" />
                <span className="h-3 w-3 rounded-full bg-zinc-700" />
                <span className="h-3 w-3 rounded-full bg-zinc-700" />
                <span className="ml-3 font-mono text-xs text-zinc-400">
                  radar.workspace / live-database-preview
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "feed", label: "Live Feed" },
                  { id: "ai", label: "AI Scoring" },
                  { id: "gaps", label: "Market Gaps" },
                  { id: "tracker", label: "Tracker" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPreviewTab(tab.id as typeof previewTab)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      previewTab === tab.id
                        ? "bg-[#6366F1] text-white"
                        : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6 sm:p-8">
              {previewTab === "feed" && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {data.previewOpportunities.slice(0, 3).map((opp) => (
                    <div
                      key={opp.id}
                      className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                          <span className="uppercase tracking-wider font-mono text-[11px] text-cyan-400">
                            {opp.categorySlug.replace(/-/g, " ")}
                          </span>
                          <span className="truncate">{opp.location}</span>
                        </div>
                        <h4 className="text-sm font-semibold text-white line-clamp-2">
                          {opp.title}
                        </h4>
                        <p className="text-xs text-zinc-400 line-clamp-3">{opp.summary}</p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-xs">
                        <span className="text-zinc-400 truncate max-w-[160px]">
                          {opp.organization}
                        </span>
                        <a
                          href={opp.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300"
                        >
                          Source
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {previewTab === "ai" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  <div className="space-y-3">
                    <Badge variant="accent">5-Factor Opportunity Scoring</Badge>
                    <h3 className="text-xl font-semibold text-white">
                      Transparent 0–100 evaluation with explicit reasoning
                    </h3>
                    <p className="text-sm text-zinc-400 leading-relaxed">
                      Every score breaks down User Relevance, Opportunity Quality, Source Reliability,
                      Urgency, and Potential Value—never pretending to predict or guarantee
                      acceptance or financial returns.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5 space-y-3">
                    {[
                      { label: "User Relevance", pct: 88, color: "#6366F1" },
                      { label: "Source Reliability", pct: 92, color: "#06B6D4" },
                      { label: "Opportunity Quality", pct: 84, color: "#22C55E" },
                      { label: "Deadline Urgency", pct: 71, color: "#F59E0B" },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-300">{row.label}</span>
                          <span className="font-mono text-zinc-400">{row.pct}/100</span>
                        </div>
                        <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${row.pct}%`, backgroundColor: row.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {previewTab === "gaps" && (
                <div className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-6 space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge variant="success">Verified Evidence</Badge>
                    <Badge variant="warning">Separate AI Hypothesis</Badge>
                  </div>
                  <h3 className="text-lg font-semibold text-white">
                    Market Gap Intelligence separates fact from hypothesis
                  </h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    Verified community problem threads and direct source citations are displayed
                    alongside—but visually distinct from—optional AI-generated product hypotheses
                    and limitation analyses.
                  </p>
                </div>
              )}

              {previewTab === "tracker" && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    "Interested",
                    "Planning to Apply",
                    "Applied",
                    "Shortlisted",
                    "Rejected",
                    "Completed",
                  ].map((stage, idx) => (
                    <div
                      key={stage}
                      className="rounded-xl border border-white/[0.08] bg-[#18181B] p-4 space-y-2"
                    >
                      <span className="font-mono text-[10px] text-zinc-500">STAGE 0{idx + 1}</span>
                      <div className="text-sm font-medium text-white">{stage}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 9. TRUST & TRANSPARENCY SECTION */}
        <section id="transparency" className="border-t border-white/[0.06] bg-[#111115]/60 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-4">
                <Badge variant="cyan">Trust & Transparency</Badge>
                <h2 className="text-3xl font-semibold tracking-tight text-white">
                  Built on verifiable sources and honest AI boundaries.
                </h2>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  We never fabricate listings, fake AI outputs, or claim continuous real-time
                  scraping when sources run on respectful scheduled jobs.
                </p>
              </div>
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    title: "Direct Source Attribution",
                    body: "Every opportunity links directly to its original publisher URL with collection timestamps.",
                  },
                  {
                    title: "Robots & Rate-Limit Respect",
                    body: "Connectors check robots.txt directives and enforce per-source request limits.",
                  },
                  {
                    title: "Scheduled Collection Clarity",
                    body: "Dashboard displays the exact last successful collection time and next scheduled window.",
                  },
                  {
                    title: "No Fake AI Fallbacks",
                    body: "When an AI provider key is not configured, panels show clear configuration status instead of synthetic prose.",
                  },
                ].map((card) => (
                  <Card key={card.title} className="p-5 bg-[#18181B] space-y-2">
                    <h3 className="text-sm font-semibold text-white">{card.title}</h3>
                    <p className="text-xs text-zinc-400 leading-relaxed">{card.body}</p>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 10. FINAL CTA */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20">
          <div className="relative rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-[#18181B] via-[#111115] to-[#09090B] p-8 sm:p-14 text-center overflow-hidden">
            <div
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                background:
                  "radial-gradient(circle at 50% 0%, rgba(99,102,241,0.45), transparent 65%)",
              }}
            />
            <div className="relative max-w-2xl mx-auto space-y-6">
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                Turn scattered public signals into your unfair advantage.
              </h2>
              <p className="text-sm sm:text-base text-zinc-400">
                Create your free account, configure your skills and goals, and start tracking
                verified opportunities today.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <Link href={data.isAuthenticated ? "/dashboard" : "/register"}>
                  <Button size="lg">
                    {data.isAuthenticated ? "Go to Dashboard" : "Create Free Account"}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/login">
                  <Button size="lg" variant="outline">
                    Sign In
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
