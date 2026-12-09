import type { AustraliaMapColors } from "@/components/common/AustraliaInteractiveMap";
import type { LgSectionElement } from "./lgCustomBlocks";
import type { LgStyleProps } from "./lgStyleHelpers";

type JsonObj = Record<string, unknown>;

export const DEFAULT_LG_STATE_ORDER = [
  "NSW",
  "NT",
  "QLD",
  "SA",
  "TAS",
  "VIC",
  "WA",
];

export interface LgStateMapColors extends AustraliaMapColors {
  containerBg?: string;
  nsBg?: string;
  nsText?: string;
  rBg?: string;
  rText?: string;
  sBg?: string;
  sText?: string;
  compareSidebarBg?: string;
  employeesBarColor?: string;
  councilsBarColor?: string;
}

export interface LgNationalKpiCard extends LgStyleProps {
  id: string;
  value: string;
  suffix?: string;
  secondaryValue?: string;
  secondarySuffix?: string;
  secondaryColor?: string;
  label: string;
  footnoteNum?: string;
  sourceText?: string;
  sourceLinkText?: string;
  sourceUrl?: string;
  sourceAfterText?: string;
  valueColor?: string;
}

export interface LgStateTerritoryMetrics {
  singleTabLabel: string;
  compareTabLabel: string;
  selectorHeading: string;
  nationalMapTitle: string;
  nationalMapNote: string;
  stateEmployeesSource: string;
  nationalTableTitle: string;
  nationalTableDescription: string;
  nationalTableSource: string;
  compareNationalEmployees: string;
  compareEmployeesLabel: string;
  compareFemalePct: string;
  compareMalePct: string;
  compareFirstNationsPct: string;
  compareFirstNationsSuffix: string;
  compareSidebarIcon: string;
  employeesChartTitle: string;
  employeesChartSource: string;
  employeesChartCaption: string;
  employeesChartSort: "value" | "order";
  councilsChartTitle: string;
  councilsChartSource: string;
  councilsChartCaption: string;
  councilsChartSort: "value" | "order";
  compareTableTitle: string;
  compareTableParagraphs: string[];
  stateBadgeLabel: string;
  section1Title: string;
  section1BoxTitle: string;
  section1Source: string;
  section2Title: string;
  section2Source: string;
  section3Title: string;
  section3BoxTitle: string;
  section3Description: string;
  zoomedMapNote: string;
}

function asStr(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function nonEmpty(v: unknown, fallback: string): string {
  return typeof v === "string" && v.trim().length > 0 ? v : fallback;
}

export function getLgStateOrder(content?: JsonObj): string[] {
  const statesData =
    content?.statesData &&
    typeof content.statesData === "object" &&
    !Array.isArray(content.statesData)
      ? (content.statesData as Record<string, unknown>)
      : {};
  const dataKeys = Object.keys(statesData).map((k) => k.toUpperCase());

  const rawOrder = Array.isArray(content?.stateOrder)
    ? (content?.stateOrder as unknown[])
        .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
        .map((s) => s.trim().toUpperCase())
    : null;

  if (rawOrder && rawOrder.length > 0) {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const code of rawOrder) {
      if (!seen.has(code)) {
        seen.add(code);
        out.push(code);
      }
    }
    for (const k of dataKeys) {
      if (!seen.has(k)) {
        seen.add(k);
        out.push(k);
      }
    }
    return out;
  }

  if (dataKeys.length === 0) {
    return [...DEFAULT_LG_STATE_ORDER];
  }

  const out: string[] = [];
  const seen = new Set<string>();
  for (const code of DEFAULT_LG_STATE_ORDER) {
    if (dataKeys.includes(code) && !seen.has(code)) {
      seen.add(code);
      out.push(code);
    }
  }
  for (const k of dataKeys) {
    if (!seen.has(k)) {
      seen.add(k);
      out.push(k);
    }
  }
  return out;
}

export function getLgStateMapColors(content?: JsonObj): LgStateMapColors {
  const raw =
    content?.mapColors &&
    typeof content.mapColors === "object" &&
    !Array.isArray(content.mapColors)
      ? (content.mapColors as Record<string, unknown>)
      : {};

  const pick = (k: keyof LgStateMapColors): string | undefined => {
    const v = raw[k];
    return typeof v === "string" && v.trim().length > 0 ? v.trim() : undefined;
  };

  return {
    stateFill: pick("stateFill"),
    hoverFill: pick("hoverFill"),
    dimmedFill: pick("dimmedFill"),
    badgeBg: pick("badgeBg"),
    badgeText: pick("badgeText"),
    labelColor: pick("labelColor"),
    borderColor: pick("borderColor"),
    containerBg: pick("containerBg"),
    nsBg: pick("nsBg"),
    nsText: pick("nsText"),
    rBg: pick("rBg"),
    rText: pick("rText"),
    sBg: pick("sBg"),
    sText: pick("sText"),
    compareSidebarBg: pick("compareSidebarBg"),
    employeesBarColor: pick("employeesBarColor"),
    councilsBarColor: pick("councilsBarColor"),
  };
}

