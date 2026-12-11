import { NextRequest, NextResponse } from "next/server";
import { getDb, generateId } from "@/lib/db";
import { hashPassword } from "@/lib/auth/crypto";
import { setSessionCookie } from "@/lib/auth/session";
import { registerSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`auth:register:${ip}`, 10, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details" },
        { status: 400 }
      );
    }

    const { fullName, email, password } = parsed.data;
    const db = getDb();

    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email) as
      | { id: string }
      | undefined;
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const userId = generateId();
    const passwordHash = hashPassword(password);

    db.prepare(
      `INSERT INTO users (id, email, password_hash, full_name, role, is_active, email_verified, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'user', 1, 0, ?, ?)`
    ).run(userId, email, passwordHash, fullName, now, now);

    db.prepare(
      `INSERT INTO user_preferences (id, user_id, preferred_categories, updated_at)
       VALUES (?, ?, ?, ?)`
    ).run(
      generateId(),
      userId,
      JSON.stringify(["jobs-internships", "scholarships", "startup-ideas", "grants-competitions"]),
      now
    );

    db.prepare(
      `INSERT INTO notifications (id, user_id, type, title, message, action_url, is_read, email_sent, created_at)
       VALUES (?, ?, 'system', ?, ?, ?, 0, 0, ?)`
    ).run(
      generateId(),
      userId,
      "Welcome to AI Opportunity Radar",
      "Configure your skills and interests in Settings to unlock personalized match scores across live opportunities.",
      "/dashboard/settings",
      now
    );

    await setSessionCookie({ id: userId, email, role: "user" });

    return NextResponse.json(
      {
        user: {
          id: userId,
          email,
          fullName,
          role: "user",
          avatarUrl: null,
          isActive: true,
          emailVerified: false,
          createdAt: now,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Registration error:", err);
    return NextResponse.json({ error: "Unable to create account" }, { status: 500 });
  }
}
