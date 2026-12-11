import { XMLParser } from "fast-xml-parser";
import { fetchWithRetry, isUrlAllowedByRobots } from "./robots";
import {
  createSummary,
  extractEligibility,
  extractSkills,
  inferCategoryFromText,
  parseIsoDate,
  stripHtml,
} from "./normalizer";
import {
  CategorySlug,
  ConnectorResult,
  MarketGapSeed,
  NormalizedOpportunity,
  SourceRecord,
} from "./types";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
});

function parseConfig(raw: string): { kind?: string; limit?: number } {
  try {
    return JSON.parse(raw || "{}") as { kind?: string; limit?: number };
  } catch {
    return {};
  }
}

export async function runSourceConnector(source: SourceRecord): Promise<ConnectorResult> {
  if (source.respects_robots) {
    const allowed = await isUrlAllowedByRobots(source.endpoint_url);
    if (!allowed) {
      throw new Error(`Blocked by robots.txt policy for ${source.endpoint_url}`);
    }
  }

  const cfg = parseConfig(source.config);
  const kind = cfg.kind || source.source_type;
  const limit = Math.min(Math.max(cfg.limit ?? 15, 1), 30);

  switch (kind) {
    case "remotive":
      return collectRemotive(source.endpoint_url, limit);
    case "arbeitnow":
      return collectArbeitnow(source.endpoint_url, limit);
    case "grants_gov":
      return collectGrantsGov(source.endpoint_url, limit);
    case "hn_algolia":
      return collectHackerNewsShow(source.endpoint_url, limit);
    case "hn_market_gaps":
      return collectHackerNewsMarketGaps(source.endpoint_url, limit);
    case "devto":
      return collectDevTo(source.endpoint_url, limit);
    case "rss":
    case "atom":
    default:
      return collectRssOrAtom(source.endpoint_url, source.category_slug, source.name, limit);
  }
}

async function collectRemotive(url: string, limit: number): Promise<ConnectorResult> {
  const res = await fetchWithRetry(url);
  const json = (await res.json()) as {
    jobs?: Array<{
      id: number;
      url: string;
      title: string;
      company_name: string;
      category?: string;
      tags?: string[];
      job_type?: string;
      publication_date?: string;
      candidate_required_location?: string;
      salary?: string;
      description?: string;
    }>;
  };

  const jobs = (json.jobs || []).slice(0, limit);
  const opportunities: NormalizedOpportunity[] = [];

  for (const job of jobs) {
    if (!job.title || !job.url) continue;
    const cleanDesc = stripHtml(job.description || "") || `${job.title} at ${job.company_name}`;
    const fullText = `${job.title} ${cleanDesc} ${(job.tags || []).join(" ")}`;
    opportunities.push({
      externalId: String(job.id),
      title: job.title.trim(),
      description: cleanDesc.slice(0, 4000),
      summary: createSummary(cleanDesc),
      categorySlug: "jobs-internships",
      organization: job.company_name?.trim() || "Remote Employer",
      location: job.candidate_required_location?.trim() || "Remote",
      isRemote: true,
      eligibility: extractEligibility(`${fullText} remote`),
      skillsRequired: extractSkills(fullText, job.tags || []),
      deadline: null,
      publishedAt: parseIsoDate(job.publication_date),
      sourceUrl: job.url,
      compensationOrValue: job.salary?.trim() || null,
      metadata: {
        jobType: job.job_type || "full_time",
        remotiveCategory: job.category || null,
      },
    });
  }

  return { opportunities, marketGaps: [] };
}

