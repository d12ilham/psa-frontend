import type React from "react";

export type LgHeroButtonVariant =
  | "dark"
  | "primary"
  | "outline-green"
  | "outline-white"
  | "custom";

export type LgHeroButtonIcon = "none" | "download" | "arrow" | "external";
export type LgHeroButtonLinkType = "page" | "url";

export interface LgHeroButton {
  label: string;
  variant: LgHeroButtonVariant;
  icon?: LgHeroButtonIcon;
  linkType: LgHeroButtonLinkType;
  pageType?: string;
  href?: string;
  openInNewTab?: boolean;
  customBgColor?: string;
  customTextColor?: string;
  customBorderColor?: string;
}

const VALID_VARIANTS = new Set<LgHeroButtonVariant>([
  "dark",
  "primary",
  "outline-green",
  "outline-white",
  "custom",
]);

const VALID_ICONS = new Set<LgHeroButtonIcon>([
  "none",
  "download",
  "arrow",
  "external",
]);

function normalizeButton(raw: unknown): LgHeroButton {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const variant = VALID_VARIANTS.has(obj.variant as LgHeroButtonVariant)
    ? (obj.variant as LgHeroButtonVariant)
    : "primary";
  const icon = VALID_ICONS.has(obj.icon as LgHeroButtonIcon)
    ? (obj.icon as LgHeroButtonIcon)
    : "none";
  const linkType: LgHeroButtonLinkType =
    obj.linkType === "url" ? "url" : "page";

  return {
    label: typeof obj.label === "string" ? obj.label : "Button",
    variant,
    icon,
    linkType,
    pageType: typeof obj.pageType === "string" ? obj.pageType : undefined,
    href: typeof obj.href === "string" ? obj.href : undefined,
    openInNewTab: Boolean(obj.openInNewTab),
    customBgColor:
      typeof obj.customBgColor === "string" && obj.customBgColor.trim()
        ? obj.customBgColor.trim()
        : undefined,
    customTextColor:
      typeof obj.customTextColor === "string" && obj.customTextColor.trim()
        ? obj.customTextColor.trim()
        : undefined,
    customBorderColor:
      typeof obj.customBorderColor === "string" && obj.customBorderColor.trim()
        ? obj.customBorderColor.trim()
        : undefined,
  };
}

export function getDefaultIntroHeroButtons(
  year: number | string,
  previousReportHref?: string,
  psaWebsiteUrl?: string
): LgHeroButton[] {
  const y = String(year || "2026");
  const prevHref =
    typeof previousReportHref === "string" && previousReportHref.trim()
      ? previousReportHref.trim()
      : "/reports/local-government-workforce-insights-report-2025/downloads";
  const psaHref =
    typeof psaWebsiteUrl === "string" && psaWebsiteUrl.trim()
      ? psaWebsiteUrl.trim()
      : "https://publicskillsaustralia.org.au";

  return [
    {
      label: `Download ${y} PDF`,
      variant: "dark",
      icon: "download",
      linkType: "page",
      pageType: "downloads",
    },
    {
      label: "Previous Report",
      variant: "outline-green",
      icon: "none",
      linkType: "url",
      href: prevHref,
      openInNewTab: false,
    },
    {
      label: "PSA Website",
      variant: "outline-white",
      icon: "none",
      linkType: "url",
      href: psaHref,
      openInNewTab: true,
    },
  ];
}

export function resolveLgHeroButtons(
  content: Record<string, unknown>,
  fallbackDefaults?: LgHeroButton[]
): LgHeroButton[] {
  if (Array.isArray(content?.heroButtons)) {
    return content.heroButtons.map(normalizeButton);
  }
  return fallbackDefaults ? [...fallbackDefaults] : [];
}

export function getLgEyebrowColorStyle(
  content: Record<string, unknown>,
  fallbackStyle?: React.CSSProperties
): React.CSSProperties | undefined {
  const raw = content?.eyebrowColor;
  if (typeof raw === "string" && raw.trim().length > 0) {
    return { color: raw.trim() };
  }
  return fallbackStyle;
}
