import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { requireApiUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { profileUpdateSchema } from "@/lib/validation/schemas";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({ user });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile update" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const avatarUrl = parsed.data.avatarUrl ? parsed.data.avatarUrl : null;
    const db = getDb();
    db.prepare(`UPDATE users SET full_name = ?, avatar_url = ?, updated_at = ? WHERE id = ?`).run(
      parsed.data.fullName,
      avatarUrl,
      now,
      auth.user.id
    );

    return NextResponse.json({
      user: {
        ...auth.user,
        fullName: parsed.data.fullName,
        avatarUrl,
      },
    });
  } catch (err) {
    console.error("Profile update error:", err);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
