import dns from "node:dns";
import { CATEGORY_OPTIONS } from "./categories";

// Prefer IPv4 to avoid Windows/ISP IPv6 connect timeouts to Wikimedia servers
try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // Ignore on runtimes that don't support setDefaultResultOrder
}

export interface WikiSummaryCandidate {
  pageid: number;
  title: string;
  extract: string;
  url: string;
  imageUrl: string | null;
  articleLength: number;
}

const USER_AGENT =
  "CurioLearningApp/2.0 (https://github.com/curio-learning-app; contact@curio.local)";

const REJECTED_TITLE_PATTERNS: RegExp[] = [
  /^(List|Lists|Index|Outline|Timeline|Glossary|Introduction to|Bibliography|Category|Portal|Template|Draft|File|Help|Wikipedia)[\s:]/i,
  /\(disambiguation\)$/i,
  /^\d{1,4}(\s*(BC|BCE|AD|CE))?$/i,
  /^(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}$/i,
  /^\d{4}(–\d{2,4})?\s+(in|United States|British|Canadian|Australian|European|FIFA|NFL|NBA|MLB|NHL|NCAA)/i,
  /(season|election|referendum|census|district|municipality|railroad|railway station)$/i,
];

const REJECTED_EXTRACT_PATTERNS: RegExp[] = [
  /may refer to:/i,
  /\bis a (village|hamlet|commune|township|municipality|parish|barony|unincorporated community|census-designated place|civil parish|freguesia|gmina|voivodeship|powiat|ward|suburb)\b/i,
  /\bwas a (professional )?(footballer|soccer player|baseball player|basketball player|cricketer|ice hockey|american football|rugby|swimmer|cyclist|rower|sprinter)\b/i,
  /\bis a (professional )?(footballer|soccer player|baseball player|basketball player|cricketer|ice hockey|american football|rugby)\b/i,
  /\bis a (football|soccer|basketball|baseball|hockey) (club|team|league|season)\b/i,
  /\bis a (railway|train|metro|subway) station\b/i,
  /\bis an? (album|song|single|ep) by\b/i,
];

/**
 * Resilient fetch wrapper that aborts stalled sockets at `timeoutMs` and retries
 * cleanly on a fresh connection, preventing Node.js 10s "fetch failed" hangs.
 */
async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  retries = 3,
  timeoutMs = 5000
): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt < retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "application/json",
          ...(options.headers ?? {}),
        },
        cache: "no-store",
      });
      clearTimeout(timer);

      if (response.ok) return response;
      if (response.status >= 500 || response.status === 429) {
        lastError = new Error(`HTTP ${response.status}`);
        await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
        continue;
      }
      return response;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < retries - 1) {
        await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Network request to Wikipedia failed after retries.");
}

interface WikiActionPage {
  pageid?: number;
  ns?: number;
  title?: string;
  extract?: string;
  length?: number;
  fullurl?: string;
  canonicalurl?: string;
  thumbnail?: {
    source?: string;
    width?: number;
    height?: number;
  };
  pageprops?: {
    disambiguation?: string;
  };
}

function isUsableHeroImage(url: string | undefined): string | null {
  if (!url) return null;
  const lower = url.toLowerCase();
  if (lower.endsWith(".svg") || lower.endsWith(".svg.png")) return null;
  if (
    lower.includes("question_book") ||
    lower.includes("wiki_letter") ||
    lower.includes("ambox") ||
    lower.includes("commons-logo") ||
    lower.includes("flag_of_") ||
    lower.includes("stub")
  ) {
    return null;
  }
  return url;
}

