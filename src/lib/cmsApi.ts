export const CMS_API_BASE = (
  process.env.NEXT_PUBLIC_CMS_API_URL || "http://localhost:4000/api/v1"
).replace(/\/$/, "");

export const CMS_ORIGIN = CMS_API_BASE.replace(/\/api\/v1$/, "");

export function resolveCmsAssetUrl(url?: string | null): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/uploads/")) {
    return `${CMS_ORIGIN}${trimmed}`;
  }
  return trimmed;
}

export function sanitizeHref(raw?: string | null): string {
  if (!raw || typeof raw !== "string") return "#";
  const trimmed = raw.trim();
  if (!trimmed) return "#";
  if (trimmed.startsWith("/uploads/")) {
    return resolveCmsAssetUrl(trimmed);
  }
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) {
    return trimmed;
  }
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }
  return "#";
}

export const STATIC_2026_SLUGS = new Set([
  "local-government-workforce-insights-report",
  "public-safety-wir-2026",
  "federal-state-territory-wir-2026",
  "correctional-services-wir-2026",
]);

export interface CtaColours {
  primaryBg: string;
  primaryText: string;
  hoverBg: string;
  hoverText: string;
  downloadBg: string;
  downloadText: string;
}

export interface ContrastResult {
  ratio: number;
  aaNormal: boolean;
  aaLarge: boolean;
}

export interface SubSectorConfig {
  code: string;
  name: string;
  primaryColor: string;
  secondaryColor?: string;
  accentColor?: string;
  surfaceTint?: string;
  borderTint?: string;
  contrastOnWhite?: ContrastResult;
  contrastOnSurface?: ContrastResult;
}

export interface CmsSector {
  id: string;
  code: string;
  slug: string;
  name: string;
  badgeText: string;
  shortCode: string;
  subtitle: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceTint: string;
  borderTint: string;
  headerBg: string;
  defaultCoverImage: string;
  subSectors: SubSectorConfig[];
  contrast?: {
    whiteOnPrimary: ContrastResult;
    primaryOnPageBg: ContrastResult;
    primaryOnSurface: ContrastResult;
  };
}

export interface CmsSiteSettings {
  id?: string;
  title: string;
  description: string;
  logoLightUrl: string;
  logoDarkUrl: string;
  introVideoUrl: string;
  psaBrandPalette: Record<string, string>;
  ctaColours: CtaColours;
  ctaContrast?: {
    primary: ContrastResult;
    hover: ContrastResult;
    download: ContrastResult;
  };
  homePageConfig: Record<string, unknown>;
}

export interface PreviousPdfItem {
  year: string;
  title: string;
  url: string;
}

export interface CmsNavSubItem {
  id: string;
  label: string;
  pageType?: string;
  url?: string;
  openInNewTab?: boolean;
  highlight?: boolean;
}

export interface CmsNavMenuItem {
  id: string;
  label: string;
  pageType?: string;
  url?: string;
  openInNewTab?: boolean;
  children?: CmsNavSubItem[];
}

export interface CmsFootnote {
  number: number;
  text: string;
  sourceName: string;
  url?: string;
  openInNewTab?: boolean;
}

export interface CmsChapterPage {
  id: string;
  reportId: string;
  pageType: string;
  title: string;
  slug: string;
  sortOrder: number;
  isVisible: boolean;
  paletteMode: "GLOBAL_PSA" | "SECTOR" | "SUB_SECTOR";
  subSectorCode?: string | null;
  layoutVariant: string;
  content: Record<string, unknown>;
  footnotes: CmsFootnote[];
  updatedAt?: string;
}

