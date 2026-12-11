import React from "react";
import Link from "next/link";
import { Radar, ArrowLeft } from "lucide-react";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] flex flex-col justify-between bg-radar-grid relative overflow-hidden">
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[620px] -translate-x-1/2 rounded-full opacity-20 blur-[120px]"
        style={{
          background:
            "radial-gradient(circle, rgba(99,102,241,0.75) 0%, rgba(6,182,212,0.4) 60%, transparent 100%)",
        }}
      />

      <header className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 py-5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#6366F1] to-[#06B6D4]">
            <Radar className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-semibold text-white">AI Opportunity Radar</span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to home
        </Link>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#111115]/95 p-7 sm:p-8 shadow-2xl backdrop-blur-xl">
          <div className="mb-6 space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-white">{title}</h1>
            <p className="text-sm text-zinc-400">{subtitle}</p>
          </div>
          {children}
        </div>
      </main>

      <footer className="relative z-10 py-5 text-center text-xs text-zinc-500">
        Protected by HTTP-only signed sessions &amp; server-side access controls.
      </footer>
    </div>
  );
}
