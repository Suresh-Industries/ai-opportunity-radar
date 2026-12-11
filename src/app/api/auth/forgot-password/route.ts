import { NextRequest, NextResponse } from "next/server";
import { getDb, generateId } from "@/lib/db";
import { generateSecureToken, hashToken } from "@/lib/auth/crypto";
import { forgotPasswordSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`auth:forgot:${ip}`, 5, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  try {
    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email" },
        { status: 400 }
      );
    }

    const db = getDb();
    const user = db
      .prepare("SELECT id, email, full_name FROM users WHERE email = ? AND is_active = 1")
      .get(parsed.data.email) as { id: string; email: string; full_name: string } | undefined;

    let emailDispatched = false;
    let emailConfigMissing = false;
    let devResetUrl: string | undefined;

    if (user) {
      const rawToken = generateSecureToken(24);
      const tokenHash = hashToken(rawToken);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();

      db.prepare(
        `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(generateId(), user.id, tokenHash, expiresAt, now.toISOString());

      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const resetUrl = `${appUrl}/reset-password?token=${rawToken}`;

      const resendKey = process.env.RESEND_API_KEY?.trim();
      if (resendKey) {
        try {
          const emailRes = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${resendKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: process.env.EMAIL_FROM || "AI Opportunity Radar <onboarding@resend.dev>",
              to: [user.email],
              subject: "Reset your AI Opportunity Radar password",
              html: `<p>Hello ${user.full_name},</p><p>Click the link below to reset your password (expires in 1 hour):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
            }),
          });
          emailDispatched = emailRes.ok;
        } catch (emailErr) {
          console.error("Failed to send password reset email:", emailErr);
        }
      } else {
        emailConfigMissing = true;
        if (process.env.NODE_ENV !== "production") {
          devResetUrl = `/reset-password?token=${rawToken}`;
        }
      }
    }

    return NextResponse.json({
      message:
        "If an active account matches that email, password reset instructions have been generated.",
      emailDispatched,
      emailConfigured: !emailConfigMissing,
      ...(devResetUrl ? { devResetUrl } : {}),
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "Unable to process password reset request" }, { status: 500 });
  }
}
