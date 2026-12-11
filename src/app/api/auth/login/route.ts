import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/crypto";
import { setSessionCookie } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`auth:login:${ip}`, 20, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const db = getDb();
    const user = db
      .prepare(
        `SELECT id, email, password_hash, full_name, role, avatar_url, is_active, email_verified, created_at
         FROM users WHERE email = ?`
      )
      .get(email) as
      | {
          id: string;
          email: string;
          password_hash: string;
          full_name: string;
          role: "user" | "admin";
          avatar_url: string | null;
          is_active: number;
          email_verified: number;
          created_at: string;
        }
      | undefined;

    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (user.is_active !== 1) {
      return NextResponse.json(
        { error: "Your account has been suspended. Contact an administrator." },
        { status: 403 }
      );
    }

    await setSessionCookie({ id: user.id, email: user.email, role: user.role });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
        avatarUrl: user.avatar_url,
        isActive: true,
        emailVerified: user.email_verified === 1,
        createdAt: user.created_at,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Unable to sign in" }, { status: 500 });
  }
}
