"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Loader2, Mail } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    message: string;
    emailConfigured: boolean;
    devResetUrl?: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send reset request");
        return;
      }
      setResult(data);
    } catch {
      setError("Network error while requesting password reset.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your account email to generate a secure password reset token."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        {result && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 text-xs text-emerald-200 space-y-2">
            <p>{result.message}</p>
            {!result.emailConfigured && (
              <p className="text-amber-300">
                Email delivery (`RESEND_API_KEY`) is not configured in this environment.
              </p>
            )}
            {result.devResetUrl && (
              <Link
                href={result.devResetUrl}
                className="inline-block font-medium text-cyan-300 underline"
              >
                Development Reset Link →
              </Link>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="email" className="text-xs font-medium text-zinc-300">
            Account email
          </label>
          <Input
            id="email"
            type="email"
            required
            placeholder="you@domain.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Sending...
            </>
          ) : (
            <>
              <Mail className="h-4 w-4" />
              Request Reset Link
            </>
          )}
        </Button>

        <p className="text-center text-xs text-zinc-400 pt-2">
          Remembered your password?{" "}
          <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">
            Back to Sign In
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
