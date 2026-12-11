import React, { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Radar, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";

async function AdminGate({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/admin");
  }
  if (user.role !== "admin") {
    redirect("/dashboard?error=forbidden");
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] flex flex-col">
      <header className="sticky top-0 z-30 h-16 border-b border-white/[0.08] bg-[#111115]/90 backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#6366F1] to-[#06B6D4]">
            <Radar className="h-4 w-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <span>Admin Operations Console</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
                <ShieldCheck className="h-3 w-3" />
                Protected
              </span>
            </div>
            <div className="text-[11px] text-zinc-400">Signed in as {user.email}</div>
          </div>
        </div>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#18181B] px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/[0.06] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Workspace
        </Link>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#09090B] flex items-center justify-center text-sm text-zinc-400">
          Verifying administrator authorization...
        </div>
      }
    >
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
