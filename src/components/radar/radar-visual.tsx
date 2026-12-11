"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { Sparkles, Radio, ArrowUpRight } from "lucide-react";
import Link from "next/link";

interface RadarSignal {
  id: string;
  title: string;
  category: string;
  organization: string;
  color: string;
  angleDeg: number;
  radiusPct: number;
}

const DEFAULT_SIGNALS: RadarSignal[] = [
  {
    id: "sig-1",
    title: "Fellowships & Scholarships",
    category: "Scholarships",
    organization: "Opportunity Desk / Global Feeds",
    color: "#06B6D4",
    angleDeg: 38,
    radiusPct: 36,
  },
  {
    id: "sig-2",
    title: "Federal Innovation Grants",
    category: "Grants & Competitions",
    organization: "Grants.gov Public API",
    color: "#EC4899",
    angleDeg: 118,
    radiusPct: 68,
  },
  {
    id: "sig-3",
    title: "Remote Engineering Roles",
    category: "Jobs & Internships",
    organization: "Remotive & Arbeitnow",
    color: "#22C55E",
    angleDeg: 215,
    radiusPct: 54,
  },
  {
    id: "sig-4",
    title: "Early-Stage Launches",
    category: "Startup Ideas",
    organization: "Show HN & Product Hunt",
    color: "#A855F7",
    angleDeg: 288,
    radiusPct: 74,
  },
  {
    id: "sig-5",
    title: "Verified Market Gaps",
    category: "Market Gaps",
    organization: "Community Pain Signals",
    color: "#F59E0B",
    angleDeg: 332,
    radiusPct: 45,
  },
];

export function RadarVisual({
  totalCount = 0,
  sourcesCount = 9,
  liveSignals,
}: {
  totalCount?: number;
  sourcesCount?: number;
  liveSignals?: Array<{ id: string; title: string; category: string; organization: string; color: string }>;
}) {
  const signals: RadarSignal[] = (liveSignals && liveSignals.length >= 4
    ? liveSignals.slice(0, 5).map((item, idx) => ({
        ...item,
        angleDeg: DEFAULT_SIGNALS[idx].angleDeg,
        radiusPct: DEFAULT_SIGNALS[idx].radiusPct,
      }))
    : DEFAULT_SIGNALS);

  const [activeSignal, setActiveSignal] = useState<RadarSignal>(signals[0]);

  return (
    <div className="relative mx-auto w-full max-w-[540px] rounded-3xl border border-white/[0.08] bg-[#111115]/90 p-5 sm:p-6 shadow-2xl overflow-hidden">
      {/* Top Telemetry Bar */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.06] text-xs">
        <div className="flex items-center gap-2 text-zinc-300">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22C55E]" />
          </span>
          <span className="font-mono uppercase tracking-wider text-[11px] text-zinc-400">
            Radar Telemetry
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] text-zinc-400">
          <span>{sourcesCount} Sources</span>
          <span className="text-zinc-600">•</span>
          <span className="text-cyan-400">{totalCount} Indexed</span>
        </div>
      </div>

      {/* Radar Scope */}
      <div className="relative mx-auto my-5 aspect-square w-full max-w-[320px] sm:max-w-[350px] flex items-center justify-center">
        {/* Concentric rings */}
        <div className="absolute inset-0 rounded-full border border-white/[0.06]" />
        <div className="absolute inset-[16%] rounded-full border border-white/[0.07]" />
        <div className="absolute inset-[32%] rounded-full border border-indigo-500/20" />
        <div className="absolute inset-[48%] rounded-full border border-cyan-500/20" />

        {/* Crosshair axes */}
        <div className="absolute inset-x-0 top-1/2 h-px bg-white/[0.05]" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-white/[0.05]" />

        {/* Sweeping beam */}
        <div
          className="absolute inset-0 rounded-full animate-radar-sweep pointer-events-none"
          style={{
            background:
              "conic-gradient(from 0deg, rgba(99,102,241,0.28) 0deg, rgba(6,182,212,0.08) 42deg, transparent 78deg, transparent 360deg)",
          }}
        />

        {/* Center core */}
        <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-[#18181B] border border-indigo-500/40 shadow-[0_0_30px_rgba(99,102,241,0.35)]">
          <Radio className="h-5 w-5 text-indigo-400" />
        </div>

        {/* Signal Blips */}
        {signals.map((sig) => {
          const rad = (sig.angleDeg * Math.PI) / 180;
          const x = 50 + (sig.radiusPct / 2) * Math.cos(rad);
          const y = 50 + (sig.radiusPct / 2) * Math.sin(rad);
          const isSelected = activeSignal?.id === sig.id;

          return (
            <motion.button
              key={sig.id}
              type="button"
              onClick={() => setActiveSignal(sig)}
              onMouseEnter={() => setActiveSignal(sig)}
              aria-label={`Inspect signal: ${sig.title}`}
              style={{ left: `${x}%`, top: `${y}%` }}
              whileHover={{ scale: 1.25 }}
              className="absolute z-20 -translate-x-1/2 -translate-y-1/2 group cursor-pointer focus:outline-none"
            >
              <span
                className="absolute -inset-2 rounded-full opacity-40 animate-pulse"
                style={{ backgroundColor: sig.color }}
              />
              <span
                className={`relative block h-3.5 w-3.5 rounded-full border-2 transition-transform ${
                  isSelected ? "border-white scale-125" : "border-[#09090B]"
                }`}
                style={{
                  backgroundColor: sig.color,
                  boxShadow: `0 0 14px ${sig.color}`,
                }}
              />
            </motion.button>
          );
        })}
      </div>

      {/* Selected Signal Readout */}
      {activeSignal && (
        <motion.div
          key={activeSignal.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="rounded-2xl bg-[#18181B]/95 border border-white/[0.08] p-3.5 flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-medium text-zinc-400">
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: activeSignal.color }}
              />
              <span className="truncate">{activeSignal.category}</span>
              <span className="text-zinc-600">•</span>
              <span className="truncate text-zinc-500">{activeSignal.organization}</span>
            </div>
            <p className="mt-1 text-sm font-medium text-zinc-100 truncate">
              {activeSignal.title}
            </p>
          </div>
          <Link
            href={
              liveSignals && liveSignals.length >= 4
                ? `/dashboard/opportunities/${activeSignal.id}`
                : "/dashboard/discover"
            }
            className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            <span>Inspect</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        </motion.div>
      )}
    </div>
  );
}