export function getLgNationalKpiCards(content?: JsonObj): LgNationalKpiCard[] {
  if (Array.isArray(content?.nationalKpiCards)) {
    return (content.nationalKpiCards as JsonObj[]).map((raw, idx) => ({
      id: nonEmpty(raw?.id, `kpi-${idx + 1}`),
      value: asStr(raw?.value, "0"),
      suffix: asStr(raw?.suffix),
      secondaryValue: asStr(raw?.secondaryValue),
      secondarySuffix: asStr(raw?.secondarySuffix),
      secondaryColor: asStr(raw?.secondaryColor),
      label: asStr(raw?.label),
      footnoteNum: asStr(raw?.footnoteNum),
      sourceText: asStr(raw?.sourceText),
      sourceLinkText: asStr(raw?.sourceLinkText),
      sourceUrl: asStr(raw?.sourceUrl),
      sourceAfterText: asStr(raw?.sourceAfterText),
      valueColor: asStr(raw?.valueColor),
      borderColor: asStr(raw?.borderColor) || undefined,
      borderWidth:
        typeof raw?.borderWidth === "number" ? raw.borderWidth : undefined,
      borderSide:
        raw?.borderSide === "all" ||
        raw?.borderSide === "top" ||
        raw?.borderSide === "left"
          ? raw.borderSide
          : undefined,
      headingColor: asStr(raw?.headingColor) || undefined,
      headingSize: asStr(raw?.headingSize) || undefined,
      textColor: asStr(raw?.textColor) || undefined,
      textSize: asStr(raw?.textSize) || undefined,
    }));
  }

  const absUrl = asStr(content?.absSourceUrl);
  const algaUrl = asStr(content?.algaSurveyUrl);

  return [
    {
      id: "kpi-employees",
      value: "218,000",
      suffix: "",
      label: "Local Government employees as of June 2025",
      footnoteNum: "25",
      sourceText: "ABS,",
      sourceLinkText: "Public Sector Employment and Earnings",
      sourceUrl: absUrl,
      sourceAfterText: ", 2025, Table 1.",
    },
    {
      id: "kpi-gender",
      value: "49.1",
      suffix: "% Female",
      valueColor: "#9CAA54",
      secondaryValue: "50.9",
      secondarySuffix: "% Male",
      label: "National Workforce Composition",
      footnoteNum: "26",
      sourceText: "ALGA,",
      sourceLinkText:
        "2022 Local Government Workforce Skills and Capability Survey",
      sourceUrl: algaUrl,
      sourceAfterText: ", 2022, Table D2.",
    },
    {
      id: "kpi-first-nations",
      value: "8.2",
      suffix: "%",
      label: "National workforce identifies as First Nations",
      footnoteNum: "26",
      sourceText: "ALGA,",
      sourceLinkText:
        "2022 Local Government Workforce Skills and Capability Survey",
      sourceUrl: algaUrl,
      sourceAfterText: ", 2022, Table D2.",
    },
  ];
}