async function collectArbeitnow(url: string, limit: number): Promise<ConnectorResult> {
  const res = await fetchWithRetry(url);
  const json = (await res.json()) as {
    data?: Array<{
      slug: string;
      company_name: string;
      title: string;
      description: string;
      remote: boolean;
      url: string;
      tags?: string[];
      job_types?: string[];
      location?: string;
      created_at?: number;
    }>;
  };

  const items = (json.data || []).slice(0, limit);
  const opportunities: NormalizedOpportunity[] = [];

  for (const item of items) {
    if (!item.title || !item.url) continue;
    const cleanDesc = stripHtml(item.description || "") || `${item.title} at ${item.company_name}`;
    const fullText = `${item.title} ${cleanDesc} ${(item.tags || []).join(" ")}`;
    const publishedAt =
      typeof item.created_at === "number" ? new Date(item.created_at * 1000).toISOString() : null;

    opportunities.push({
      externalId: item.slug || null,
      title: item.title.trim(),
      description: cleanDesc.slice(0, 4000),
      summary: createSummary(cleanDesc),
      categorySlug: "jobs-internships",
      organization: item.company_name?.trim() || "Employer",
      location: item.location?.trim() || (item.remote ? "Remote" : "Europe / Global"),
      isRemote: Boolean(item.remote),
      eligibility: extractEligibility(`${fullText} ${item.remote ? "remote" : ""}`),
      skillsRequired: extractSkills(fullText, item.tags || []),
      deadline: null,
      publishedAt,
      sourceUrl: item.url,
      compensationOrValue: null,
      metadata: {
        jobTypes: item.job_types || [],
      },
    });
  }

  return { opportunities, marketGaps: [] };
}

async function collectGrantsGov(url: string, limit: number): Promise<ConnectorResult> {
  const res = await fetchWithRetry(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rows: limit, oppStatuses: "posted" }),
  });

  const json = (await res.json()) as {
    data?: {
      oppHits?: Array<{
        id: string;
        number?: string;
        title?: string;
        agency?: string;
        agencyCode?: string;
        openDate?: string;
        closeDate?: string;
        oppStatus?: string;
        docType?: string;
        cfdaList?: string[];
      }>;
    };
  };

  const hits = json.data?.oppHits || [];
  const opportunities: NormalizedOpportunity[] = [];

  for (const hit of hits) {
    if (!hit.id || !hit.title) continue;
    const agency = hit.agency?.trim() || hit.agencyCode || "U.S. Federal Agency";
    const oppNumber = hit.number ? `Opportunity Number: ${hit.number}. ` : "";
    const cfda = hit.cfdaList?.length ? `CFDA Programs: ${hit.cfdaList.slice(0, 5).join(", ")}.` : "";
    const desc = `${hit.title} — Issued by ${agency}. ${oppNumber}Status: ${hit.oppStatus || "posted"}. ${cfda}`.trim();

    opportunities.push({
      externalId: String(hit.id),
      title: hit.title.trim(),
      description: desc,
      summary: createSummary(desc),
      categorySlug: "grants-competitions",
      organization: agency,
      location: "United States (Federal Grant)",
      isRemote: false,
      eligibility: extractEligibility(`${desc} nonprofit university small business`),
      skillsRequired: extractSkills(desc, ["Grant Writing", "Research"]),
      deadline: parseIsoDate(hit.closeDate),
      publishedAt: parseIsoDate(hit.openDate),
      sourceUrl: `https://www.grants.gov/search-results-detail/${encodeURIComponent(hit.id)}`,
      compensationOrValue: null,
      metadata: {
        opportunityNumber: hit.number || null,
        agencyCode: hit.agencyCode || null,
        docType: hit.docType || null,
      },
    });
  }

  return { opportunities, marketGaps: [] };
}

async function collectHackerNewsShow(url: string, limit: number): Promise<ConnectorResult> {
  const res = await fetchWithRetry(url);
  const json = (await res.json()) as {
    hits?: Array<{
      objectID: string;
      title?: string;
      url?: string;
      story_text?: string;
      author?: string;
      created_at?: string;
      points?: number;
      num_comments?: number;
    }>;
  };

  const hits = (json.hits || []).slice(0, limit);
  const opportunities: NormalizedOpportunity[] = [];

  for (const hit of hits) {
    if (!hit.title) continue;
    const sourceUrl = hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`;
    const rawDesc =
      stripHtml(hit.story_text || "") ||
      `${hit.title} — Early-stage product launch shared on Hacker News (${hit.points ?? 0} points, ${hit.num_comments ?? 0} comments).`;

    opportunities.push({
      externalId: hit.objectID,
      title: hit.title.trim(),
      description: rawDesc.slice(0, 4000),
      summary: createSummary(rawDesc),
      categorySlug: "startup-ideas",
      organization: hit.author ? `HN / ${hit.author}` : "Hacker News Builder",
      location: "Global / Online",
      isRemote: true,
      eligibility: ["Founders / Startups", "Open Worldwide"],
      skillsRequired: extractSkills(`${hit.title} ${rawDesc}`),
      deadline: null,
      publishedAt: parseIsoDate(hit.created_at),
      sourceUrl,
      compensationOrValue: null,
      metadata: {
        hnItemUrl: `https://news.ycombinator.com/item?id=${hit.objectID}`,
        points: hit.points ?? 0,
        comments: hit.num_comments ?? 0,
      },
    });
  }

  return { opportunities, marketGaps: [] };
}

