import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { getDb, generateId } from "@/lib/db";
import { noteSchema } from "@/lib/validation/schemas";

export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = noteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid note" },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = generateId();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO opportunity_notes (id, user_id, opportunity_id, content, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, auth.user.id, parsed.data.opportunityId, parsed.data.content, now, now);

    return NextResponse.json(
      { note: { id, content: parsed.data.content, created_at: now } },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create note error:", err);
    return NextResponse.json({ error: "Failed to save note" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const noteId = request.nextUrl.searchParams.get("noteId");
  if (!noteId) {
    return NextResponse.json({ error: "noteId required" }, { status: 400 });
  }

  const db = getDb();
  db.prepare("DELETE FROM opportunity_notes WHERE id = ? AND user_id = ?").run(
    noteId,
    auth.user.id
  );
  return NextResponse.json({ ok: true });
}
