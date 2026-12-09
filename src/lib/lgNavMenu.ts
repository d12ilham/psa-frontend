import type { CmsNavMenuItem } from "@/lib/cmsApi";

export function buildDefaultLgNavMenu(
  pages: Array<{ pageType: string; title: string }>,
  reportYear?: number
): CmsNavMenuItem[] {
  const findPage = (pt: string) => pages.find((p) => p.pageType === pt);

  const lgAboutKeys = new Set(["introduction", "about", "methodology"]);
  const lgOverviewKeys = new Set([
    "industry_overview",
    "state_territory",
    "industry_profile",
  ]);
  const lgStrategyKeys = new Set([
    "workforce_strategies",
    "update_2025_strategies",
    "existing_strategies",
    "federal_initiatives",
  ]);
  const lgKnownKeys = new Set([
    ...lgAboutKeys,
    "executive_summary",
    "drivers_of_change",
    ...lgOverviewKeys,
    "workforce_insights",
    ...lgStrategyKeys,
    "looking_forward",
    "downloads",
    "transition",
    "workforce_insights_detail",
  ]);

  const lgAboutItems = pages.filter((p) => lgAboutKeys.has(p.pageType));
  const lgOverviewItems = pages.filter((p) => lgOverviewKeys.has(p.pageType));
  const lgStrategyItems = pages.filter((p) => lgStrategyKeys.has(p.pageType));
  const lgExtraItems = pages.filter(
    (p) =>
      !lgKnownKeys.has(p.pageType) &&
      !/^theme[12]_insight_\d+$/i.test(p.pageType)
  );

  const lgExecPage = findPage("executive_summary");
  const lgDriversPage = findPage("drivers_of_change");
  const lgInsightsPage = findPage("workforce_insights");
  const lgForwardPage = findPage("looking_forward");

  const menu: CmsNavMenuItem[] = [];

  if (lgAboutItems.length > 0) {
    menu.push({
      id: "nav-about",
      label: "About",
      children: lgAboutItems.map((item) => ({
        id: `sub-${item.pageType}`,
        label: item.title,
        pageType: item.pageType,
      })),
    });
  }

  if (lgExecPage) {
    menu.push({
      id: "nav-exec",
      label: lgExecPage.title || "Executive Summary",
      pageType: lgExecPage.pageType,
    });
  }

  if (lgDriversPage) {
    menu.push({
      id: "nav-drivers",
      label: lgDriversPage.title || "Drivers of Change",
      pageType: lgDriversPage.pageType,
    });
  }

  if (lgOverviewItems.length > 0) {
    menu.push({
      id: "nav-overview",
      label: "Industry Overview",
      pageType: lgOverviewItems[0].pageType,
      children: lgOverviewItems.map((item) => ({
        id: `sub-${item.pageType}`,
        label: item.title,
        pageType: item.pageType,
        highlight: item.pageType === "state_territory",
      })),
    });
  }

  if (lgInsightsPage) {
    menu.push({
      id: "nav-insights",
      label: lgInsightsPage.title || "Workforce Insights",
      pageType: lgInsightsPage.pageType,
    });
  }

  if (lgStrategyItems.length > 0) {
    menu.push({
      id: "nav-strategies",
      label: "Workforce Strategies",
      pageType: lgStrategyItems[0].pageType,
      children: lgStrategyItems.map((item) => ({
        id: `sub-${item.pageType}`,
        label:
          item.pageType === "workforce_strategies" && !item.title && reportYear
            ? `${reportYear} Proposed Strategies`
            : item.title,
        pageType: item.pageType,
      })),
    });
  }

  if (lgForwardPage) {
    menu.push({
      id: "nav-forward",
      label: lgForwardPage.title || "Looking Forward",
      pageType: lgForwardPage.pageType,
    });
  }

  if (lgExtraItems.length > 0) {
    menu.push({
      id: "nav-more",
      label: "More",
      children: lgExtraItems.map((item) => ({
        id: `sub-${item.pageType}`,
        label: item.title,
        pageType: item.pageType,
      })),
    });
  }

  return menu;
}