async function fetchCommonsFallbackImage(
  query: string
): Promise<string | null> {
  try {
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      generator: "search",
      gsrnamespace: "6",
      gsrlimit: "5",
      gsrsearch: `${query} filetype:bitmap`,
      prop: "imageinfo",
      iiprop: "url|mime",
      iiurlwidth: "960",
    });
    const res = await fetchWithRetry(
      `https://commons.wikimedia.org/w/api.php?${params.toString()}`,
      {},
      2,
      3500
    );
    if (!res.ok) return null;
    const data = await res.json();
    const pages = data?.query?.pages;
    if (!pages || typeof pages !== "object") return null;

    for (const page of Object.values(pages) as Array<{
      imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string }>;
    }>) {
      const info = page.imageinfo?.[0];
      const candidateUrl = info?.thumburl || info?.url;
      if (
        candidateUrl &&
        info?.mime &&
        (info.mime === "image/jpeg" || info.mime === "image/png" || info.mime === "image/webp")
      ) {
        const usable = isUsableHeroImage(candidateUrl);
        if (usable) return usable;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function isValidCandidate(
  page: WikiActionPage,
  excludePageIds: Set<number>,
  minByteLength: number
): page is Required<Pick<WikiActionPage, "pageid" | "title" | "extract" | "length">> & {
  canonicalurl?: string;
  fullurl?: string;
  thumbnail?: { source?: string };
} {
  if (!page.pageid || !page.title || !page.extract) return false;
  if (page.ns !== 0) return false;
  if (page.pageprops && "disambiguation" in page.pageprops) return false;
  if (excludePageIds.has(page.pageid)) return false;

  const title = page.title.trim();
  const extract = page.extract.trim();
  const length = page.length ?? 0;

  if (length < minByteLength) return false;
  if (extract.length < 220) return false;
  if (REJECTED_TITLE_PATTERNS.some((re) => re.test(title))) return false;
  if (REJECTED_EXTRACT_PATTERNS.some((re) => re.test(extract))) return false;

  if (
    /\bis a (species|genus|family) of (moth|moths|beetle|beetles|snail|snails|wasp|wasps|spider|spiders|fly|flies)\b/i.test(
      extract
    ) &&
    length < 6000
  ) {
    return false;
  }

  return true;
}

// In-memory cache of category article title pools (refreshes every 15 min)
const categoryTitleCache = new Map<
  string,
  { titles: string[]; fetchedAt: number }
>();
const CACHE_TTL_MS = 15 * 60 * 1000;

async function getCategoryTitlePool(categoryId: string): Promise<string[]> {
  const cached = categoryTitleCache.get(categoryId);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS && cached.titles.length > 0) {
    return cached.titles;
  }

  const option = CATEGORY_OPTIONS.find((c) => c.id === categoryId);
  if (!option) return [];

  const titleSet = new Set<string>();

  // 1. Pull curated Vital Articles links (hundreds of high-depth articles per discipline)
  for (const vitalPage of option.vitalPages ?? []) {
    try {
      const params = new URLSearchParams({
        action: "query",
        format: "json",
        redirects: "1",
        titles: vitalPage,
        prop: "links",
        plnamespace: "0",
        pllimit: "500",
      });
      const res = await fetchWithRetry(
        `https://en.wikipedia.org/w/api.php?${params.toString()}`
      );
      if (res.ok) {
        const data = await res.json();
        const pages = data?.query?.pages;
        const first = pages ? (Object.values(pages)[0] as { links?: Array<{ title?: string }> }) : undefined;
        for (const link of first?.links ?? []) {
          if (link.title && !REJECTED_TITLE_PATTERNS.some((re) => re.test(link.title!))) {
            titleSet.add(link.title);
          }
        }
      }
    } catch {
      // Try next source
    }
  }

  // 2. Supplement with Wikipedia category members when defined
  for (const wikiCat of option.wikiCategories ?? []) {
    try {
      const params = new URLSearchParams({
        action: "query",
        format: "json",
        list: "categorymembers",
        cmtitle: wikiCat,
        cmnamespace: "0",
        cmtype: "page",
        cmlimit: "250",
      });
      const res = await fetchWithRetry(
        `https://en.wikipedia.org/w/api.php?${params.toString()}`
      );
      if (res.ok) {
        const data = await res.json();
        for (const member of data?.query?.categorymembers ?? []) {
          if (member.title && !REJECTED_TITLE_PATTERNS.some((re) => re.test(member.title))) {
            titleSet.add(member.title);
          }
        }
      }
    } catch {
      // Ignore individual category failures
    }
  }

  const titles = Array.from(titleSet);
  if (titles.length > 0) {
    categoryTitleCache.set(categoryId, { titles, fetchedAt: Date.now() });
  }
  return titles;
}

async function fetchPagesByTitles(titles: string[]): Promise<WikiActionPage[]> {
  if (titles.length === 0) return [];
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    titles: titles.join("|"),
    redirects: "1",
    prop: "extracts|info|pageprops|pageimages",
    exintro: "1",
    explaintext: "1",
    exchars: "1200",
    exlimit: String(titles.length),
    inprop: "url",
    ppprop: "disambiguation",
    piprop: "thumbnail",
    pithumbsize: "960",
  });

  const res = await fetchWithRetry(
    `https://en.wikipedia.org/w/api.php?${params.toString()}`
  );
  if (!res.ok) return [];

  const data = await res.json();
  const pages = data?.query?.pages;
  if (!pages || typeof pages !== "object") return [];
  return Object.values(pages) as WikiActionPage[];
}

