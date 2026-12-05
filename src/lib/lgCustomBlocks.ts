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

export interface LgCustomSection {
  id: string;
  label: string;
  anchorSectionId: string;
  placement: "before" | "after";
  backgroundColor?: string;
  style?: LgStyleProps;
  elements: LgSectionElement[];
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
  customTitle?: string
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
    default:
      label = label || "Custom Section";
      elements = [
        { type: "heading", text: label, level: "h2" },
        createDefaultElement("paragraph"),
      ];
      break;
  }

  return {
    id,
    label,
    anchorSectionId,
    placement,
    elements,
  };
}
