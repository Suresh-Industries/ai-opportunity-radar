"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Award,
  Bell,
  Bookmark,
  BriefcaseBusiness,
  ClipboardCheck,
  Compass,
  GraduationCap,
  Laptop,
  LayoutDashboard,
  LogOut,
  Menu,
  Radar,
  Rocket,
  Settings,
  ShieldCheck,
  Target,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AuthUser } from "@/lib/auth/session";

interface NavItem {
  label: string;
  href: string;
  matchPath: string;
  matchCategory?: string;
  icon: React.ReactNode;
  badge?: number;
}

export function DashboardShell({
  user,
  unreadNotifications,
  children,
}: {
  user: AuthUser;
  unreadNotifications: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const currentCategory = searchParams.get("category");

  const navItems: NavItem[] = [
    {
      label: "Overview",
      href: "/dashboard",
      matchPath: "/dashboard",
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      label: "Discover",
      href: "/dashboard/discover",
      matchPath: "/dashboard/discover",
      icon: <Compass className="h-4 w-4" />,
    },
    {
      label: "Business Opportunities",
      href: "/dashboard/discover?category=business-opportunities",
      matchPath: "/dashboard/discover",
      matchCategory: "business-opportunities",
      icon: <BriefcaseBusiness className="h-4 w-4" />,
    },
    {
      label: "Scholarships",
      href: "/dashboard/discover?category=scholarships",
      matchPath: "/dashboard/discover",
      matchCategory: "scholarships",
      icon: <GraduationCap className="h-4 w-4" />,
    },
    {
      label: "Jobs & Internships",
      href: "/dashboard/discover?category=jobs-internships",
      matchPath: "/dashboard/discover",
      matchCategory: "jobs-internships",
      icon: <Laptop className="h-4 w-4" />,
    },
    {
      label: "Startup Ideas",
      href: "/dashboard/discover?category=startup-ideas",
      matchPath: "/dashboard/discover",
      matchCategory: "startup-ideas",
      icon: <Rocket className="h-4 w-4" />,
    },
    {
      label: "Grants & Competitions",
      href: "/dashboard/discover?category=grants-competitions",
      matchPath: "/dashboard/discover",
      matchCategory: "grants-competitions",
      icon: <Award className="h-4 w-4" />,
    },
    {
      label: "Market Gaps",
      href: "/dashboard/market-gaps",
      matchPath: "/dashboard/market-gaps",
      icon: <Target className="h-4 w-4" />,
    },
    {
      label: "Saved Opportunities",
      href: "/dashboard/saved",
      matchPath: "/dashboard/saved",
      icon: <Bookmark className="h-4 w-4" />,
    },
    {
      label: "My Applications",
      href: "/dashboard/applications",
      matchPath: "/dashboard/applications",
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
    {
      label: "Notifications",
      href: "/dashboard/notifications",
      matchPath: "/dashboard/notifications",
      icon: <Bell className="h-4 w-4" />,
      badge: unreadNotifications,
    },
    {
      label: "Settings",
      href: "/dashboard/settings",
      matchPath: "/dashboard/settings",
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  function isActive(item: NavItem) {
    if (item.matchPath === "/dashboard") {
      return pathname === "/dashboard";
    }
    if (item.matchPath === "/dashboard/discover") {
      if (pathname !== "/dashboard/discover") return false;
      if (item.matchCategory) return currentCategory === item.matchCategory;
      return !currentCategory || currentCategory === "all";
    }
    return pathname.startsWith(item.matchPath);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#111115] border-r border-white/[0.07]">
      <div className="p-4 space-y-6 overflow-y-auto">
        <Link href="/" className="flex items-center gap-2.5 px-2 py-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#6366F1] to-[#06B6D4]">
            <Radar className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">AI Opportunity Radar</div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              Intelligence Suite
            </div>
          </div>
        </Link>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors",
                  active
                    ? "bg-[#6366F1]/15 text-white border border-[#6366F1]/30"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] border border-transparent"
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className={active ? "text-indigo-400" : "text-zinc-500"}>{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span className="rounded-full bg-[#6366F1] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}

          {user.role === "admin" && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className={cn(
                "mt-3 flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium border transition-colors",
                pathname.startsWith("/admin")
                  ? "bg-cyan-500/15 text-cyan-200 border-cyan-500/30"
                  : "text-cyan-400/90 hover:bg-cyan-500/10 border-cyan-500/20"
              )}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin Console</span>
            </Link>
          )}
        </nav>
      </div>

      <div className="border-t border-white/[0.07] p-4 space-y-3">
        <div className="flex items-center gap-3 px-1">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 border border-indigo-500/30 text-xs font-semibold text-indigo-300">
            {user.fullName
              .split(" ")
              .map((p) => p[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-white truncate">{user.fullName}</div>
            <div className="text-[11px] text-zinc-500 truncate">{user.email}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] px-3 py-2 text-xs font-medium text-zinc-300 transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{sidebarContent}</div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="relative z-10 m-3 h-10 w-10 rounded-full bg-[#18181B] border border-white/10 flex items-center justify-center text-zinc-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 border-b border-white/[0.07] bg-[#09090B]/85 backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#18181B] text-zinc-300"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-xs font-mono uppercase tracking-wider text-zinc-400 truncate">
              AI Opportunity Radar / Workspace
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard/notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-[#111115] text-zinc-300 hover:text-white transition-colors"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-4 rounded-full bg-[#6366F1] px-1 text-[10px] font-semibold text-white flex items-center justify-center">
                  {unreadNotifications}
                </span>
              )}
            </Link>
            <Link
              href="/dashboard/settings"
              className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#111115] px-3 py-1.5 text-xs text-zinc-300 hover:text-white transition-colors"
            >
              <span>Preferences</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
