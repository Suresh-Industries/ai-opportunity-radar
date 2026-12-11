import { NextRequest, NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { adminUserUpdateSchema } from "@/lib/validation/schemas";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const db = getDb();
  const users = db
    .prepare(
      `SELECT id, email, full_name, role, is_active, email_verified, created_at
       FROM users ORDER BY created_at DESC LIMIT 100`
    )
    .all();

  return NextResponse.json({ users });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const userId = typeof body?.userId === "string" ? body.userId : "";
    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const parsed = adminUserUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }

    if (userId === auth.user.id && parsed.data.role === "user") {
      return NextResponse.json(
        { error: "Cannot demote your own administrator account." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db.prepare("SELECT role, is_active FROM users WHERE id = ?").get(userId) as
      | { role: string; is_active: number }
      | undefined;
    if (!existing) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const nextRole = parsed.data.role ?? existing.role;
    const nextActive =
      typeof parsed.data.isActive === "boolean" ? (parsed.data.isActive ? 1 : 0) : existing.is_active;

    db.prepare("UPDATE users SET role = ?, is_active = ?, updated_at = ? WHERE id = ?").run(
      nextRole,
      nextActive,
      new Date().toISOString(),
      userId
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/admin/users error:", err);
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 });
  }
}
