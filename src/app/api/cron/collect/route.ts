import { NextRequest, NextResponse } from "next/server";
import { runCollection } from "@/lib/discovery/collector";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization");

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized cron invocation" }, { status: 401 });
  }

  const result = await runCollection({ triggeredBy: "scheduler" });
  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  return GET(request);
}
