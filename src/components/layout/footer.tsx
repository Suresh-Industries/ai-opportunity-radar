import Link from "next/link";
import { Radar } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#09090B]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#6366F1] to-[#06B6D4]">
                <Radar className="h-4 w-4 text-white" />
              </div>
              <span className="font-semibold text-white">AI Opportunity Radar</span>
            </div>
            <p className="text-sm text-zinc-400 max-w-md leading-relaxed">
              Discover Opportunities Before Everyone Else. Built on verified public sources,
              respectful scheduled collection, and transparent AI-assisted analysis.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-3">
              Platform
            </h3>
            <ul className="space-y-2 text-sm text-zinc-400">
              <li>
                <Link href="/dashboard/discover" className="hover:text-white transition-colors">
                  Explore Opportunities
                </Link>
              </li>
              <li>
                <Link href="/dashboard/market-gaps" className="hover:text-white transition-colors">
                  Market Gap Intelligence
                </Link>
              </li>
              <li>
                <Link href="/dashboard/applications" className="hover:text-white transition-colors">
                  Application Tracker
                </Link>
              </li>
              <li>
                <Link href="/dashboard/settings" className="hover:text-white transition-colors">
                  Matching Preferences
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-3">
              Account
            </h3>
            <ul className="space-y-2 text-sm text-zinc-400">
              <li>
                <Link href="/register" className="hover:text-white transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/forgot-password" className="hover:text-white transition-colors">
                  Reset Password
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-white transition-colors">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} AI Opportunity Radar. All source links remain attributed to original publishers.</p>
          <p>Analytical scores assist discovery and do not guarantee funding, admission, or returns.</p>
        </div>
      </div>
    </footer>
  );
}
