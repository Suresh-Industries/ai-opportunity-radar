import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

async function DashboardAuthGate({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const db = getDb();
  const row = db
    .prepare("SELECT COUNT(*) as cnt FROM notifications WHERE user_id = ? AND is_read = 0")
    .get(user.id) as { cnt: number };

  return (
    <DashboardShell user={user} unreadNotifications={row.cnt}>
      {children}
    </DashboardShell>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#09090B] flex items-center justify-center text-sm text-zinc-400">
          Loading workspace...
        </div>
      }
    >
      <DashboardAuthGate>{children}</DashboardAuthGate>
    </Suspense>
  );
}