async function collectHackerNewsMarketGaps(url: string, limit: number): Promise<ConnectorResult> {
  const res = await fetchWithRetry(url);
  const json = (await res.json()) as {
    hits?: Array<{
      objectID: string;
      title?: string;
      story_text?: string;
      author?: string;
      created_at?: string;
      points?: number;
      num_comments?: number;
    }>;
  };

  const hits = (json.hits || []).slice(0, limit);
  const opportunities: NormalizedOpportunity[] = [];
  const marketGaps: MarketGapSeed[] = [];

  for (const hit of hits) {
    if (!hit.title) continue;
    const hnUrl = `https://news.ycombinator.com/item?id=${hit.objectID}`;
    const bodyText = stripHtml(hit.story_text || "");
    const cleanDesc =
      bodyText ||
      `Community discussion on Hacker News: "${hit.title}" (${hit.num_comments ?? 0} comments, ${hit.points ?? 0} points).`;

    opportunities.push({
      externalId: `gap-${hit.objectID}`,
      title: hit.title.trim(),
      description: cleanDesc.slice(0, 4000),
      summary: createSummary(cleanDesc),
      categorySlug: "market-gaps",
      organization: "Hacker News Community Signal",
      location: "Global / Tech Market",
      isRemote: true,
      eligibility: ["Founders / Startups"],
      skillsRequired: extractSkills(`${hit.title} ${cleanDesc}`, ["Product Management"]),
      deadline: null,
      publishedAt: parseIsoDate(hit.created_at),
      sourceUrl: hnUrl,
      compensationOrValue: null,
      metadata: {
        points: hit.points ?? 0,
        comments: hit.num_comments ?? 0,
      },
    });

    marketGaps.push({
      title: hit.title.replace(/^Ask HN:\s*/i, "").trim(),
      problem: cleanDesc.slice(0, 600),
      targetAudience: "Developers, technical founders, and SaaS teams",
      verifiedEvidence: [
        {
          quote: (bodyText || hit.title).slice(0, 320),
          sourceUrl: hnUrl,
          author: hit.author,
          publishedAt: hit.created_at,
        },
      ],
      sourceUrls: [hnUrl],
    });
  }

  return { opportunities, marketGaps };
}

async function collectDevTo(url: string, limit: number): Promise<ConnectorResult> {
  const res = await fetchWithRetry(url);
  const articles = (await res.json()) as Array<{
    id: number;
    title: string;
    description?: string;
    url: string;
    published_at?: string;
    tag_list?: string[];
    user?: { name?: string };
    public_reactions_count?: number;
  }>;

  const opportunities: NormalizedOpportunity[] = [];
  for (const item of articles.slice(0, limit)) {
    if (!item.title || !item.url) continue;
    const desc = stripHtml(item.description || item.title);
    opportunities.push({
      externalId: String(item.id),
      title: item.title.trim(),
      description: desc,
      summary: createSummary(desc),
      categorySlug: "business-opportunities",
      organization: item.user?.name || "DEV Community",
      location: "Global / Online",
      isRemote: true,
      eligibility: ["Founders / Startups", "Open Worldwide"],
      skillsRequired: extractSkills(`${item.title} ${desc}`, item.tag_list || []),
      deadline: null,
      publishedAt: parseIsoDate(item.published_at),
      sourceUrl: item.url,
      compensationOrValue: null,
      metadata: {
        tags: item.tag_list || [],
        reactions: item.public_reactions_count ?? 0,
      },
    });
  }
  return { opportunities, marketGaps: [] };
}

