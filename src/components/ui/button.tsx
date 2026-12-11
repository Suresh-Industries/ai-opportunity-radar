import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "outline" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-[#6366F1] text-white hover:bg-[#5558E6] shadow-[0_0_24px_-6px_rgba(99,102,241,0.6)] border border-indigo-400/30",
      secondary:
        "bg-zinc-800/90 text-zinc-100 hover:bg-zinc-700/90 border border-white/10",
      outline:
        "bg-transparent text-zinc-200 hover:bg-white/[0.05] border border-white/15",
      ghost: "bg-transparent text-zinc-300 hover:text-white hover:bg-white/[0.06]",
      danger:
        "bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border border-rose-500/30",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3 text-xs rounded-lg",
      md: "h-10 px-4 text-sm rounded-xl",
      lg: "h-11 px-6 text-sm rounded-xl",
      icon: "h-9 w-9 rounded-lg p-0",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
