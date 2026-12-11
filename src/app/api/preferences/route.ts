import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { getDb, generateId } from "@/lib/db";
import { getUserPreferences } from "@/lib/db/queries";
import { preferencesSchema } from "@/lib/validation/schemas";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const preferences = getUserPreferences(auth.user.id);
  return NextResponse.json({ preferences });
}

export async function PUT(request: NextRequest) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = preferencesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid preferences payload" },
        { status: 400 }
      );
    }

    const p = parsed.data;
    const now = new Date().toISOString();
    const db = getDb();

    db.prepare(
      `INSERT INTO user_preferences (
        id, user_id, education_level, experience_level, skills, interests,
        preferred_categories, preferred_locations, job_preferences, scholarship_preferences,
        notification_settings, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        education_level = excluded.education_level,
        experience_level = excluded.experience_level,
        skills = excluded.skills,
        interests = excluded.interests,
        preferred_categories = excluded.preferred_categories,
        preferred_locations = excluded.preferred_locations,
        job_preferences = excluded.job_preferences,
        scholarship_preferences = excluded.scholarship_preferences,
        notification_settings = excluded.notification_settings,
        updated_at = excluded.updated_at`
    ).run(
      generateId(),
      auth.user.id,
      p.educationLevel,
      p.experienceLevel,
      JSON.stringify(p.skills),
      JSON.stringify(p.interests),
      JSON.stringify(p.preferredCategories),
      JSON.stringify(p.preferredLocations),
      JSON.stringify(p.jobPreferences),
      JSON.stringify(p.scholarshipPreferences),
      JSON.stringify(p.notificationSettings),
      now
    );

    return NextResponse.json({ preferences: p });
  } catch (err) {
    console.error("Update preferences error:", err);
    return NextResponse.json({ error: "Unable to save preferences" }, { status: 500 });
  }
}
