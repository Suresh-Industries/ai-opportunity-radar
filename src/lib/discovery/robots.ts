const robotsCache = new Map<string, { disallow: string[]; fetchedAt: number }>();
const ROBOTS_TTL_MS = 60 * 60 * 1000;

export async function isUrlAllowedByRobots(targetUrl: string): Promise<boolean> {
  try {
    const parsed = new URL(targetUrl);
    const origin = parsed.origin;
    const cached = robotsCache.get(origin);
    const now = Date.now();

    let disallow: string[] = [];
    if (cached && now - cached.fetchedAt < ROBOTS_TTL_MS) {
      disallow = cached.disallow;
    } else {
      const robotsUrl = `${origin}/robots.txt`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      try {
        const res = await fetch(robotsUrl, {
          signal: controller.signal,
          headers: { "User-Agent": "AIOpportunityRadarBot/1.0 (+respectful-crawler)" },
        });
        if (res.ok) {
          const text = await res.text();
          disallow = parseRobotsDisallow(text);
        }
      } catch {
        // If robots.txt cannot be retrieved, proceed conservatively for public APIs/feeds.
        disallow = [];
      } finally {
        clearTimeout(timer);
      }
      robotsCache.set(origin, { disallow, fetchedAt: now });
    }

    const pathWithQuery = `${parsed.pathname}${parsed.search}`;
    for (const rule of disallow) {
      if (rule === "/") return false;
      if (rule && pathWithQuery.startsWith(rule)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

function parseRobotsDisallow(robotsText: string): string[] {
  const lines = robotsText.split(/\r?\n/);
  const disallow: string[] = [];
  let appliesToAll = false;

  for (const rawLine of lines) {
    const line = rawLine.split("#")[0]?.trim() || "";
    if (!line) continue;
    const lower = line.toLowerCase();
    if (lower.startsWith("user-agent:")) {
      const agent = line.slice("user-agent:".length).trim();
      appliesToAll = agent === "*";
    } else if (appliesToAll && lower.startsWith("disallow:")) {
      const pathRule = line.slice("disallow:".length).trim();
      if (pathRule) disallow.push(pathRule);
    }
  }
  return disallow;
}

export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  retries = 2,
  timeoutMs = 10000
): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          "User-Agent": "AIOpportunityRadar/1.0 (+https://opportunityradar.local)",
          Accept: "application/json, application/rss+xml, application/atom+xml, text/xml;q=0.9",
          ...(options.headers || {}),
        },
      });
      clearTimeout(timer);

      if (response.ok) {
        return response;
      }

      if (response.status === 429 || response.status >= 500) {
        lastError = new Error(`HTTP ${response.status} ${response.statusText}`);
      } else {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
    }

    if (attempt < retries) {
      const backoffMs = 400 * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, backoffMs));
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Network request failed");
}