export interface CmsReport {
  id: string;
  sectorId: string;
  year: number;
  title: string;
  slug: string;
  shortDescription: string;
  coverImageUrl: string;
  pdfFileUrl: string;
  previousPdfs: PreviousPdfItem[];
  navMenu?: CmsNavMenuItem[];
  psaSectorPageUrl: string;
  contactUrl: string;
  landingIntroDesc: string;
  landingExecDesc: string;
  status: "DRAFT" | "IN_REVIEW" | "PUBLISHED" | "ARCHIVED";
  isFeatured: boolean;
  sector?: CmsSector;
  pages?: CmsChapterPage[];
  pagesCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CmsSourceLink {
  id: string;
  label: string;
  sourceName: string;
  url: string;
  publisher: string;
  referenceYear: number;
  openInNewTab: boolean;
  status: string;
  lastCheckedAt?: string | null;
}

export interface CmsMediaAsset {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  category: string;
  createdAt: string;
}

export interface ResolvedThemeTokens {
  paletteMode: "GLOBAL_PSA" | "SECTOR" | "SUB_SECTOR";
  subSectorCode?: string | null;
  headerBg: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceTint: string;
  borderTint: string;
  notesColor: string;
  pageBg: string;
  cta: CtaColours;
}

export interface CmsUser {
  id: string;
  email: string;
  name: string;
  role: "SUPER_ADMIN" | "EDITOR" | "REVIEWER";
}

export interface PublicReportLandingResponse {
  siteSettings: CmsSiteSettings;
  report: Omit<CmsReport, "sectorId">;
  sector: CmsSector;
  transitionContent: Record<string, unknown> | null;
  resolvedTheme: ResolvedThemeTokens;
  navigation: Array<{
    id: string;
    pageType: string;
    title: string;
    slug: string;
    sortOrder: number;
    paletteMode: string;
  }>;
}

export interface PublicReportPageResponse {
  siteSettings: CmsSiteSettings;
  report: Omit<CmsReport, "sectorId">;
  sector: CmsSector;
  page: CmsChapterPage & {
    linkedInsights?: Record<string, unknown> | null;
    linkedStrategies?: Record<string, unknown> | null;
    linkedInsightsMeta?: Record<string, unknown> | null;
  };
  resolvedTheme: ResolvedThemeTokens;
  navigation: Array<{
    id: string;
    pageType: string;
    title: string;
    slug: string;
    sortOrder: number;
    paletteMode: string;
  }>;
}

const TOKEN_KEY = "psa_cms_jwt";
const USER_KEY = "psa_cms_user";

export function getCmsToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getCmsUser(): CmsUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CmsUser;
  } catch {
    return null;
  }
}

