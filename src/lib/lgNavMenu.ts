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

export function buildDefaultSectorNavMenu(
  pages: Array<{ pageType: string; title: string }>,
  sectorCode?: string,
  reportYear?: number
): CmsNavMenuItem[] {
  if (!sectorCode || sectorCode === "local-government") {
    return buildDefaultLgNavMenu(pages, reportYear);
  }

  const findPage = (pt: string) => pages.find((p) => p.pageType === pt);
  const usedTypes = new Set<string>();
  const addUsed = (items: Array<{ pageType: string }>) => {
    items.forEach((it) => usedTypes.add(it.pageType));
  };

  const aboutKeys = new Set(["introduction", "about", "methodology"]);
  const aboutItems = pages.filter((p) => aboutKeys.has(p.pageType));
  addUsed(aboutItems);

  const overviewItems = pages.filter(
    (p) =>
      p.pageType === "industry_overview" ||
      p.pageType === "state_territory" ||
      p.pageType.startsWith("industry_profile")
  );
  addUsed(overviewItems);

  const strategyItems = pages.filter(
    (p) =>
      p.pageType.includes("strateg") ||
      p.pageType.includes("initiatives") ||
      p.pageType.includes("project")
  );
  addUsed(strategyItems);

  const execPage = findPage("executive_summary");
  const driversPage = findPage("drivers_of_change");
  const insightsPage = findPage("workforce_insights");
  const forwardPage = findPage("looking_forward");
  [execPage, driversPage, insightsPage, forwardPage].forEach((p) => {
    if (p) usedTypes.add(p.pageType);
  });

  const menu: CmsNavMenuItem[] = [];

  if (aboutItems.length > 0) {
    menu.push({
      id: "nav-about",
      label: "About",
      children: aboutItems.map((item) => ({
        id: `sub-${item.pageType}`,
        label: item.title,
        pageType: item.pageType,
      })),
    });
  }

  if (execPage) {
    menu.push({
      id: "nav-exec",
      label: execPage.title || "Executive Summary",
      pageType: execPage.pageType,
    });
  }

  if (driversPage) {
    menu.push({
      id: "nav-drivers",
      label: driversPage.title || "Drivers of Change",
      pageType: driversPage.pageType,
    });
  }

  if (overviewItems.length > 1) {
    menu.push({
      id: "nav-overview",
      label: "Industry Overview",
      pageType: overviewItems[0].pageType,
      children: overviewItems.map((item) => ({
        id: `sub-${item.pageType}`,
        label: item.title,
        pageType: item.pageType,
      })),
    });
  } else if (overviewItems.length === 1) {
    menu.push({
      id: "nav-overview",
      label: overviewItems[0].title || "Industry Overview",
      pageType: overviewItems[0].pageType,
    });
  }

  if (insightsPage) {
    menu.push({
      id: "nav-insights",
      label: insightsPage.title || "Workforce Insights",
      pageType: insightsPage.pageType,
    });
  }

  if (strategyItems.length > 1) {
    menu.push({
      id: "nav-strategies",
      label: "Workforce Strategies",
      pageType: strategyItems[0].pageType,
      children: strategyItems.map((item) => ({
        id: `sub-${item.pageType}`,
        label: item.title,
        pageType: item.pageType,
      })),
    });
  } else if (strategyItems.length === 1) {
    menu.push({
      id: "nav-strategies",
      label: strategyItems[0].title || "Workforce Strategies",
      pageType: strategyItems[0].pageType,
    });
  }

  if (forwardPage) {
    menu.push({
      id: "nav-forward",
      label: forwardPage.title || "Looking Forward",
      pageType: forwardPage.pageType,
    });
  }

  const extraItems = pages.filter(
    (p) =>
      !usedTypes.has(p.pageType) &&
      p.pageType !== "transition" &&
      p.pageType !== "downloads" &&
      p.pageType !== "workforce_insights_detail" &&
      !p.pageType.startsWith("workforce_insight_") &&
      !p.pageType.startsWith("theme1_insight_") &&
      !p.pageType.startsWith("theme2_insight_")
  );

  if (extraItems.length > 0 && extraItems.length <= 2) {
    extraItems.forEach((item) => {
      menu.push({
        id: `nav-${item.pageType}`,
        label: item.title,
        pageType: item.pageType,
      });
    });
  } else if (extraItems.length > 2) {
    menu.push({
      id: "nav-more",
      label: "Chapters",
      children: extraItems.map((item) => ({
        id: `sub-${item.pageType}`,
        label: item.title,
        pageType: item.pageType,
      })),
    });
  }

  return menu;
}