async function fetchRandomBatch(): Promise<WikiActionPage[]> {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "random",
    grnnamespace: "0",
    grnfilterredir: "nonredirects",
    grnlimit: "20",
    prop: "extracts|info|pageprops|pageimages",
    exintro: "1",
    explaintext: "1",
    exchars: "1200",
    exlimit: "20",
    inprop: "url",
    ppprop: "disambiguation",
    piprop: "thumbnail",
    pithumbsize: "960",
  });

  const response = await fetchWithRetry(
    `https://en.wikipedia.org/w/api.php?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error(`Wikipedia API responded with status ${response.status}`);
  }

  const data = await response.json();
  const pages = data?.query?.pages;
  if (!pages || typeof pages !== "object") {
    return [];
  }

  return Object.values(pages) as WikiActionPage[];
}

function toCandidate(page: WikiActionPage): WikiSummaryCandidate | null {
  if (!page.pageid || !page.title || !page.extract) return null;
  const url =
    page.canonicalurl ||
    page.fullurl ||
    `https://en.wikipedia.org/wiki/${encodeURIComponent(
      page.title.replace(/ /g, "_")
    )}`;
  return {
    pageid: page.pageid,
    title: page.title.trim(),
    extract: page.extract.trim(),
    url,
    imageUrl: isUsableHeroImage(page.thumbnail?.source),
    articleLength: page.length ?? 0,
  };
}

export async function fetchQualityRandomTopic(
  excludePageIds: Set<number>,
  categoryId = "random"
): Promise<WikiSummaryCandidate> {
  // Specific category mode: sample strictly from the chosen discipline's pool (never silently fall back to unrelated random!)
  if (categoryId && categoryId !== "random") {
    const pool = await getCategoryTitlePool(categoryId);
    if (pool.length === 0) {
      throw new Error(
        "Could not load topics for that category from Wikipedia right now. Please try rolling again."
      );
    }

    for (let round = 0; round < 4; round++) {
      const sampleTitles: string[] = [];
      const pickedIdx = new Set<number>();
      const sampleSize = Math.min(12, pool.length);
      while (sampleTitles.length < sampleSize) {
        const idx = Math.floor(Math.random() * pool.length);
        if (!pickedIdx.has(idx)) {
          pickedIdx.add(idx);
          sampleTitles.push(pool[idx]);
        }
      }

      const pages = await fetchPagesByTitles(sampleTitles);
      const valid = pages
        .filter((p) => isValidCandidate(p, excludePageIds, 2500))
        .map(toCandidate)
        .filter((c): c is WikiSummaryCandidate => c !== null);

      if (valid.length > 0) {
        const withImg = valid.filter((v) => Boolean(v.imageUrl));
        const choicePool = withImg.length > 0 ? withImg : valid;
        const picked = choicePool[Math.floor(Math.random() * choicePool.length)];
        if (!picked.imageUrl) {
          picked.imageUrl = await fetchCommonsFallbackImage(picked.title);
        }
        return picked;
      }
    }

    throw new Error(
      "Could not find a fresh topic in that category just now. Please click Roll Again."
    );
  }

  // Completely Random mode (unrestricted across all of Wikipedia)
  const MAX_ROUNDS = 3;
  let bestFallback: WikiSummaryCandidate | null = null;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const pages = await fetchRandomBatch();
    const richCandidates: WikiSummaryCandidate[] = [];

    for (const page of pages) {
      if (isValidCandidate(page, excludePageIds, 7500)) {
        const c = toCandidate(page);
        if (c) richCandidates.push(c);
      } else if (isValidCandidate(page, excludePageIds, 2500)) {
        const c = toCandidate(page);
        if (c && (!bestFallback || c.articleLength > bestFallback.articleLength)) {
          bestFallback = c;
        }
      }
    }

    if (richCandidates.length > 0) {
      richCandidates.sort((a, b) => {
        const imgBonusA = a.imageUrl ? 12000 : 0;
        const imgBonusB = b.imageUrl ? 12000 : 0;
        return b.articleLength + imgBonusB - (a.articleLength + imgBonusA);
      });
      const topPool = richCandidates.slice(0, Math.min(3, richCandidates.length));
      const picked = topPool[Math.floor(Math.random() * topPool.length)];
      if (!picked.imageUrl) {
        picked.imageUrl = await fetchCommonsFallbackImage(picked.title);
      }
      return picked;
    }
  }

  if (bestFallback) {
    if (!bestFallback.imageUrl) {
      bestFallback.imageUrl = await fetchCommonsFallbackImage(bestFallback.title);
    }
    return bestFallback;
  }

  throw new Error(
    "Could not reach Wikipedia after multiple retries. Please try rolling again."
  );
}

export async function fetchWikipediaFullExtract(
  title: string
): Promise<string | null> {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    prop: "extracts",
    explaintext: "1",
    exchars: "9000",
    redirects: "1",
    titles: title,
  });

  try {
    const response = await fetchWithRetry(
      `https://en.wikipedia.org/w/api.php?${params.toString()}`
    );
    if (!response.ok) return null;

    const data = await response.json();
    const pages = data?.query?.pages;
    if (!pages || typeof pages !== "object") return null;

    const firstPage = Object.values(pages)[0] as { extract?: string } | undefined;
    return firstPage?.extract?.trim() || null;
  } catch {
    return null;
  }
}

