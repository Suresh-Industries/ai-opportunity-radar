import { getDb } from "@/lib/db";
import { callConfiguredLlm, extractJsonObject, getAiConfigStatus } from "./provider";

export interface OpportunityAiAnalysis {
  classification: string;
  summary: string;
  eligibility: string[];
  skillsRequired: string[];
  deadlineInterpretation: string;
  score: number;
  scoreBreakdown: {
    userRelevance: number;
    quality: number;
    sourceReliability: number;
    urgency: number;
    potentialValue: number;
  };
  scoreExplanation: string;
  recommendedNextAction: string;
  disclaimer: string;
  analyzedAt: string;
  provider: string;
  model: string;
}

export async function analyzeOpportunityWithAi(
  opportunityId: string,
  userProfileContext?: {
    educationLevel?: string;
    experienceLevel?: string;
    skills?: string[];
    interests?: string[];
  }
): Promise<
  | { status: "completed"; analysis: OpportunityAiAnalysis }
  | { status: "unconfigured"; message: string }
  | { status: "error"; message: string }
> {
  const config = getAiConfigStatus();
  if (!config.configured) {
    return { status: "unconfigured", message: config.message };
  }

  const db = getDb();
  const opp = db
    .prepare(
      `SELECT id, title, description, category_slug, organization, location, deadline, published_at, source_url
       FROM opportunities WHERE id = ?`
    )
    .get(opportunityId) as
    | {
        id: string;
        title: string;
        description: string;
        category_slug: string;
        organization: string;
        location: string;
        deadline: string | null;
        published_at: string | null;
        source_url: string;
      }
    | undefined;

  if (!opp) {
    return { status: "error", message: "Opportunity not found." };
  }

  const systemPrompt = `You are an objective opportunity intelligence analyst.
Return ONLY valid JSON with this exact shape:
{
  "classification": "string",
  "summary": "2-3 concise sentences",
  "eligibility": ["string"],
  "skillsRequired": ["string"],
  "deadlineInterpretation": "string",
  "score": 0-100 integer,
  "scoreBreakdown": {
    "userRelevance": 0-100 integer,
    "quality": 0-100 integer,
    "sourceReliability": 0-100 integer,
    "urgency": 0-100 integer,
    "potentialValue": 0-100 integer
  },
  "scoreExplanation": "clear reasoning based only on provided facts",
  "recommendedNextAction": "specific actionable next step"
}
Never invent dates, URLs, or facts not present in the source text. Never claim any score guarantees success, funding, or financial returns.`;

  const userPrompt = JSON.stringify({
    opportunity: {
      title: opp.title,
      category: opp.category_slug,
      organization: opp.organization,
      location: opp.location,
      deadline: opp.deadline || "Not explicitly specified",
      publishedAt: opp.published_at || "Unknown",
      sourceUrl: opp.source_url,
      description: opp.description.slice(0, 3200),
    },
    userProfile: userProfileContext || { note: "General user evaluation" },
  });

  const llm = await callConfiguredLlm({ systemPrompt, userPrompt, maxTokens: 1000 });
  if (!llm.ok) {
    db.prepare(`UPDATE opportunities SET ai_status = ?, updated_at = ? WHERE id = ?`).run(
      llm.unconfigured ? "unconfigured" : "failed",
      new Date().toISOString(),
      opportunityId
    );
    return {
      status: llm.unconfigured ? "unconfigured" : "error",
      message: llm.error,
    };
  }

  const parsed = extractJsonObject<Omit<OpportunityAiAnalysis, "disclaimer" | "analyzedAt" | "provider" | "model">>(
    llm.text
  );
  if (!parsed || typeof parsed.score !== "number") {
    db.prepare(`UPDATE opportunities SET ai_status = 'failed', updated_at = ? WHERE id = ?`).run(
      new Date().toISOString(),
      opportunityId
    );
    return { status: "error", message: "AI provider returned unparseable structured output." };
  }

  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const analysis: OpportunityAiAnalysis = {
    classification: String(parsed.classification || opp.category_slug),
    summary: String(parsed.summary || ""),
    eligibility: Array.isArray(parsed.eligibility) ? parsed.eligibility.slice(0, 8).map(String) : [],
    skillsRequired: Array.isArray(parsed.skillsRequired)
      ? parsed.skillsRequired.slice(0, 10).map(String)
      : [],
    deadlineInterpretation: String(parsed.deadlineInterpretation || "Check official listing"),
    score: clamp(parsed.score),
    scoreBreakdown: {
      userRelevance: clamp(parsed.scoreBreakdown?.userRelevance ?? parsed.score),
      quality: clamp(parsed.scoreBreakdown?.quality ?? parsed.score),
      sourceReliability: clamp(parsed.scoreBreakdown?.sourceReliability ?? 75),
      urgency: clamp(parsed.scoreBreakdown?.urgency ?? 50),
      potentialValue: clamp(parsed.scoreBreakdown?.potentialValue ?? 70),
    },
    scoreExplanation: String(parsed.scoreExplanation || ""),
    recommendedNextAction: String(parsed.recommendedNextAction || "Review official source listing."),
    disclaimer:
      "Analytical score only. Does not guarantee admission, selection, funding, or financial returns.",
    analyzedAt: new Date().toISOString(),
    provider: llm.provider,
    model: llm.model,
  };

  db.prepare(
    `UPDATE opportunities
     SET ai_status = 'completed',
         ai_score = ?,
         ai_score_breakdown = ?,
         ai_summary = ?,
         ai_analysis = ?,
         eligibility = CASE WHEN ? != '[]' THEN ? ELSE eligibility END,
         skills_required = CASE WHEN ? != '[]' THEN ? ELSE skills_required END,
         updated_at = ?
     WHERE id = ?`
  ).run(
    analysis.score,
    JSON.stringify(analysis.scoreBreakdown),
    analysis.summary,
    JSON.stringify(analysis),
    JSON.stringify(analysis.eligibility),
    JSON.stringify(analysis.eligibility),
    JSON.stringify(analysis.skillsRequired),
    JSON.stringify(analysis.skillsRequired),
    analysis.analyzedAt,
    opportunityId
  );

  return { status: "completed", analysis };
}

