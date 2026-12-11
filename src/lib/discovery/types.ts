export type CategorySlug =
  | "business-opportunities"
  | "scholarships"
  | "jobs-internships"
  | "startup-ideas"
  | "market-gaps"
  | "grants-competitions";

export interface SourceRecord {
  id: string;
  name: string;
  slug: string;
  source_type: "api" | "rss" | "atom" | "web";
  category_slug: CategorySlug;
  endpoint_url: string;
  rate_limit_rpm: number;
  respects_robots: number;
  is_enabled: number;
  config: string;
  last_collected_at: string | null;
  next_scheduled_at: string | null;
  last_status: string | null;
  last_error: string | null;
}

export interface NormalizedOpportunity {
  externalId: string | null;
  title: string;
  description: string;
  summary: string;
  categorySlug: CategorySlug;
  organization: string;
  location: string;
  isRemote: boolean;
  eligibility: string[];
  skillsRequired: string[];
  deadline: string | null;
  publishedAt: string | null;
  sourceUrl: string;
  compensationOrValue: string | null;
  metadata: Record<string, unknown>;
}

export interface MarketGapSeed {
  title: string;
  problem: string;
  targetAudience: string;
  verifiedEvidence: Array<{ quote: string; sourceUrl: string; author?: string; publishedAt?: string }>;
  sourceUrls: string[];
}

export interface ConnectorResult {
  opportunities: NormalizedOpportunity[];
  marketGaps: MarketGapSeed[];
}

export interface CollectionRunResult {
  jobId: string;
  status: "completed" | "partial" | "failed";
  sourcesProcessed: number;
  itemsFetched: number;
  itemsCreated: number;
  itemsDuplicates: number;
  marketGapsCreated: number;
  notificationsCreated: number;
  errors: Array<{ sourceSlug: string; error: string }>;
}
