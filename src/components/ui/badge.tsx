import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "accent" | "cyan" | "success" | "warning" | "outline";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default: "bg-zinc-800/90 text-zinc-300 border-white/10",
    accent: "bg-[#6366F1]/15 text-indigo-300 border-[#6366F1]/30",
    cyan: "bg-[#06B6D4]/15 text-cyan-300 border-[#06B6D4]/30",
    success: "bg-[#22C55E]/15 text-emerald-300 border-[#22C55E]/30",
    warning: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    outline: "bg-transparent text-zinc-300 border-white/15",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