export async function analyzeMarketGapWithAi(reportId: string): Promise<
  | { status: "completed"; reportId: string }
  | { status: "unconfigured"; message: string }
  | { status: "error"; message: string }
> {
  const config = getAiConfigStatus();
  if (!config.configured) {
    return { status: "unconfigured", message: config.message };
  }

  const db = getDb();
  const report = db
    .prepare(
      `SELECT id, title, problem, target_audience, verified_evidence, source_urls
       FROM market_gap_reports WHERE id = ?`
    )
    .get(reportId) as
    | {
        id: string;
        title: string;
        problem: string;
        target_audience: string;
        verified_evidence: string;
        source_urls: string;
      }
    | undefined;

  if (!report) {
    return { status: "error", message: "Market gap report not found." };
  }

  const systemPrompt = `You are a product & market intelligence researcher.
Strictly distinguish verified source evidence from AI-generated hypotheses.
Return ONLY valid JSON:
{
  "existingSolutions": ["string"],
  "identifiedLimitations": ["string"],
  "potentialSolution": "string",
  "businessOpportunity": "string",
  "aiHypothesis": "Explicitly labeled AI hypothesis that requires direct customer validation",
  "confidenceLevel": "low" | "medium" | "high"
}`;

  const userPrompt = JSON.stringify({
    title: report.title,
    problem: report.problem,
    targetAudience: report.target_audience,
    verifiedEvidence: JSON.parse(report.verified_evidence || "[]"),
    sourceUrls: JSON.parse(report.source_urls || "[]"),
  });

  const llm = await callConfiguredLlm({ systemPrompt, userPrompt, maxTokens: 900 });
  if (!llm.ok) {
    return {
      status: llm.unconfigured ? "unconfigured" : "error",
      message: llm.error,
    };
  }

  const parsed = extractJsonObject<{
    existingSolutions?: string[];
    identifiedLimitations?: string[];
    potentialSolution?: string;
    businessOpportunity?: string;
    aiHypothesis?: string;
    confidenceLevel?: "low" | "medium" | "high";
  }>(llm.text);

  if (!parsed) {
    return { status: "error", message: "Unable to parse AI market gap synthesis." };
  }

  const confidence =
    parsed.confidenceLevel === "high" || parsed.confidenceLevel === "low"
      ? parsed.confidenceLevel
      : "medium";

  db.prepare(
    `UPDATE market_gap_reports
     SET existing_solutions = ?,
         identified_limitations = ?,
         potential_solution = ?,
         business_opportunity = ?,
         ai_hypothesis = ?,
         confidence_level = ?,
         ai_generated = 1,
         updated_at = ?
     WHERE id = ?`
  ).run(
    JSON.stringify(parsed.existingSolutions || []),
    JSON.stringify(parsed.identifiedLimitations || []),
    parsed.potentialSolution || null,
    parsed.businessOpportunity || null,
    parsed.aiHypothesis || null,
    confidence,
    new Date().toISOString(),
    reportId
  );

  return { status: "completed", reportId };
}
