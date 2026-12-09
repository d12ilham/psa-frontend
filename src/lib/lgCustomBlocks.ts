import type { LgHeroButton } from "./lgHeroButtons";
import type { LgBorderSide, LgStyleProps } from "./lgStyleHelpers";

export type LgChartType = "bar" | "horizontal_bar" | "line" | "donut";

export interface LgChartStatItem {
  label: string;
  value: number;
  color?: string;
}

export interface LgStatCardItem {
  value: string;
  prefix?: string;
  suffix?: string;
  label: string;
  icon?: string;
  borderColor?: string;
  borderWidth?: number;
  borderSide?: LgBorderSide;
  headingColor?: string;
  headingSize?: string;
  textColor?: string;
  textSize?: string;
}

export interface LgCustomCardItem {
  eyebrow?: string;
  title: string;
  description: string;
  icon?: string;
  borderColor?: string;
  borderWidth?: number;
  borderSide?: LgBorderSide;
  headingColor?: string;
  headingSize?: string;
  textColor?: string;
  textSize?: string;
  buttonLabel?: string;
  linkType?: "page" | "url";
  pageType?: string;
  href?: string;
  openInNewTab?: boolean;
}

export type LgSectionElement =
  | {
      type: "heading";
      eyebrow?: string;
      eyebrowColor?: string;
      text: string;
      level?: "h2" | "h3" | "h4";
      color?: string;
      fontSize?: string;
    }
  | {
      type: "paragraph";
      text: string;
      color?: string;
      fontSize?: string;
    }
  | {
      type: "list";
      title?: string;
      items: string[];
      color?: string;
      fontSize?: string;
      bulletColor?: string;
    }
  | {
      type: "stats";
      columns?: 2 | 3 | 4;
      items: LgStatCardItem[];
    }
  | {
      type: "chart";
      title: string;
      chartType: LgChartType;
      defaultColor?: string;
      unitSuffix?: string;
      showValues?: boolean;
      items: LgChartStatItem[];
      sourceText?: string;
      headingColor?: string;
      headingSize?: string;
      textColor?: string;
      textSize?: string;
    }
  | {
      type: "cards";
      columns?: 1 | 2 | 3 | 4;
      items: LgCustomCardItem[];
    }
  | {
      type: "buttons";
      buttons: LgHeroButton[];
      align?: "left" | "center";
    }
  | {
      type: "image";
      src: string;
      alt?: string;
      caption?: string;
      align?: "left" | "center" | "right";
      size?: "sm" | "md" | "lg";
    }
  | {
      type: "callout";
      title?: string;
      text: string;
      icon?: string;
      bgColor?: string;
      borderColor?: string;
      borderWidth?: number;
      headingColor?: string;
      headingSize?: string;
      textColor?: string;
      textSize?: string;
    }
  | {
      type: "divider";
      color?: string;
    };

export type LgSectionElementType = LgSectionElement["type"];

export type LgSectionColumnLayout = "1" | "2" | "2_left" | "2_right" | "3" | "4";

export interface LgCustomSectionColumn {
  id: string;
  elements: LgSectionElement[];
}

export interface LgCustomSection {
  id: string;
  label: string;
  anchorSectionId: string;
  placement: "before" | "after";
  backgroundColor?: string;
  style?: LgStyleProps;
  columnLayout?: LgSectionColumnLayout;
  columnAlign?: "top" | "center" | "stretch";
  columns?: LgCustomSectionColumn[];
  columnStyles?: LgStyleProps[];
  elements: LgSectionElement[];
}

export function getColumnCountForLayout(
  layout?: LgSectionColumnLayout
): number {
  if (layout === "2" || layout === "2_left" || layout === "2_right") return 2;
  if (layout === "3") return 3;
  if (layout === "4") return 4;
  return 1;
}

export function getSectionColumns(
  section: LgCustomSection
): LgCustomSectionColumn[] {
  if (Array.isArray(section.columns) && section.columns.length > 0) {
    return section.columns.map((c, idx) => ({
      id: typeof c?.id === "string" && c.id ? c.id : `col_${idx + 1}`,
      elements: Array.isArray(c?.elements) ? c.elements : [],
    }));
  }
  return [{ id: "col_1", elements: Array.isArray(section.elements) ? section.elements : [] }];
}

export function resizeSectionColumns(
  section: LgCustomSection,
  nextLayout: LgSectionColumnLayout
): LgCustomSection {
  const currentCols = getSectionColumns(section);
  const nextCount = getColumnCountForLayout(nextLayout);

  if (nextCount <= 1) {
    const flattened = currentCols.flatMap((c) => c.elements);
    const { columns: _removed, columnStyles: _removedStyles, ...rest } = section;
    void _removed;
    void _removedStyles;
    return {
      ...rest,
      columnLayout: "1",
      elements: flattened,
    };
  }

  const prevStyles = Array.isArray(section.columnStyles)
    ? section.columnStyles
    : [];
  const nextColStyles: LgStyleProps[] = [];
  const nextCols: LgCustomSectionColumn[] = [];
  for (let i = 0; i < nextCount; i++) {
    const existing = currentCols[i];
    nextCols.push({
      id: existing?.id || `col_${i + 1}`,
      elements: existing ? [...existing.elements] : [],
    });
    nextColStyles.push(prevStyles[i] ? { ...prevStyles[i] } : {});
  }

  // Merge any elements from dropped trailing columns into the last kept column
  if (currentCols.length > nextCount) {
    const overflow = currentCols.slice(nextCount).flatMap((c) => c.elements);
    nextCols[nextCount - 1] = {
      ...nextCols[nextCount - 1],
      elements: [...nextCols[nextCount - 1].elements, ...overflow],
    };
  }

  return {
    ...section,
    columnLayout: nextLayout,
    columns: nextCols,
    columnStyles: nextColStyles,
    elements: [],
  };
}

