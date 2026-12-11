import crypto from "node:crypto";
import { CategorySlug } from "./types";

const KNOWN_SKILLS = [
  "TypeScript",
  "JavaScript",
  "Python",
  "React",
  "Next.js",
  "Node.js",
  "SQL",
  "PostgreSQL",
  "Machine Learning",
  "AI",
  "LLM",
  "Data Science",
  "Cloud",
  "AWS",
  "Docker",
  "Kubernetes",
  "Go",
  "Rust",
  "Java",
  "Product Management",
  "UI/UX",
  "Design",
  "Marketing",
  "Sales",
  "Finance",
  "Research",
  "Cybersecurity",
  "DevOps",
  "Mobile",
  "Leadership",
  "Writing",
  "Grant Writing",
  "Biotech",
  "Climate",
  "Healthcare",
];

const ELIGIBILITY_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "Students / Undergraduates", regex: /\b(undergraduate|bachelor|student|university)\b/i },
  { label: "Graduate / Master's", regex: /\b(graduate|master'?s|postgraduate)\b/i },
  { label: "PhD / Researchers", regex: /\b(phd|doctoral|postdoc|researcher)\b/i },
  { label: "Early Career / Interns", regex: /\b(intern|internship|junior|entry[- ]level|fellowship|fellow)\b/i },
  { label: "Founders / Startups", regex: /\b(founder|startup|entrepreneur|early[- ]stage|venture)\b/i },
  { label: "Nonprofits / Universities", regex: /\b(nonprofit|university|institution|public agency|ngo)\b/i },
  { label: "Small Businesses", regex: /\b(small business|sme|sbir|sttr)\b/i },
  { label: "Open Worldwide", regex: /\b(worldwide|global|international|any country|all nationalities)\b/i },
  { label: "Remote Eligible", regex: /\b(remote|work from anywhere|distributed)\b/i },
];

export function stripHtml(input: string): string {
  if (!input) return "";
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&hellip;/g, "...")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/\s+/g, " ")
    .trim();
}

export function createSummary(text: string, maxLength = 240): string {
  const clean = stripHtml(text);
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${sliced.slice(0, lastSpace > 80 ? lastSpace : maxLength).trim()}...`;
}

export function extractSkills(text: string, extraTags: string[] = []): string[] {
  const found = new Set<string>();
  for (const tag of extraTags) {
    const clean = tag.trim();
    if (clean.length >= 2 && clean.length <= 32) {
      found.add(clean);
    }
  }

  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, "i");
    if (regex.test(text)) {
      found.add(skill);
    }
  }

  return Array.from(found).slice(0, 10);
}

export function extractEligibility(text: string): string[] {
  const matched: string[] = [];
  for (const item of ELIGIBILITY_PATTERNS) {
    if (item.regex.test(text)) {
      matched.push(item.label);
    }
  }
  return matched.slice(0, 6);
}

export function parseIsoDate(raw: unknown): string | null {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  const str = String(raw).trim();
  if (!str) return null;
  const date = new Date(str);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "opportunity"
  );
}

export function computeContentHash(sourceUrl: string, title: string): string {
  const normalizedUrl = sourceUrl.trim().toLowerCase().replace(/\/+$/, "");
  const normalizedTitle = title.trim().toLowerCase().replace(/\s+/g, " ");
  return crypto.createHash("sha256").update(`${normalizedUrl}|${normalizedTitle}`).digest("hex");
}

export function titleTokenSimilarity(a: string, b: string): number {
  const tokenize = (s: string) =>
    new Set(
      s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length > 2)
    );
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function inferCategoryFromText(text: string, fallback: CategorySlug): CategorySlug {
  const lower = text.toLowerCase();
  if (/\b(scholarship|fellowship|tuition|undergraduate|master'?s|phd award)\b/.test(lower)) {
    return "scholarships";
  }
  if (/\b(grant|funding opportunity|competition|hackathon|challenge prize|sbir)\b/.test(lower)) {
    return "grants-competitions";
  }
  if (/\b(intern|internship|software engineer|developer|designer|product manager|hiring)\b/.test(lower)) {
    return "jobs-internships";
  }
  if (/\b(show hn|launched|beta|indie|saas|prototype)\b/.test(lower)) {
    return "startup-ideas";
  }
  return fallback;
}
