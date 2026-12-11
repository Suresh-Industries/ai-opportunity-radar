import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { hashPassword, hashToken } from "@/lib/auth/crypto";
import { resetPasswordSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`auth:reset:${ip}`, 10, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  try {
    const body = await request.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reset payload" },
        { status: 400 }
      );
    }

    const db = getDb();
    const tokenHash = hashToken(parsed.data.token);
    const nowIso = new Date().toISOString();

    const record = db
      .prepare(
        `SELECT id, user_id, expires_at, used_at
         FROM password_reset_tokens
         WHERE token_hash = ?`
      )
      .get(tokenHash) as
      | { id: string; user_id: string; expires_at: string; used_at: string | null }
      | undefined;

    if (!record || record.used_at || record.expires_at < nowIso) {
      return NextResponse.json(
        { error: "Reset token is invalid or has expired." },
        { status: 400 }
      );
    }

    const newHash = hashPassword(parsed.data.password);
    db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(
      newHash,
      nowIso,
      record.user_id
    );
    db.prepare("UPDATE password_reset_tokens SET used_at = ? WHERE id = ?").run(nowIso, record.id);

    return NextResponse.json({
      message: "Password updated successfully. You can now sign in.",
    });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: "Unable to reset password" }, { status: 500 });
  }
}