export type LgSectionPreset =
  | "blank"
  | "text_callout"
  | "stats"
  | "chart"
  | "cards"
  | "media";

export function getHiddenSections(content?: Record<string, unknown>): string[] {
  if (!content || !Array.isArray(content.hiddenSections)) return [];
  return content.hiddenSections.filter(
    (s): s is string => typeof s === "string" && s.trim().length > 0
  );
}

export function getCustomSections(
  content?: Record<string, unknown>
): LgCustomSection[] {
  if (!content || !Array.isArray(content.customSections)) return [];
  return content.customSections.filter(
    (s): s is LgCustomSection =>
      Boolean(s && typeof s === "object" && typeof (s as LgCustomSection).id === "string")
  );
}

export function getSectionExtras(
  content: Record<string, unknown> | undefined,
  sectionId: string
): LgSectionElement[] {
  if (!content || !content.sectionExtras || typeof content.sectionExtras !== "object") {
    return [];
  }
  const list = (content.sectionExtras as Record<string, unknown>)[sectionId];
  return Array.isArray(list) ? (list as LgSectionElement[]) : [];
}

export function createDefaultElement(
  type: LgSectionElementType
): LgSectionElement {
  switch (type) {
    case "heading":
      return {
        type: "heading",
        eyebrow: "",
        text: "New Section Heading",
        level: "h2",
      };
    case "paragraph":
      return {
        type: "paragraph",
        text: "Add paragraph content here. Use **double stars** to highlight in green or *single stars* for italics.",
      };
    case "list":
      return {
        type: "list",
        title: "",
        items: ["First key point", "Second key point"],
      };
    case "stats":
      return {
        type: "stats",
        columns: 3,
        items: [
          { value: "218,000", label: "Workforce Employees" },
          { value: "4", label: "Drivers of Change" },
          { value: "9", label: "Megatrends" },
        ],
      };
    case "chart":
      return {
        type: "chart",
        title: "Workforce Statistics",
        chartType: "bar",
        defaultColor: "#8AC900",
        unitSuffix: "",
        showValues: true,
        items: [
          { label: "2023", value: 195000, color: "#9CAA54" },
          { label: "2024", value: 204000, color: "#8AC900" },
          { label: "2025", value: 212000, color: "#598303" },
          { label: "2026", value: 218000, color: "#046D2A" },
        ],
        sourceText: "Source: Public Skills Australia analysis.",
      };
    case "cards":
      return {
        type: "cards",
        columns: 2,
        items: [
          {
            eyebrow: "KEY INSIGHT",
            title: "First Highlight Card",
            description: "Describe this focus area or initiative.",
            borderColor: "#9CAA54",
          },
          {
            eyebrow: "NEXT STEP",
            title: "Second Highlight Card",
            description: "Add details, links, or custom card colours.",
            borderColor: "#046D2A",
          },
        ],
      };
    case "buttons":
      return {
        type: "buttons",
        align: "left",
        buttons: [
          {
            label: "Explore More",
            variant: "primary",
            icon: "arrow",
            linkType: "page",
            pageType: "executive_summary",
          },
        ],
      };
    case "image":
      return {
        type: "image",
        src: "/images/reports/workforce-insights.png",
        alt: "Report visual",
        caption: "",
        align: "center",
        size: "md",
      };
    case "callout":
      return {
        type: "callout",
        title: "Key Highlight",
        text: "Highlight an important workforce takeaway, policy note, or sector update.",
        bgColor: "#F0F5DF",
        borderColor: "#9CAA54",
      };
    case "divider":
      return { type: "divider" };
  }
}

export function createPresetSection(
  preset: LgSectionPreset,
  anchorSectionId: string,
  placement: "before" | "after" = "after",
  customTitle?: string,
  columnLayout: LgSectionColumnLayout = "1"
): LgCustomSection {
  const id = `custom_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;

  let label = customTitle?.trim() || "";
  let elements: LgSectionElement[] = [];

  switch (preset) {
    case "text_callout":
      label = label || "Text & Callout Section";
      elements = [
        {
          type: "heading",
          eyebrow: "INSIGHT HIGHLIGHT",
          text: label,
          level: "h2",
        },
        createDefaultElement("paragraph"),
        createDefaultElement("callout"),
      ];
      break;
    case "stats":
      label = label || "Key Stats Highlight";
      elements = [
        { type: "heading", eyebrow: "AT A GLANCE", text: label, level: "h2" },
        createDefaultElement("stats"),
      ];
      break;
    case "chart":
      label = label || "Interactive Chart";
      elements = [createDefaultElement("chart")];
      break;
    case "cards":
      label = label || "Feature Cards";
      elements = [
        { type: "heading", text: label, level: "h2" },
        createDefaultElement("cards"),
      ];
      break;
    case "media":
      label = label || "Media & Links";
      elements = [
        { type: "heading", text: label, level: "h2" },
        createDefaultElement("paragraph"),
        createDefaultElement("image"),
        createDefaultElement("buttons"),
      ];
      break;
    case "blank":
    default: {
      const colCount = getColumnCountForLayout(columnLayout);
      label = label || (colCount > 1 ? `${colCount}-Column Section` : "Blank Section");
      if (colCount > 1) {
        const columns: LgCustomSectionColumn[] = Array.from(
          { length: colCount },
          (_, i) => ({
            id: `col_${i + 1}`,
            elements: [],
          })
        );
        return {
          id,
          label,
          anchorSectionId,
          placement,
          columnLayout,
          columns,
          elements: [],
        };
      }
      elements = [];
      break;
    }
  }

  return {
    id,
    label,
    anchorSectionId,
    placement,
    columnLayout: "1",
    elements,
  };
}