export function getLgNationalMetrics(
  content?: JsonObj
): LgStateTerritoryMetrics {
  const m =
    content?.nationalMetrics &&
    typeof content.nationalMetrics === "object" &&
    !Array.isArray(content.nationalMetrics)
      ? (content.nationalMetrics as JsonObj)
      : {};

  const compareParas = Array.isArray(m.compareTableParagraphs)
    ? (m.compareTableParagraphs as unknown[]).filter(
        (p): p is string => typeof p === "string"
      )
    : [
        "This table brings together the top occupation shortages identified through the Local Government Skills Audit for each state and territory. Numbers 1–5 show an occupation’s position in that jurisdiction’s list. The lists were compiled state by state; the row order does not represent an agreed national priority ranking.",
        "The AUS column shows the Australia-wide Jobs and Skills Australia Occupational Shortage List (OSL) rating. Badge colours show the corresponding national or state/territory OSL rating: green = NS (No Shortage), yellow = R (Regional Shortage), and orange = S (Shortage). A dash (–) means the occupation was not identified in that jurisdiction’s top shortage list; it does not mean No Shortage.",
      ];

  return {
    singleTabLabel: nonEmpty(m.singleTabLabel, "Single state"),
    compareTabLabel: nonEmpty(m.compareTabLabel, "Compare all states"),
    selectorHeading: nonEmpty(m.selectorHeading, "CHOOSE A STATE OR TERRITORY"),
    nationalMapTitle: nonEmpty(m.nationalMapTitle, "National"),
    nationalMapNote: nonEmpty(
      m.nationalMapNote,
      "Source: Australian Bureau of Statistics (ABS), Public sector employment and earnings, 2025, Table 2 · state and territory Local Government associations (see state profiles for full references)."
    ),
    stateEmployeesSource: nonEmpty(
      m.stateEmployeesSource,
      "ABS, Public sector employment and earnings, 2025, Table 2"
    ),
    nationalTableTitle: nonEmpty(
      m.nationalTableTitle,
      "National Occupation Shortage Comparison"
    ),
    nationalTableDescription: nonEmpty(
      m.nationalTableDescription,
      "Occupations identified in shortage through the Local Government Skills Audit, compared against the Jobs and Skills Australia Occupational Shortage List (OSL) — Australia-wide and by state and territory."
    ),
    nationalTableSource: nonEmpty(
      m.nationalTableSource,
      "Source: Local Government Skills Audit, 2026 · Jobs and Skills Australia Occupational Shortage List (OSL). Open a state or territory profile for the full shortage matrix."
    ),
    compareNationalEmployees: nonEmpty(m.compareNationalEmployees, "218000"),
    compareEmployeesLabel: nonEmpty(
      m.compareEmployeesLabel,
      "employees as of June 2025"
    ),
    compareFemalePct: nonEmpty(m.compareFemalePct, "49.1"),
    compareMalePct: nonEmpty(m.compareMalePct, "50.9"),
    compareFirstNationsPct: nonEmpty(m.compareFirstNationsPct, "8.2"),
    compareFirstNationsSuffix: nonEmpty(
      m.compareFirstNationsSuffix,
      "% identify as First Nations"
    ),
    compareSidebarIcon: nonEmpty(
      m.compareSidebarIcon,
      "/images/reports/national-workforce-icon.png"
    ),
    employeesChartTitle: nonEmpty(
      m.employeesChartTitle,
      "Employees by state and territory"
    ),
    employeesChartSource: nonEmpty(
      m.employeesChartSource,
      "SOURCE: ABS, PUBLIC SECTOR EMPLOYMENT AND EARNINGS, 2025, TABLE 2"
    ),
    employeesChartCaption: nonEmpty(
      m.employeesChartCaption,
      "Figure: Local Government employees by state and territory, June 2025. Select any bar to open that state's profile."
    ),
    employeesChartSort: m.employeesChartSort === "order" ? "order" : "value",
    councilsChartTitle: nonEmpty(
      m.councilsChartTitle,
      "Councils by state and territory"
    ),
    councilsChartSource: nonEmpty(
      m.councilsChartSource,
      "SOURCE: STATE AND TERRITORY LOCAL GOVERNMENT ASSOCIATIONS"
    ),
    councilsChartCaption: nonEmpty(
      m.councilsChartCaption,
      "Figure: Local councils by state and territory. Select any bar to open that state's profile."
    ),
    councilsChartSort: m.councilsChartSort === "order" ? "order" : "value",
    compareTableTitle: nonEmpty(
      m.compareTableTitle,
      "Top Occupation Shortages Comparison by State and Territory"
    ),
    compareTableParagraphs: compareParas,
    stateBadgeLabel: nonEmpty(m.stateBadgeLabel, "LOCAL GOVERNMENT"),
    section1Title: nonEmpty(m.section1Title, "Skills Audit List"),
    section1BoxTitle: nonEmpty(
      m.section1BoxTitle,
      "TOP 5 OCCUPATIONAL SHORTAGES"
    ),
    section1Source: nonEmpty(
      m.section1Source,
      "Source : Local Government Skills Audit consultations, 2026."
    ),
    section2Title: nonEmpty(
      m.section2Title,
      "Validation against the Jobs and Skills Australia Occupation Shortage List (OSL)"
    ),
    section2Source: nonEmpty(
      m.section2Source,
      "Source: Local Government Skills Audit, 2026 · JSA Occupational Shortage List (OSL)."
    ),
    section3Title: nonEmpty(
      m.section3Title,
      "Relevant Local Government-specific Occupations List"
    ),
    section3BoxTitle: nonEmpty(
      m.section3BoxTitle,
      "LOCAL GOVERNMENT SPECIFIC OCCUPATIONAL SHORTAGES"
    ),
    section3Description: nonEmpty(
      m.section3Description,
      "Occupations in shortage specific to Local Government when compared with the National Occupation Shortage List:"
    ),
    zoomedMapNote: nonEmpty(
      m.zoomedMapNote,
      "Zoomed in from the national map — switch jurisdictions with the selector above, or return to National for the Australia-wide dashboard."
    ),
  };
}

export function getLgTabHiddenBlocks(
  content: JsonObj | undefined,
  tabKey: string
): string[] {
  const map = content?.tabHiddenBlocks;
  if (!map || typeof map !== "object" || Array.isArray(map)) return [];
  const raw = (map as Record<string, unknown>)[tabKey];
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (s): s is string => typeof s === "string" && s.trim().length > 0
  );
}

export function getLgTabExtras(
  content: JsonObj | undefined,
  tabKey: string
): LgSectionElement[] {
  const map = content?.tabExtras;
  if (!map || typeof map !== "object" || Array.isArray(map)) return [];
  const raw = (map as Record<string, unknown>)[tabKey];
  return Array.isArray(raw) ? (raw as LgSectionElement[]) : [];
}