function extractText(val: unknown): string {
  if (!val) return "";
  if (typeof val === "string") return val;
  if (typeof val === "object" && val !== null) {
    const obj = val as Record<string, unknown>;
    if (typeof obj["#text"] === "string") return obj["#text"];
    if (typeof obj["@_href"] === "string") return obj["@_href"];
  }
  return String(val);
}

function extractLink(rawLink: unknown): string {
  if (!rawLink) return "";
  if (typeof rawLink === "string") return rawLink.trim();
  if (Array.isArray(rawLink)) {
    const alt = rawLink.find(
      (l) => typeof l === "object" && l !== null && (l as Record<string, unknown>)["@_rel"] === "alternate"
    );
    return extractLink(alt || rawLink[0]);
  }
  if (typeof rawLink === "object" && rawLink !== null) {
    const obj = rawLink as Record<string, unknown>;
    if (typeof obj["@_href"] === "string") return obj["@_href"].trim();
    if (typeof obj["#text"] === "string") return obj["#text"].trim();
  }
  return "";
}

async function collectRssOrAtom(
  url: string,
  defaultCategory: CategorySlug,
  sourceName: string,
  limit: number
): Promise<ConnectorResult> {
  const res = await fetchWithRetry(url);
  const xmlText = await res.text();
  const parsed = xmlParser.parse(xmlText) as Record<string, unknown>;

  const rssItems = ((parsed.rss as Record<string, unknown> | undefined)?.channel as
    | Record<string, unknown>
    | undefined)?.item;
  const atomEntries = (parsed.feed as Record<string, unknown> | undefined)?.entry;

  const rawList = Array.isArray(rssItems)
    ? rssItems
    : rssItems
      ? [rssItems]
      : Array.isArray(atomEntries)
        ? atomEntries
        : atomEntries
          ? [atomEntries]
          : [];

  const opportunities: NormalizedOpportunity[] = [];

  for (const rawItem of rawList.slice(0, limit)) {
    const item = rawItem as Record<string, unknown>;
    const title = stripHtml(extractText(item.title));
    const link = extractLink(item.link) || extractText(item.guid) || extractText(item.id);
    if (!title || !link || !link.startsWith("http")) continue;

    const rawDesc =
      extractText(item["content:encoded"]) ||
      extractText(item.description) ||
      extractText(item.content) ||
      extractText(item.summary) ||
      title;

    const cleanDesc = stripHtml(rawDesc) || title;
    const categoryTags: string[] = [];
    if (Array.isArray(item.category)) {
      for (const c of item.category) {
        const txt = stripHtml(extractText(c));
        if (txt) categoryTags.push(txt);
      }
    } else if (item.category) {
      const txt = stripHtml(extractText(item.category));
      if (txt) categoryTags.push(txt);
    }

    const fullText = `${title} ${cleanDesc} ${categoryTags.join(" ")}`;
    const inferredCategory = inferCategoryFromText(fullText, defaultCategory);
    const author =
      stripHtml(extractText(item["dc:creator"])) ||
      stripHtml(extractText((item.author as Record<string, unknown> | undefined)?.name || item.author)) ||
      sourceName;

    opportunities.push({
      externalId: extractText(item.guid) || extractText(item.id) || link,
      title,
      description: cleanDesc.slice(0, 4000),
      summary: createSummary(cleanDesc),
      categorySlug: inferredCategory,
      organization: author || sourceName,
      location: /\b(remote|global|worldwide|international)\b/i.test(fullText)
        ? "Global / Remote"
        : "See Official Listing",
      isRemote: /\b(remote|online|virtual)\b/i.test(fullText),
      eligibility: extractEligibility(fullText),
      skillsRequired: extractSkills(fullText, categoryTags.slice(0, 4)),
      deadline: null,
      publishedAt: parseIsoDate(
        extractText(item.pubDate) || extractText(item.published) || extractText(item.updated)
      ),
      sourceUrl: link,
      compensationOrValue: null,
      metadata: {
        feedCategories: categoryTags,
      },
    });
  }

  return { opportunities, marketGaps: [] };
}
