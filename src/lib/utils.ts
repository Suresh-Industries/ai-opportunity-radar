import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "Rolling / Not specified";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "Not specified";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatRelativeTime(dateStr: string | null | undefined): string {
  if (!dateStr) return "Recently";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "Recently";
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return formatDate(dateStr);
}

export const CATEGORY_META: Record<
  string,
  { label: string; color: string; badgeClass: string }
> = {
  "business-opportunities": {
    label: "Business Opportunities",
    color: "#6366F1",
    badgeClass: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  },
  scholarships: {
    label: "Scholarships",
    color: "#06B6D4",
    badgeClass: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  },
  "jobs-internships": {
    label: "Jobs & Internships",
    color: "#22C55E",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  "startup-ideas": {
    label: "Startup Ideas",
    color: "#A855F7",
    badgeClass: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  },
  "market-gaps": {
    label: "Market Gaps",
    color: "#F59E0B",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  "grants-competitions": {
    label: "Grants & Competitions",
    color: "#EC4899",
    badgeClass: "bg-pink-500/15 text-pink-300 border-pink-500/30",
  },
};

export function getCategoryMeta(slug: string) {
  return (
    CATEGORY_META[slug] || {
      label: slug.replace(/-/g, " "),
      color: "#6366F1",
      badgeClass: "bg-zinc-800 text-zinc-300 border-zinc-700",
    }
  );
}