export function setCmsSession(token: string, user: CmsUser) {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearCmsSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export class CmsApiError extends Error {
  status: number;
  references?: string[];
  constructor(message: string, status: number, references?: string[]) {
    super(message);
    this.name = "CmsApiError";
    this.status = status;
    this.references = references;
  }
}

async function cmsFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (options.auth) {
    const token = getCmsToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const res = await fetch(`${CMS_API_BASE}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (res.status === 401 && options.auth && typeof window !== "undefined") {
    clearCmsSession();
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof payload?.error === "string"
        ? payload.error
        : `CMS API error (${res.status})`;
    const refs = Array.isArray(payload?.references)
      ? (payload.references as string[])
      : undefined;
    throw new CmsApiError(msg, res.status, refs);
  }
  return payload as T;
}

// Auth
export async function loginCms(email: string, password: string) {
  const data = await cmsFetch<{ token: string; user: CmsUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setCmsSession(data.token, data.user);
  return data;
}

export async function getCmsMe() {
  return cmsFetch<{ user: CmsUser }>("/auth/me", { auth: true });
}

export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string
) {
  return cmsFetch<{ updated: boolean }>("/auth/password", {
    method: "PUT",
    auth: true,
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export interface CmsAdminUserRecord extends CmsUser {
  createdAt?: string;
  updatedAt?: string;
}

export async function getCmsUsers() {
  return cmsFetch<CmsAdminUserRecord[]>("/auth/users", { auth: true });
}

export async function createCmsUser(payload: {
  email: string;
  name: string;
  password: string;
  role: "SUPER_ADMIN" | "EDITOR" | "REVIEWER";
}) {
  return cmsFetch<CmsAdminUserRecord>("/auth/users", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function updateCmsUser(
  id: string,
  payload: {
    name?: string;
    role?: "SUPER_ADMIN" | "EDITOR" | "REVIEWER";
    password?: string;
  }
) {
  return cmsFetch<CmsAdminUserRecord>(`/auth/users/${id}`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function deleteCmsUser(id: string) {
  return cmsFetch<{ deleted: boolean; id: string }>(`/auth/users/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

// Site Settings & Theme
export async function getAdminSiteSettings() {
  return cmsFetch<CmsSiteSettings>("/site-settings", { auth: true });
}

export async function updateAdminSiteSettings(payload: Partial<CmsSiteSettings>) {
  return cmsFetch<CmsSiteSettings>("/site-settings", {
    method: "PUT",
    auth: true,
    body: JSON.stringify(payload),
  });
}

// Sectors
export async function getAdminSectors() {
  return cmsFetch<CmsSector[]>("/sectors", { auth: true });
}

export async function updateAdminSector(
  id: string,
  payload: Partial<CmsSector> & { autoDeriveTints?: boolean }
) {
  return cmsFetch<CmsSector>(`/sectors/${id}`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify(payload),
  });
}

// Reports
export async function getAdminReports(params?: {
  year?: number;
  sectorId?: string;
  status?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.year) qs.set("year", String(params.year));
  if (params?.sectorId) qs.set("sectorId", params.sectorId);
  if (params?.status) qs.set("status", params.status);
  const q = qs.toString() ? `?${qs.toString()}` : "";
  return cmsFetch<CmsReport[]>(`/reports${q}`, { auth: true });
}

export async function getAdminReport(id: string) {
  return cmsFetch<CmsReport>(`/reports/${id}`, { auth: true });
}

export async function createAdminReport(payload: {
  sectorId: string;
  year: number;
  title: string;
  slug?: string;
  shortDescription?: string;
  coverImageUrl?: string;
  pdfFileUrl?: string;
  status?: string;
  scaffoldTemplates?: boolean;
}) {
  return cmsFetch<CmsReport>("/reports", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function cloneAdminReport(
  id: string,
  payload: {
    targetYear: number;
    title?: string;
    slug?: string;
    pdfFileUrl?: string;
    coverImageUrl?: string;
    status?: string;
  }
) {
  return cmsFetch<CmsReport>(`/reports/${id}/clone`, {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function updateAdminReport(id: string, payload: Partial<CmsReport>) {
  return cmsFetch<CmsReport>(`/reports/${id}`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminReport(id: string) {
  return cmsFetch<{ deleted: boolean }>(`/reports/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function createReportPreviewToken(id: string) {
  return cmsFetch<{ token: string; slug: string }>(
    `/reports/${id}/preview-token`,
    {
      method: "POST",
      auth: true,
    }
  );
}

// Chapter Pages
export async function createChapterPage(
  reportId: string,
  payload: {
    pageType: string;
    title: string;
    paletteMode?: "GLOBAL_PSA" | "SECTOR" | "SUB_SECTOR";
    subSectorCode?: string | null;
    content?: Record<string, unknown>;
    footnotes?: CmsFootnote[];
  }
) {
  return cmsFetch<CmsChapterPage>(`/reports/${reportId}/pages`, {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function updateChapterPage(
  pageId: string,
  payload: Partial<CmsChapterPage>
) {
  return cmsFetch<CmsChapterPage>(`/pages/${pageId}`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function duplicateChapterPage(pageId: string) {
  return cmsFetch<CmsChapterPage>(`/pages/${pageId}/duplicate`, {
    method: "POST",
    auth: true,
  });
}

export async function deleteChapterPage(pageId: string) {
  return cmsFetch<{ deleted: boolean }>(`/pages/${pageId}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function reorderChapterPages(reportId: string, pageIds: string[]) {
  return cmsFetch<CmsChapterPage[]>(`/reports/${reportId}/pages/reorder`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify({ pageIds }),
  });
}

export interface CmsChapterPageRevision {
  id: string;
  pageId: string;
  title: string;
  editedBy: string;
  createdAt: string;
  content: Record<string, unknown>;
  footnotes: CmsFootnote[];
}

export async function getChapterPageRevisions(pageId: string) {
  return cmsFetch<CmsChapterPageRevision[]>(`/pages/${pageId}/revisions`, {
    auth: true,
  });
}

export async function restoreChapterPageRevision(
  pageId: string,
  revisionId: string
) {
  return cmsFetch<CmsChapterPage>(
    `/pages/${pageId}/revisions/${revisionId}/restore`,
    {
      method: "POST",
      auth: true,
    }
  );
}

// Shared Templates
export async function getSharedTemplates() {
  return cmsFetch<
    Array<{ id: string; key: string; title: string; content: Record<string, unknown>; updatedAt: string }>
  >("/shared-content", { auth: true });
}

export async function updateSharedTemplate(
  key: string,
  payload: { title?: string; content: Record<string, unknown> }
) {
  return cmsFetch<{ id: string; key: string; title: string; content: Record<string, unknown> }>(
    `/shared-content/${key}`,
    {
      method: "PUT",
      auth: true,
      body: JSON.stringify(payload),
    }
  );
}

export async function syncSharedTemplateToReports(key: string) {
  return cmsFetch<{ key: string; syncedCount: number }>(
    `/shared-content/${key}/sync-reports`,
    {
      method: "POST",
      auth: true,
    }
  );
}

// Source Links
export async function getSourceLinks() {
  return cmsFetch<CmsSourceLink[]>("/sources", { auth: true });
}

export async function createSourceLink(payload: Partial<CmsSourceLink>) {
  return cmsFetch<CmsSourceLink>("/sources", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function updateSourceLink(id: string, payload: Partial<CmsSourceLink>) {
  return cmsFetch<CmsSourceLink>(`/sources/${id}`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function deleteSourceLink(id: string) {
  return cmsFetch<{ deleted: boolean }>(`/sources/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function checkSourceLinks() {
  return cmsFetch<{ checked: number; sources: CmsSourceLink[] }>(
    "/sources/check-links",
    { method: "POST", auth: true }
  );
}

// Media
export async function getMediaAssets(category?: string) {
  const q = category ? `?category=${encodeURIComponent(category)}` : "";
  return cmsFetch<CmsMediaAsset[]>(`/media${q}`, { auth: true });
}

export async function uploadMediaAsset(file: File, category = "general") {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("category", category);
  return cmsFetch<CmsMediaAsset>("/media", {
    method: "POST",
    auth: true,
    body: fd,
  });
}

export async function deleteMediaAsset(id: string, force = false) {
  return cmsFetch<{ deleted: boolean }>(
    `/media/${id}${force ? "?force=1" : ""}`,
    {
      method: "DELETE",
      auth: true,
    }
  );
}

// Public Endpoints
export async function getPublicSiteSettings() {
  return cmsFetch<CmsSiteSettings>("/public/site-settings");
}

export async function getPublicReports(params?: {
  year?: number;
  includeAll?: boolean;
}) {
  const qs = new URLSearchParams();
  if (params?.year) qs.set("year", String(params.year));
  if (params?.includeAll) qs.set("includeAll", "1");
  const q = qs.toString() ? `?${qs.toString()}` : "";
  return cmsFetch<{ siteSettings: CmsSiteSettings; reports: CmsReport[] }>(
    `/public/reports${q}`,
    { auth: Boolean(params?.includeAll) }
  );
}

export async function getPublicReport(
  slug: string,
  preview = false,
  previewToken?: string
) {
  const qs = new URLSearchParams();
  if (preview) qs.set("preview", "1");
  if (previewToken) qs.set("previewToken", previewToken);
  const q = qs.toString() ? `?${qs.toString()}` : "";
  return cmsFetch<PublicReportLandingResponse>(
    `/public/reports/${encodeURIComponent(slug)}${q}`,
    { auth: preview && !previewToken }
  );
}

export async function getPublicReportPage(
  slug: string,
  pageType: string,
  preview = false,
  previewToken?: string
) {
  const qs = new URLSearchParams();
  if (preview) qs.set("preview", "1");
  if (previewToken) qs.set("previewToken", previewToken);
  const q = qs.toString() ? `?${qs.toString()}` : "";
  return cmsFetch<PublicReportPageResponse>(
    `/public/reports/${encodeURIComponent(slug)}/pages/${encodeURIComponent(pageType)}${q}`,
    { auth: preview && !previewToken }
  );
}

// Reusable Section & Page Templates Library
export interface CmsSavedTemplate {
  id: string;
  kind: "SECTION" | "PAGE";
  name: string;
  description: string;
  category: string;
  sectorCode?: string | null;
  payload: Record<string, unknown>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export async function getSavedTemplates(kind?: "SECTION" | "PAGE") {
  const qs = kind ? `?kind=${encodeURIComponent(kind)}` : "";
  return cmsFetch<CmsSavedTemplate[]>(`/templates${qs}`, { auth: true });
}

export async function createSavedTemplate(payload: {
  kind: "SECTION" | "PAGE";
  name: string;
  description?: string;
  category?: string;
  sectorCode?: string | null;
  payload: Record<string, unknown>;
}) {
  return cmsFetch<CmsSavedTemplate>("/templates", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function deleteSavedTemplate(id: string) {
  return cmsFetch<{ deleted: boolean; id: string }>(`/templates/${id}`, {
    method: "DELETE",
    auth: true,
  });
}
