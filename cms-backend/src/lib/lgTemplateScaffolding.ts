import fs from "node:fs";
import path from "node:path";

interface SeededPage {
  pageType: string;
  title: string;
  slug: string;
  sortOrder: number;
  isVisible: boolean;
  paletteMode: string;
  subSectorCode: string | null;
  layoutVariant: string;
  content: Record<string, unknown>;
  footnotes: unknown[];
}

interface SeededReport {
  sectorCode: string;
  year: number;
  pages: SeededPage[];
}

const SKIP_YEAR_ADAPT_KEYS = new Set([
  "pageType",
  "targetPageType",
  "prevPageType",
  "nextPageType",
  "lgTemplate",
  "layoutVariant",
  "slug",
  "url",
  "href",
  "icon",
  "src",
  "heroImage",
  "diagramImage",
  "waveImage",
  "downloadPdfUrl",
  "previousReportUrl",
  "psaWebsiteUrl",
  "absSourceUrl",
  "algaSurveyUrl",
]);

let cachedLgPages: SeededPage[] | null = null;

function loadLgTemplatePages(): SeededPage[] {
  if (cachedLgPages) return cachedLgPages;

  const candidates = [
    path.resolve(__dirname, "../../prisma/seed-data-2026.json"),
    path.resolve(process.cwd(), "prisma/seed-data-2026.json"),
  ];
  const seedPath = candidates.find((p) => fs.existsSync(p));
  if (!seedPath) {
    throw new Error(
      `Local Government seed-data-2026.json not found in: ${candidates.join(", ")}`
    );
  }

  const parsed = JSON.parse(fs.readFileSync(seedPath, "utf8")) as {
    reports?: SeededReport[];
  };
  const lg = (parsed.reports || []).find(
    (r) => r.sectorCode === "local-government"
  );
  if (!lg || !Array.isArray(lg.pages) || lg.pages.length === 0) {
    throw new Error(
      "Local Government template pages not found inside seed-data-2026.json"
    );
  }

  cachedLgPages = lg.pages;
  return cachedLgPages;
}

function adaptYearInString(input: string, targetYear: number): string {
  if (targetYear === 2026) return input;
  if (
    input.startsWith("http://") ||
    input.startsWith("https://") ||
    input.startsWith("/images/") ||
    input.startsWith("/reports/") ||
    input.startsWith("/pdfs/") ||
    input.startsWith("mailto:")
  ) {
    return input;
  }

  return input.replace(/\b(2025|2026|2027)\b/g, (match) => {
    if (match === "2025") return String(targetYear - 1);
    if (match === "2026") return String(targetYear);
    return String(targetYear + 1);
  });
}

function adaptYearStrings<T>(
  value: T,
  targetYear: number,
  parentKey?: string
): T {
  if (typeof value === "string") {
    if (parentKey && SKIP_YEAR_ADAPT_KEYS.has(parentKey)) {
      return value;
    }
    return adaptYearInString(value, targetYear) as unknown as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) =>
      adaptYearStrings(item, targetYear, parentKey)
    ) as unknown as T;
  }

  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = adaptYearStrings(v, targetYear, k);
    }
    return out as T;
  }

  return value;
}

export function getLocalGovernmentDefaultPageContent(
  pageType: string,
  year: number
): Record<string, unknown> | null {
  const pages = loadLgTemplatePages();
  const normalized =
    pageType === "update_strategies"
      ? "update_2025_strategies"
      : pageType === "workforce_insights_detail" ||
          /^theme\d+_insight_\d+$/.test(pageType)
        ? pageType === "workforce_insights_detail"
          ? "theme1_insight_1"
          : pages.some((p) => p.pageType === pageType)
            ? pageType
            : "theme1_insight_1"
        : pageType;

  const found = pages.find((p) => p.pageType === normalized);
  if (!found) return null;

  return adaptYearStrings(found.content, year);
}

export function buildLocalGovernmentDefaultPages(year: number) {
  const pages = loadLgTemplatePages();
  return pages.map((item, idx) => ({
    pageType: item.pageType,
    title: adaptYearInString(item.title, year),
    slug: item.slug || item.pageType,
    sortOrder: typeof item.sortOrder === "number" ? item.sortOrder : idx,
    isVisible: item.isVisible ?? true,
    paletteMode: item.paletteMode || "SECTOR",
    subSectorCode: item.subSectorCode ?? null,
    layoutVariant: item.layoutVariant || "standard",
    contentJson: JSON.stringify(adaptYearStrings(item.content, year)),
    footnotesJson: JSON.stringify(
      adaptYearStrings(item.footnotes || [], year)
    ),
  }));
}
