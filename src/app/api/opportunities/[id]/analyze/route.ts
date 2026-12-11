import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { analyzeOpportunityWithAi } from "@/lib/ai/analyzer";
import { getUserPreferences } from "@/lib/db/queries";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const ip = getClientIp(request);
  const rl = checkRateLimit(`ai:analyze:${auth.user.id}:${ip}`, 15, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  const { id } = await context.params;
  const prefs = getUserPreferences(auth.user.id);

  const result = await analyzeOpportunityWithAi(
    id,
    prefs
      ? {
          educationLevel: prefs.educationLevel,
          experienceLevel: prefs.experienceLevel,
          skills: prefs.skills,
          interests: prefs.interests,
        }
      : undefined
  );

  if (result.status === "unconfigured") {
    return NextResponse.json(
      { status: "unconfigured", error: result.message },
      { status: 503 }
    );
  }
  if (result.status === "error") {
    return NextResponse.json({ status: "error", error: result.message }, { status: 400 });
  }

  return NextResponse.json(result);
}