export interface WikiExternalLink {
  url: string;
  domain: string;
}

export interface WikiRelatedArticle {
  title: string;
  url: string;
  description: string;
}

const IGNORED_EXTLINK_DOMAINS = [
  "web.archive.org",
  "archive.org",
  "archive.is",
  "archive.ph",
  "archive.today",
  "books.google.",
  "api.semanticscholar.org",
  "doi.org",
  "worldcat.org",
  "viaf.org",
  "isni.org",
  "id.loc.gov",
  "d-nb.info",
  "bnf.fr",
  "wikidata.org",
  "wikimedia.org",
  "wikipedia.org",
  "wiktionary.org",
  "wikiquote.org",
  "wikisource.org",
  "geohack.toolforge.org",
  "tools.wmflabs.org",
  "toolforge.org",
  "facebook.com",
  "twitter.com",
  "x.com",
  "instagram.com",
  "imdb.com",
  "amazon.com",
];

export async function fetchWikipediaStudyCandidates(title: string): Promise<{
  externalLinks: WikiExternalLink[];
  relatedArticles: WikiRelatedArticle[];
}> {
  const extParams = new URLSearchParams({
    action: "query",
    format: "json",
    titles: title,
    prop: "extlinks",
    ellimit: "80",
    redirects: "1",
  });

  const encodedTitle = encodeURIComponent(title.replace(/ /g, "_"));

  const [extRes, relRes] = await Promise.allSettled([
    fetchWithRetry(`https://en.wikipedia.org/w/api.php?${extParams.toString()}`),
    fetchWithRetry(
      `https://en.wikipedia.org/api/rest_v1/page/related/${encodedTitle}`
    ),
  ]);

  const externalLinks: WikiExternalLink[] = [];
  const seenDomains = new Set<string>();

  if (extRes.status === "fulfilled" && extRes.value.ok) {
    try {
      const data = await extRes.value.json();
      const pages = data?.query?.pages;
      const firstPage = pages
        ? (Object.values(pages)[0] as { extlinks?: Array<{ "*": string }> })
        : undefined;
      for (const link of firstPage?.extlinks ?? []) {
        const rawUrl = link["*"]?.trim();
        if (!rawUrl || !rawUrl.startsWith("http")) continue;
        if (rawUrl.length > 240) continue;
        try {
          const parsed = new URL(rawUrl);
          const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
          if (IGNORED_EXTLINK_DOMAINS.some((blocked) => host.includes(blocked))) {
            continue;
          }
          if (rawUrl.toLowerCase().endsWith(".pdf")) continue;
          if (seenDomains.has(host)) continue;
          seenDomains.add(host);
          externalLinks.push({ url: rawUrl, domain: host });
          if (externalLinks.length >= 16) break;
        } catch {
          continue;
        }
      }
    } catch {
      // Ignore parse errors
    }
  }

  const relatedArticles: WikiRelatedArticle[] = [];
  if (relRes.status === "fulfilled" && relRes.value.ok) {
    try {
      const data = await relRes.value.json();
      for (const page of (data?.pages ?? []).slice(0, 5)) {
        const pageUrl = page?.content_urls?.desktop?.page;
        const pageTitle = page?.titles?.normalized || page?.title;
        const extract = page?.extract || page?.description || "";
        if (!pageUrl || !pageTitle) continue;
        relatedArticles.push({
          title: String(pageTitle),
          url: String(pageUrl),
          description: String(extract).slice(0, 180),
        });
      }
    } catch {
      // Ignore parse errors
    }
  }

  return { externalLinks, relatedArticles };
}
