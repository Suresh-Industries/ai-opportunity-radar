import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "h-10 w-full rounded-xl bg-[#111115] border border-white/10 px-3.5 text-sm text-[#FAFAFA] placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#6366F1]/70 focus:border-[#6366F1] transition-colors",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";
