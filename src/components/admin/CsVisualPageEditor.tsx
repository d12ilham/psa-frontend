"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookmarkPlus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  ExternalLink,
  FileText,
  History,
  ListChecks,
  Monitor,
  MoreHorizontal,
  MousePointerClick,
  Palette,
  PanelLeft,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  Trash2,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { CorrectionalServicesCmsPageView } from "@/components/cms/CorrectionalServicesCmsViews";
import { LgHeroActionButtons, LgRichInline } from "@/components/cms/LgHeroActionButtons";
import { CmsBlockThemeProvider } from "@/components/cms/CmsBlockThemeContext";
import { UniversalCustomPageView } from "@/components/cms/UniversalCustomPageView";
import { resolveCmsBlockPalette } from "@/lib/cmsBlockTheme";
import {
  LgBuilderContentProvider,
  LgCustomSectionSlot,
} from "@/components/cms/LgCustomBlocksRenderer";
import {
  EditableBlock,
  VisualEditProvider,
} from "@/components/cms/VisualEditContext";
import {
  FriendlyColorPresetPicker,
  FriendlyImagePicker,
  FriendlyPageLinkSelect,
  FriendlyPdfPicker,
  SimpleRichTextTip,
} from "@/components/admin/LgVisualPickers";
import { LgHeroButtonsField } from "@/components/admin/LgHeroButtonsField";
import {
  LgAddSectionModal,
  LgCustomSectionForm,
  LgElementsListEditor,
} from "@/components/admin/LgCustomSectionEditor";
import { LgSectionStylePanel } from "@/components/admin/LgSectionStylePanel";
import {
  getLgBorderStyle,
  getLgHeadingStyle,
  getLgTextStyle,
  getSectionStyleObj,
} from "@/lib/lgStyleHelpers";
import {
  getLgEyebrowColorStyle,
  resolveLgHeroButtons,
} from "@/lib/lgHeroButtons";
import {
  getCustomSections,
  getHiddenSections,
  getSectionExtras,
  type LgCustomSection,
  type LgSectionElement,
} from "@/lib/lgCustomBlocks";
import FootnotesSourcesEditor from "@/components/admin/FootnotesSourcesEditor";
import { SITE_SETTINGS } from "@/config/reports/sectors";
import {
  createSavedTemplate,
  getChapterPageRevisions,
  resolveCmsAssetUrl,
  restoreChapterPageRevision,
  type CmsChapterPage,
  type CmsChapterPageRevision,
  type CmsFootnote,
  type CmsReport,
  type CmsSiteSettings,
  type CtaColours,
  type PublicReportPageResponse,
  type ResolvedThemeTokens,
} from "@/lib/cmsApi";
import {
  ConfirmModal,
  RichTextArea,
  RichTextFootnotesContext,
} from "@/components/admin/AdminUiHelpers";
import { CsvTableImportModal } from "@/components/admin/CsvTableImportModal";

const FALLBACK_CS_CTA_COLOURS: CtaColours = {
  primaryBg: "#8AC900",
  primaryText: "#252D02",
  hoverBg: "#699A05",
  hoverText: "#FFFFFF",
  downloadBg: "#046D2A",
  downloadText: "#FFFFFF",
};

type JsonObj = Record<string, unknown>;
type ViewMode = "visual" | "form";

export interface CsSectionDef {
  id: string;
  label: string;
}

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function arr<T = JsonObj>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

function num(v: unknown, fallback = 0): number {
  return typeof v === "number" && !Number.isNaN(v) ? v : fallback;
}

function resolveCsTemplateKey(pageType: string, csTemplate?: string): string {
  if (pageType === "transition") return "transition";
  const raw = csTemplate || pageType;
  switch (raw) {
    case "industry_profile_community":
    case "industry_profile":
      return raw === "industry_profile" && !csTemplate ? "data_story" : raw;
    case "workforce_insights":
    case "workforce_insights_intro":
      return "workforce_insights_intro";
    case "workforce_insights_2026":
    case "workforce_insights_detail":
    case "workforce_insights_overview":
      return "workforce_insights_overview";
    case "workforce_insights_skills_capabilities":
    case "workforce_insights_specialisations":
    case "workforce_insights_career_pathways":
    case "insight_detail":
      return "insight_detail";
    case "update_2024_strategies":
    case "update_2025_strategies":
    case "strategy_update_hub":
      return "strategy_update_hub";
    case "update_2024_demand_management":
    case "update_2024_workforce_mobility":
    case "update_2025_training_pathways":
    case "update_2025_first_nations_participation":
    case "strategy_project_detail":
      return "strategy_project_detail";
    default:
      return raw;
  }
}

function getCsTemplateDisplayName(key: string, reportYear = 2026): string {
  const prevYear = reportYear - 1;
  const nextYear = reportYear + 1;
  const names: Record<string, string> = {
    transition: "Landing / Transition Page",
    introduction: "Introduction & Report Structure",
    about: "About Public Skills Australia",
    methodology: "Methodology & Governance",
    executive_summary: "Executive Summary",
    drivers_of_change: "Drivers of Change & Megatrends",
    industry_overview: "Industry-Sector Overview",
    data_story: "Data Story & Charts",
    industry_profile_community: "Community Corrections Data Story",
    industry_profile_presentation: "Industry Profile Presentation Reader",
    state_territory: "State & Territory Profile",
    workforce_insights_intro: "Community Corrections Intro",
    workforce_insights_overview: "Workforce Insights Overview",
    insight_detail: "Workforce Insight Detail",
    workforce_strategies: `${reportYear} Proposed Workforce Strategy`,
    strategy_update_hub: `Update on ${prevYear - 1} / ${prevYear} Strategies`,
    strategy_project_detail: "Strategy Project Detail",
    existing_strategies: "Existing Industry-Sector Strategies",
    federal_initiatives: "Federal Government Initiatives",
    looking_forward: `Looking Forward (${nextYear} & Beyond)`,
    downloads: "Downloads & Previous Reports",
    custom_page: "Custom Visual Page",
  };
  return names[key] || "Correctional Services Chapter";
}

export function getCsSectionsForPage(
  pageType: string,
  csTemplate?: string,
  reportYear = 2026
): CsSectionDef[] {
  const nextYear = reportYear + 1;
  const key = resolveCsTemplateKey(pageType, csTemplate);
  switch (key) {
    case "transition":
      return [
        { id: "hero", label: "Headline & Intro Prompt" },
        { id: "intro_card", label: "Introduction Card" },
        { id: "exec_card", label: "Executive Summary Card" },
      ];
    case "introduction":
      return [
        { id: "hero", label: "Hero & Action Buttons" },
        { id: "glance", label: "At A Glance Stats" },
        { id: "structure", label: "Report Structure Cards" },
        { id: "banners", label: "About & Methodology Banners" },
      ];
    case "about":
      return [
        { id: "hero", label: "About Hero & Partnership" },
        { id: "cards", label: "Core Functions Cards" },
        { id: "commitment", label: "Our Commitment Box" },
        { id: "footnotes", label: "Sources & Footnotes" },
      ];
    case "methodology":
      return [
        { id: "hero", label: "Methodology Intro" },
        { id: "consultation", label: "Consultation & Research Process" },
        { id: "governance", label: "Governance Process" },
        { id: "bottom_cards", label: "Data Sources & Thanks" },
      ];
    case "drivers_of_change":
      return [
        { id: "hero", label: "Drivers Intro & Diagram" },
        { id: "drivers", label: "Four Key Drivers" },
        { id: "megatrends", label: "Nine Megatrends" },
        { id: "footnotes", label: "Sources & Footnotes" },
      ];
    case "executive_summary":
      return [
        { id: "hero", label: "Hero & Flow Graphics" },
        { id: "drivers_banner", label: "Drivers of Change Banner" },
        { id: "themes", label: "Theme & Three Insights" },
        { id: "strategies", label: "Proposed Workforce Strategy" },
        { id: "looking_forward", label: "Looking Forward Summary" },
        { id: "footnotes", label: "Footnotes & Sources" },
      ];
    case "industry_overview":
      return [
        { id: "hero", label: "Overview Hero & KPI Grid" },
        { id: "stories", label: "Trend Data Story Cards" },
        { id: "footnotes", label: "Sources & Footnotes" },
      ];
    case "data_story":
    case "industry_profile_community":
      return [
        { id: "hero", label: "Data Story Header" },
        { id: "charts", label: "Data Story Charts" },
        { id: "footnotes", label: "Footnotes & Sources" },
      ];
    case "industry_profile_presentation":
      return [
        { id: "hero", label: "Presentation Header" },
        { id: "reader", label: "Interactive Charts & Maps Reader" },
        { id: "footnotes", label: "Sources & Footnotes" },
      ];
    case "workforce_insights_intro":
      return [
        { id: "hero", label: "Community Corrections Intro Hero" },
        { id: "groups", label: "Challenges & Projects" },
        { id: "footnotes", label: "Sources & Footnotes" },
      ];
    case "workforce_insights_overview":
      return [
        { id: "hero", label: "Workforce Insights Hero" },
        { id: "themes", label: "Theme & Insight Cards" },
        { id: "challenges", label: "Training Package Challenges" },
        { id: "footnotes", label: "Sources & Footnotes" },
      ];
    case "insight_detail":
      return [
        { id: "header", label: "Insight Hero Banner" },
        { id: "bands", label: "Insight Content Bands" },
        { id: "footnotes", label: "Sources & Footnotes" },
      ];
    case "workforce_strategies":
      return [
        { id: "hero", label: "Strategies Hero Header" },
        { id: "strategies", label: "Proposed Strategies Cards" },
        { id: "footnotes", label: "Sources & Footnotes" },
      ];
    case "strategy_update_hub":
      return [
        { id: "hero", label: "Update Hub Hero" },
        { id: "challenges", label: "Workforce Challenges" },
        { id: "projects", label: "Projects" },
      ];
    case "strategy_project_detail":
      return [
        { id: "hero", label: "Project Hero" },
        { id: "aims", label: "Project Aims" },
        { id: "priorities", label: "Strategic Priorities" },
        { id: "parts", label: "Report Parts" },
        { id: "table", label: "Findings & Recommendations Table" },
        { id: "recommendations", label: "Recommendations Cards" },
        { id: "progress", label: "Next Steps / Progress Update" },
      ];
    case "existing_strategies":
      return [
        { id: "hero", label: "Existing Strategies Hero" },
        { id: "strategies", label: "Jurisdiction Strategies Reader" },
      ];
    case "federal_initiatives":
      return [
        { id: "hero", label: "Federal Initiatives Hero" },
        { id: "initiatives", label: "Federal Initiatives Reader" },
      ];
    case "looking_forward":
      return [
        { id: "hero", label: `Looking Forward (${nextYear} & Beyond)` },
        { id: "cards", label: "Broader & Emerging Priorities" },
        { id: "summary_box", label: "Closing Callout & Actions" },
      ];
    case "downloads":
      return [
        { id: "hero", label: "Downloads Hero Header" },
        { id: "full_report", label: "Full Report PDF Card" },
        { id: "previous_reports", label: "Previous Reports Card" },
      ];
    case "state_territory":
      return [
        { id: "header", label: "State Profile Header" },
        { id: "states", label: "Jurisdiction Profiles" },
        { id: "footnotes", label: "Sources & Footnotes" },
      ];
    case "custom_page":
      return [
        { id: "hero", label: "Page Header & Intro" },
        { id: "footnotes", label: "Footnotes & Sources" },
      ];
    default:
      return [{ id: "footnotes", label: "Sources & Footnotes" }];
  }
}

/* ── Compact Form Field Helpers ── */
function FLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
      {children}
    </label>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] bg-white text-sm text-[#252D02] focus:outline-none focus:ring-2 focus:ring-[#8AC900]"
    />
  );
}

function TextArea({
  value,
  onChange,
  rows = 3,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <RichTextArea
      rows={rows}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
    />
  );
}

function StringArrayField({
  label,
  items,
  onChange,
  addLabel = "Add Item",
  multiline = true,
}: {
  label: string;
  items: string[];
  onChange: (next: string[]) => void;
  addLabel?: string;
  multiline?: boolean;
}) {
  const update = (i: number, val: string) => {
    const copy = [...items];
    copy[i] = val;
    onChange(copy);
  };
  const move = (i: number, dir: -1 | 1) => {
    const t = i + dir;
    if (t < 0 || t >= items.length) return;
    const copy = [...items];
    const [m] = copy.splice(i, 1);
    copy.splice(t, 0, m);
    onChange(copy);
  };
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <FLabel>
          {label} ({items.length})
        </FLabel>
        <button
          type="button"
          onClick={() => onChange([...items, ""])}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer hover:bg-[#F0F5DF]"
        >
          <Plus className="w-3 h-3" /> {addLabel}
        </button>
      </div>
      {multiline && items.length > 0 && <SimpleRichTextTip />}
      {items.map((item, i) => (
        <div key={i} className="flex items-start gap-1.5">
          <div className="flex-1 min-w-0">
            {multiline ? (
              <RichTextArea
                rows={3}
                value={item}
                onChange={(v) => update(i, v)}
              />
            ) : (
              <TextInput value={item} onChange={(v) => update(i, v)} />
            )}
          </div>
          <div className="flex flex-col gap-1 shrink-0 pt-1">
            <button
              type="button"
              disabled={i === 0}
              onClick={() => move(i, -1)}
              className="p-1 rounded border border-[#E5E8DA] bg-white text-[#535862] disabled:opacity-30 cursor-pointer"
              title="Move up"
            >
              <ChevronUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              disabled={i === items.length - 1}
              onClick={() => move(i, 1)}
              className="p-1 rounded border border-[#E5E8DA] bg-white text-[#535862] disabled:opacity-30 cursor-pointer"
              title="Move down"
            >
              <ChevronDown className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onChange(items.filter((_, idx) => idx !== i))}
              className="p-1 rounded border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
              title="Remove"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Correctional Services Chart & Presentation Editors ── */

function CsDataChartItemEditor({
  chart,
  onChange,
  onDelete,
  advancedMode,
}: {
  chart: JsonObj;
  onChange: (next: JsonObj) => void;
  onDelete: () => void;
  advancedMode: boolean;
}) {
  const kind = str(chart.kind, "grouped_bar");
  const rows = arr<JsonObj>(chart.rows);
  const groups = arr<JsonObj>(chart.groups);
  const series = arr<JsonObj>(chart.series);
  const points = arr<JsonObj>(chart.points);
  const tiles = arr<JsonObj>(chart.tiles);
  const jurisdictions = arr<JsonObj>(chart.jurisdictions);
  const items = arr<JsonObj>(chart.items);
  const initialTicks = arr<number>(
    Array.isArray(chart.ticks) ? chart.ticks : chart.yTicks
  );
  const [ticksStr, setTicksStr] = useState(initialTicks.join(", "));

  return (
    <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <FLabel>Chart / Slide Title</FLabel>
          <TextInput
            value={str(chart.title)}
            onChange={(v) => onChange({ ...chart, title: v })}
          />
        </div>
        <button
          type="button"
          onClick={onDelete}
          className="mt-5 p-2 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
          title="Delete chart"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <FLabel>Visual Kind</FLabel>
          <select
            value={kind}
            onChange={(e) => onChange({ ...chart, kind: e.target.value })}
            className="w-full px-2.5 py-2 rounded-lg border border-[#E5E8DA] bg-white text-xs text-[#252D02]"
          >
            <option value="grouped_bar">Grouped Columns</option>
            <option value="wide_grouped_bar">Wide Grouped Bar Chart</option>
            <option value="horizontal_bar">Horizontal Bar Chart</option>
            <option value="line">Line Trend Chart</option>
            <option value="tile_grid">State/Number Tile Grid</option>
            <option value="facilities_map">Facilities &amp; Staff Map</option>
            <option value="expenditure_map">Expenditure Australia Map</option>
          </select>
        </div>
        <div>
          <FLabel>Value Suffix (e.g. %)</FLabel>
          <TextInput
            value={str(chart.valueSuffix)}
            onChange={(v) => onChange({ ...chart, valueSuffix: v })}
            placeholder="%, $ etc."
          />
        </div>
      </div>

      {(chart.axis !== undefined || chart.axisLabel !== undefined || chart.yAxisLabel !== undefined) && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <FLabel>Axis Subtitle</FLabel>
            <TextInput
              value={str(chart.axis || chart.subtitle)}
              onChange={(v) =>
                onChange(
                  chart.subtitle !== undefined
                    ? { ...chart, subtitle: v }
                    : { ...chart, axis: v }
                )
              }
            />
          </div>
          <div>
            <FLabel>Y-Axis Label</FLabel>
            <TextInput
              value={str(chart.yAxisLabel || chart.axisLabel)}
              onChange={(v) =>
                onChange({ ...chart, yAxisLabel: v, axisLabel: v })
              }
            />
          </div>
        </div>
      )}

      {(kind === "horizontal_bar" ||
        kind === "grouped_bar" ||
        kind === "wide_grouped_bar" ||
        kind === "line") && (
        <div className="grid grid-cols-3 gap-2">
          <div>
            <FLabel>{kind === "line" ? "Y Min" : "Max Scale"}</FLabel>
            <input
              type="number"
              value={kind === "line" ? num(chart.yMin, 0) : num(chart.max || chart.yMax, 100)}
              onChange={(e) => {
                const n = Number(e.target.value) || 0;
                if (kind === "line") onChange({ ...chart, yMin: n });
                else if (chart.yMax !== undefined) onChange({ ...chart, yMax: n });
                else onChange({ ...chart, max: n });
              }}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs"
            />
          </div>
          <div>
            <FLabel>{kind === "line" ? "Y Max" : "Ticks / Step"}</FLabel>
            {kind === "line" ? (
              <input
                type="number"
                value={num(chart.yMax, 100)}
                onChange={(e) =>
                  onChange({ ...chart, yMax: Number(e.target.value) || 0 })
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs"
              />
            ) : (
              <input
                type="text"
                value={ticksStr}
                placeholder="0, 25, 50, 100"
                onChange={(e) => {
                  setTicksStr(e.target.value);
                  const parsed = e.target.value
                    .split(",")
                    .map((s) => Number(s.trim()))
                    .filter((n) => !Number.isNaN(n));
                  onChange(
                    chart.yTicks !== undefined
                      ? { ...chart, yTicks: parsed }
                      : { ...chart, ticks: parsed }
                  );
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs"
              />
            )}
          </div>
          <div>
            <FLabel>Decimals</FLabel>
            <input
              type="number"
              min={0}
              max={3}
              value={num(chart.decimals, 0)}
              onChange={(e) =>
                onChange({ ...chart, decimals: Number(e.target.value) || 0 })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs"
            />
          </div>
        </div>
      )}

      {(kind === "horizontal_bar" || kind === "line") && (
        <FriendlyColorPresetPicker
          label={kind === "line" ? "Line Colour" : "Bar Colour"}
          value={str(kind === "line" ? chart.strokeColor : chart.barColor, "#424996")}
          advancedMode={advancedMode}
          onChange={(hex) =>
            onChange(
              kind === "line"
                ? { ...chart, strokeColor: hex }
                : { ...chart, barColor: hex }
            )
          }
        />
      )}

      {/* Horizontal Bar Rows */}
      {kind === "horizontal_bar" && (
        <div className="space-y-2 border-t border-[#E5E8DA] pt-2">
          <div className="flex items-center justify-between">
            <FLabel>Bar Rows ({rows.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...chart,
                  rows: [...rows, { label: "New Row", value: 0 }],
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-[11px] font-bold cursor-pointer"
            >
              + Add Row
            </button>
          </div>
          {rows.map((r, ri) => (
            <div key={ri} className="grid grid-cols-[1fr_76px_28px] gap-1.5 items-center">
              <TextInput
                value={str(r.label)}
                onChange={(v) => {
                  const copy = [...rows];
                  copy[ri] = { ...r, label: v };
                  onChange({ ...chart, rows: copy });
                }}
              />
              <input
                type="number"
                step="any"
                value={num(r.value, 0)}
                onChange={(e) => {
                  const copy = [...rows];
                  copy[ri] = { ...r, value: Number(e.target.value) || 0 };
                  onChange({ ...chart, rows: copy });
                }}
                className="w-full px-2 py-2 rounded-lg border border-[#E5E8DA] bg-white text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...chart,
                    rows: rows.filter((_, idx) => idx !== ri),
                  })
                }
                className="p-1.5 rounded border border-red-200 bg-white text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Grouped Bar Series + Groups */}
      {(kind === "grouped_bar" || kind === "wide_grouped_bar") && (
        <div className="space-y-3 border-t border-[#E5E8DA] pt-2">
          <div className="flex items-center justify-between">
            <FLabel>Series ({series.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...chart,
                  series: [
                    ...series,
                    { label: `Series ${series.length + 1}`, color: "#424996" },
                  ],
                  groups: groups.map((g) => ({
                    ...g,
                    values: [...arr<number>(g.values), 0],
                  })),
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-[11px] font-bold cursor-pointer"
            >
              + Add Series
            </button>
          </div>
          {series.map((s, si) => (
            <div key={si} className="p-2 rounded-lg bg-white border border-[#E5E8DA] space-y-2">
              <div className="flex items-center gap-1.5">
                <TextInput
                  value={str(s.label)}
                  onChange={(v) => {
                    const copy = [...series];
                    copy[si] = { ...s, label: v };
                    onChange({ ...chart, series: copy });
                  }}
                />
                {series.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...chart,
                        series: series.filter((_, idx) => idx !== si),
                        groups: groups.map((g) => ({
                          ...g,
                          values: arr<number>(g.values).filter((_, idx) => idx !== si),
                        })),
                      })
                    }
                    className="p-1.5 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <FriendlyColorPresetPicker
                label={`Series #${si + 1} Colour`}
                value={str(s.color, "#424996")}
                advancedMode={advancedMode}
                onChange={(hex) => {
                  const copy = [...series];
                  copy[si] = { ...s, color: hex };
                  onChange({ ...chart, series: copy });
                }}
              />
            </div>
          ))}

          <div className="flex items-center justify-between pt-1">
            <FLabel>Data Groups / Bars ({groups.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...chart,
                  groups: [
                    ...groups,
                    { label: "New", values: series.map(() => 0) },
                  ],
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-[11px] font-bold cursor-pointer"
            >
              + Add Group
            </button>
          </div>
          {groups.map((g, gi) => {
            const vals = arr<number>(g.values);
            return (
              <div key={gi} className="p-2 rounded-lg bg-white border border-[#E5E8DA] space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <TextInput
                    value={str(g.label)}
                    onChange={(v) => {
                      const copy = [...groups];
                      copy[gi] = { ...g, label: v };
                      onChange({ ...chart, groups: copy });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...chart,
                        groups: groups.filter((_, idx) => idx !== gi),
                      })
                    }
                    className="p-1.5 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {series.map((s, si) => (
                    <div key={si}>
                      <span className="text-[10px] text-[#535862] block truncate">
                        {str(s.label, `S${si + 1}`)}
                      </span>
                      <input
                        type="number"
                        step="any"
                        value={vals[si] ?? 0}
                        onChange={(e) => {
                          const nextVals = [...vals];
                          nextVals[si] = Number(e.target.value) || 0;
                          const copy = [...groups];
                          copy[gi] = { ...g, values: nextVals };
                          onChange({ ...chart, groups: copy });
                        }}
                        className="w-full px-2 py-1 rounded border border-[#E5E8DA] text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Line Chart Points */}
      {kind === "line" && (
        <div className="space-y-2 border-t border-[#E5E8DA] pt-2">
          <div className="flex items-center justify-between">
            <FLabel>Line Points ({points.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...chart,
                  points: [...points, { label: "2026", value: 0 }],
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-[11px] font-bold cursor-pointer"
            >
              + Add Point
            </button>
          </div>
          {points.map((pt, pi) => (
            <div key={pi} className="grid grid-cols-[1fr_80px_28px] gap-1.5 items-center">
              <TextInput
                value={str(pt.label)}
                onChange={(v) => {
                  const copy = [...points];
                  copy[pi] = { ...pt, label: v };
                  onChange({ ...chart, points: copy });
                }}
              />
              <input
                type="number"
                step="any"
                value={num(pt.value, 0)}
                onChange={(e) => {
                  const copy = [...points];
                  copy[pi] = { ...pt, value: Number(e.target.value) || 0 };
                  onChange({ ...chart, points: copy });
                }}
                className="w-full px-2 py-2 rounded-lg border border-[#E5E8DA] bg-white text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...chart,
                    points: points.filter((_, idx) => idx !== pi),
                  })
                }
                className="p-1.5 rounded border border-red-200 bg-white text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Tile Grid */}
      {kind === "tile_grid" && (
        <div className="space-y-2 border-t border-[#E5E8DA] pt-2">
          <div className="flex items-center justify-between">
            <FLabel>Grid Tiles ({tiles.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...chart,
                  tiles: [...tiles, { name: "NEW", value: "0%" }],
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-[11px] font-bold cursor-pointer"
            >
              + Add Tile
            </button>
          </div>
          {tiles.map((t, ti) => (
            <div key={ti} className="grid grid-cols-[1fr_90px_28px] gap-1.5 items-center">
              <TextInput
                value={str(t.name)}
                onChange={(v) => {
                  const copy = [...tiles];
                  copy[ti] = { ...t, name: v };
                  onChange({ ...chart, tiles: copy });
                }}
              />
              <TextInput
                value={String(t.value ?? "")}
                onChange={(v) => {
                  const copy = [...tiles];
                  copy[ti] = { ...t, value: v };
                  onChange({ ...chart, tiles: copy });
                }}
              />
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...chart,
                    tiles: tiles.filter((_, idx) => idx !== ti),
                  })
                }
                className="p-1.5 rounded border border-red-200 bg-white text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Facilities Map Jurisdictions */}
      {kind === "facilities_map" && (
        <div className="space-y-2 border-t border-[#E5E8DA] pt-2">
          <FLabel>Jurisdiction Facility &amp; Employee Counts ({jurisdictions.length})</FLabel>
          {jurisdictions.map((j, ji) => (
            <div key={ji} className="p-2.5 rounded-lg bg-white border border-[#E5E8DA] space-y-1.5">
              <div className="text-xs font-bold text-[#424996]">
                {str(j.code)} · {str(j.name)}
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                {(
                  [
                    ["employees", "Employees"],
                    ["government", "Government"],
                    ["privateCount", "Private"],
                    ["transition", "Transition"],
                    ["court", "24h Court"],
                    ["total", "Total"],
                  ] as const
                ).map(([field, lbl]) => (
                  <div key={field}>
                    <span className="text-[#535862] block">{lbl}</span>
                    <input
                      type="number"
                      value={num(j[field], 0)}
                      onChange={(e) => {
                        const copy = [...jurisdictions];
                        copy[ji] = { ...j, [field]: Number(e.target.value) || 0 };
                        onChange({ ...chart, jurisdictions: copy });
                      }}
                      className="w-full px-1.5 py-1 rounded border border-[#E5E8DA] text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Expenditure Map Items */}
      {kind === "expenditure_map" && (
        <div className="space-y-2 border-t border-[#E5E8DA] pt-2">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <FLabel>National Total Label</FLabel>
              <TextInput
                value={str(chart.nationalTotalLabel, "Australia")}
                onChange={(v) => onChange({ ...chart, nationalTotalLabel: v })}
              />
            </div>
            <div>
              <FLabel>National Total Value</FLabel>
              <TextInput
                value={str(chart.nationalTotalValue, "$6.38 billion")}
                onChange={(v) => onChange({ ...chart, nationalTotalValue: v })}
              />
            </div>
          </div>
          <FLabel>Jurisdiction Figures ({items.length})</FLabel>
          {items.map((it, ii) => (
            <div key={ii} className="grid grid-cols-[70px_1fr] gap-2 items-center">
              <span className="text-xs font-bold text-[#424996]">{str(it.label)}</span>
              <TextInput
                value={str(it.display)}
                onChange={(v) => {
                  const copy = [...items];
                  copy[ii] = { ...it, display: v };
                  onChange({ ...chart, items: copy });
                }}
              />
            </div>
          ))}
        </div>
      )}

      <div>
        <FLabel>Chart Source Citation</FLabel>
        <TextArea
          rows={2}
          value={str(chart.source)}
          onChange={(v) => onChange({ ...chart, source: v })}
        />
      </div>
      {(chart.note !== undefined || chart.footnoteNote !== undefined) && (
        <div>
          <FLabel>Additional Chart Note</FLabel>
          <TextArea
            rows={2}
            value={str(chart.footnoteNote ?? chart.note)}
            onChange={(v) =>
              onChange(
                chart.footnoteNote !== undefined
                  ? { ...chart, footnoteNote: v }
                  : { ...chart, note: v }
              )
            }
          />
        </div>
      )}
    </div>
  );
}

/* ── Main CsSectionFormFields (Covers All 19 CS Templates + Transition + Custom Page) ── */

function CsSectionFormFields({
  sectionId,
  page,
  pages,
  reportYear = 2026,
  advancedMode = false,
  onChangePage,
}: {
  sectionId: string;
  page: CmsChapterPage;
  pages: CmsChapterPage[];
  reportYear?: number;
  advancedMode?: boolean;
  onChangePage: (patch: Partial<CmsChapterPage>) => void;
}) {
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const content = (page.content || {}) as JsonObj;
  const tpl = resolveCsTemplateKey(
    page.pageType,
    str(content.csTemplate) || undefined
  );
  const patch = (fields: JsonObj) =>
    onChangePage({ content: { ...content, ...fields } });

  if (sectionId === "footnotes") {
    return (
      <div className="space-y-4">
        {content.sourcesNote !== undefined && (
          <div>
            <FLabel>Section Sources Note</FLabel>
            <TextArea
              rows={3}
              value={str(content.sourcesNote)}
              onChange={(v) => patch({ sourcesNote: v })}
            />
          </div>
        )}
        <FootnotesSourcesEditor
          footnotes={page.footnotes || []}
          onChange={(nextFootnotes: CmsFootnote[]) =>
            onChangePage({ footnotes: nextFootnotes })
          }
        />
      </div>
    );
  }

  /* ── TRANSITION / LANDING ── */
  if (tpl === "transition") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Eyebrow Label</FLabel>
            <TextInput
              value={str(content.eyebrow)}
              onChange={(v) => patch({ eyebrow: v })}
              placeholder={`${reportYear} • PUBLIC SKILLS AUSTRALIA`}
            />
          </div>
          <div>
            <FLabel>Report Headline</FLabel>
            <TextInput
              value={str(content.headline)}
              onChange={(v) => patch({ headline: v })}
            />
          </div>
          <div>
            <FLabel>Intro Prompt Sentence</FLabel>
            <TextArea
              rows={3}
              value={str(content.promptText)}
              onChange={(v) => patch({ promptText: v })}
            />
          </div>
        </div>
      );
    }
    if (sectionId === "intro_card") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Card Title</FLabel>
            <TextInput
              value={str(content.introCardTitle, "Introduction")}
              onChange={(v) => patch({ introCardTitle: v })}
            />
          </div>
          <div>
            <FLabel>Card Description</FLabel>
            <TextArea
              rows={4}
              value={str(content.introCardDescription)}
              onChange={(v) => patch({ introCardDescription: v })}
            />
          </div>
          <div>
            <FLabel>Button Label</FLabel>
            <TextInput
              value={str(content.introButtonLabel, "Explore the Introduction")}
              onChange={(v) => patch({ introButtonLabel: v })}
            />
          </div>
        </div>
      );
    }
    if (sectionId === "exec_card") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Card Title</FLabel>
            <TextInput
              value={str(content.execCardTitle, "Executive Summary")}
              onChange={(v) => patch({ execCardTitle: v })}
            />
          </div>
          <div>
            <FLabel>Card Description</FLabel>
            <TextArea
              rows={4}
              value={str(content.execCardDescription)}
              onChange={(v) => patch({ execCardDescription: v })}
            />
          </div>
          <div>
            <FLabel>Button Label</FLabel>
            <TextInput
              value={str(content.execButtonLabel, "Explore the Executive Summary")}
              onChange={(v) => patch({ execButtonLabel: v })}
            />
          </div>
        </div>
      );
    }
  }

  /* ── INTRODUCTION ── */
  if (tpl === "introduction") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Eyebrow</FLabel>
            <TextInput
              value={str(content.eyebrow, "Introduction")}
              onChange={(v) => patch({ eyebrow: v })}
            />
          </div>
          <div>
            <FLabel>Title Line 1</FLabel>
            <TextInput
              value={str(content.titleLine1)}
              onChange={(v) => patch({ titleLine1: v })}
            />
          </div>
          <div>
            <FLabel>Title Line 2</FLabel>
            <TextInput
              value={str(content.titleLine2)}
              onChange={(v) => patch({ titleLine2: v })}
            />
          </div>
          <StringArrayField
            label="Introduction Paragraphs"
            items={arr<string>(content.paragraphs)}
            onChange={(nextP) => patch({ paragraphs: nextP })}
            addLabel="Add Paragraph"
          />
        </div>
      );
    }
    if (sectionId === "glance") {
      const groups = arr<JsonObj>(content.glanceGroups);
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Panel Heading</FLabel>
            <TextInput
              value={str(content.glanceTitle, "THIS REPORT AT A GLANCE")}
              onChange={(v) => patch({ glanceTitle: v })}
            />
          </div>
          <div className="flex items-center justify-between">
            <FLabel>Stat Boxes ({groups.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  glanceGroups: [
                    ...groups,
                    { metrics: [{ value: 1, label: "New Metric" }] },
                  ],
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer"
            >
              + Add Box
            </button>
          </div>
          {groups.map((grp, gi) => {
            const metrics = arr<JsonObj>(grp.metrics);
            const updateMetrics = (nextM: JsonObj[]) => {
              const copy = [...groups];
              copy[gi] = { ...grp, metrics: nextM };
              patch({ glanceGroups: copy });
            };
            return (
              <div key={gi} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#424996]">
                    Stat Box #{gi + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateMetrics([...metrics, { value: 0, label: "Label" }])
                      }
                      className="px-2 py-0.5 rounded bg-white border border-[#B2DB79] text-[10px] font-bold text-[#416102] cursor-pointer"
                    >
                      + Metric
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patch({
                          glanceGroups: groups.filter((_, idx) => idx !== gi),
                        })
                      }
                      className="p-1 text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {metrics.map((m, mi) => (
                  <div key={mi} className="grid grid-cols-[90px_1fr_28px] gap-1.5 items-center">
                    <TextInput
                      value={String(m.value ?? "")}
                      onChange={(v) => {
                        const n = Number(v);
                        const nextVal =
                          v.trim() !== "" && !Number.isNaN(n) && !v.includes(",")
                            ? n
                            : v;
                        const copy = [...metrics];
                        copy[mi] = { ...m, value: nextVal };
                        updateMetrics(copy);
                      }}
                    />
                    <TextInput
                      value={str(m.label)}
                      onChange={(v) => {
                        const copy = [...metrics];
                        copy[mi] = { ...m, label: v };
                        updateMetrics(copy);
                      }}
                    />
                    {metrics.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateMetrics(metrics.filter((_, idx) => idx !== mi))
                        }
                        className="p-1 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      );
    }
    if (sectionId === "structure") {
      const cards = arr<JsonObj>(content.structureCards);
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Section Heading</FLabel>
            <TextInput
              value={str(content.structureHeading, "The Digital Report Structure")}
              onChange={(v) => patch({ structureHeading: v })}
            />
          </div>
          <div>
            <FLabel>Section Subtitle</FLabel>
            <TextInput
              value={str(content.structureSubtitle)}
              onChange={(v) => patch({ structureSubtitle: v })}
            />
          </div>
          <div className="flex items-center justify-between pt-1">
            <FLabel>Structure Cards ({cards.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  structureCards: [
                    ...cards,
                    {
                      title: "New Section",
                      description: "Description...",
                      pageType: "executive_summary",
                      icon: "/images/reports/introduction/Executive.svg",
                      tags: [],
                    },
                  ],
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer"
            >
              + Add Card
            </button>
          </div>
          {cards.map((c, ci) => {
            const updateC = (nextC: JsonObj) => {
              const copy = [...cards];
              copy[ci] = nextC;
              patch({ structureCards: copy });
            };
            return (
              <div key={ci} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <TextInput
                    value={str(c.title)}
                    onChange={(v) => updateC({ ...c, title: v })}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        structureCards: cards.filter((_, idx) => idx !== ci),
                      })
                    }
                    className="p-1.5 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <TextArea
                  rows={2}
                  value={str(c.description)}
                  onChange={(v) => updateC({ ...c, description: v })}
                />
                <FriendlyImagePicker
                  label="Card Icon"
                  value={str(c.icon)}
                  advancedMode={advancedMode}
                  onChange={(url) => updateC({ ...c, icon: url })}
                />
                <FriendlyPageLinkSelect
                  label="Navigates to Chapter"
                  value={str(c.pageType || c.path)}
                  pages={pages}
                  advancedMode={advancedMode}
                  onChange={(pt) => updateC({ ...c, pageType: pt })}
                />
                <StringArrayField
                  label="Chapter Pill Tags"
                  items={arr<string>(c.tags)}
                  onChange={(tags) => updateC({ ...c, tags })}
                  addLabel="Add Tag"
                  multiline={false}
                />
              </div>
            );
          })}
        </div>
      );
    }
    if (sectionId === "banners") {
      const banners = arr<JsonObj>(content.bottomBanners);
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <FLabel>Bottom Banners ({banners.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  bottomBanners: [
                    ...banners,
                    {
                      title: "About Public Skills Australia",
                      description: "",
                      pageType: "about",
                      buttonLabel: "View",
                    },
                  ],
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer"
            >
              + Add Banner
            </button>
          </div>
          {banners.map((b, bi) => {
            const updateB = (nextB: JsonObj) => {
              const copy = [...banners];
              copy[bi] = nextB;
              patch({ bottomBanners: copy });
            };
            return (
              <div key={bi} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <TextInput
                    value={str(b.title)}
                    onChange={(v) => updateB({ ...b, title: v })}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        bottomBanners: banners.filter((_, idx) => idx !== bi),
                      })
                    }
                    className="p-1.5 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <TextInput
                  value={str(b.description)}
                  onChange={(v) => updateB({ ...b, description: v })}
                  placeholder="Banner description"
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <FLabel>Button Text</FLabel>
                    <TextInput
                      value={str(b.buttonLabel, "View")}
                      onChange={(v) => updateB({ ...b, buttonLabel: v })}
                    />
                  </div>
                  <FriendlyPageLinkSelect
                    label="Target Page"
                    value={str(b.pageType || b.path, "about")}
                    pages={pages}
                    advancedMode={advancedMode}
                    onChange={(pt) => updateB({ ...b, pageType: pt })}
                  />
                </div>
                <FriendlyImagePicker
                  label="Banner Icon"
                  value={str(b.icon)}
                  advancedMode={advancedMode}
                  onChange={(url) => updateB({ ...b, icon: url })}
                />
              </div>
            );
          })}
        </div>
      );
    }
  }

  /* ── ABOUT PSA ── */
  if (tpl === "about") {
    if (sectionId === "hero") {
      const partner = (content.partnerCard as JsonObj) || {};
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Page Heading</FLabel>
            <TextInput
              value={str(content.title)}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <div>
            <FLabel>Intro Statement</FLabel>
            <TextArea
              rows={4}
              value={str(content.intro)}
              onChange={(v) => patch({ intro: v })}
            />
          </div>
          <div className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2.5">
            <FLabel>Working in Partnership Box</FLabel>
            <TextInput
              value={str(partner.title, "Working in partnership")}
              onChange={(v) =>
                patch({ partnerCard: { ...partner, title: v } })
              }
            />
            <TextArea
              rows={3}
              value={str(partner.description)}
              onChange={(v) =>
                patch({ partnerCard: { ...partner, description: v } })
              }
            />
            <FriendlyImagePicker
              label="Partnership Icon"
              value={str(partner.icon)}
              advancedMode={advancedMode}
              onChange={(url) =>
                patch({ partnerCard: { ...partner, icon: url } })
              }
            />
          </div>
        </div>
      );
    }
    if (sectionId === "cards") {
      const cards = arr<JsonObj>(content.cards);
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Cards Heading</FLabel>
            <TextInput
              value={str(content.cardsHeading, "Public Skills Australia:")}
              onChange={(v) => patch({ cardsHeading: v })}
            />
          </div>
          <div className="flex items-center justify-between">
            <FLabel>Function Cards ({cards.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  cards: [...cards, { title: "New Function", description: "" }],
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer"
            >
              + Add Card
            </button>
          </div>
          {cards.map((c, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <TextInput
                  value={str(c.title)}
                  onChange={(v) => {
                    const copy = [...cards];
                    copy[i] = { ...c, title: v };
                    patch({ cards: copy });
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    patch({ cards: cards.filter((_, idx) => idx !== i) })
                  }
                  className="p-1.5 text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <TextArea
                rows={3}
                value={str(c.description)}
                onChange={(v) => {
                  const copy = [...cards];
                  copy[i] = { ...c, description: v };
                  patch({ cards: copy });
                }}
              />
              <FriendlyImagePicker
                label="Icon"
                value={str(c.icon)}
                advancedMode={advancedMode}
                onChange={(url) => {
                  const copy = [...cards];
                  copy[i] = { ...c, icon: url };
                  patch({ cards: copy });
                }}
              />
            </div>
          ))}
        </div>
      );
    }
    if (sectionId === "commitment") {
      const commit = (content.commitment as JsonObj) || {};
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Commitment Title</FLabel>
            <TextInput
              value={str(commit.title, "Our commitment")}
              onChange={(v) =>
                patch({ commitment: { ...commit, title: v } })
              }
            />
          </div>
          <div>
            <FLabel>Commitment Statement</FLabel>
            <TextArea
              rows={4}
              value={str(commit.description)}
              onChange={(v) =>
                patch({ commitment: { ...commit, description: v } })
              }
            />
          </div>
          <FriendlyImagePicker
            label="Commitment Icon"
            value={str(commit.icon)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ commitment: { ...commit, icon: url } })}
          />
        </div>
      );
    }
  }

  /* ── METHODOLOGY ── */
  if (tpl === "methodology") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Title</FLabel>
            <TextInput
              value={str(content.title, "Methodology")}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <div>
            <FLabel>Intro Paragraph</FLabel>
            <TextArea
              rows={4}
              value={str(content.intro)}
              onChange={(v) => patch({ intro: v })}
            />
          </div>
        </div>
      );
    }
    if (sectionId === "consultation") {
      return (
        <StringArrayField
          label="Consultation & Research Steps"
          items={arr<string>(content.consultationSteps)}
          onChange={(nextSteps) => patch({ consultationSteps: nextSteps })}
          addLabel="Add Step"
        />
      );
    }
    if (sectionId === "governance") {
      const steps = arr<JsonObj>(content.governanceSteps);
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Governance Section Heading</FLabel>
            <TextInput
              value={str(content.governanceHeading)}
              onChange={(v) => patch({ governanceHeading: v })}
            />
          </div>
          {steps.map((s, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <TextInput
                  value={str(s.title)}
                  onChange={(v) => {
                    const copy = [...steps];
                    copy[i] = { ...s, title: v };
                    patch({ governanceSteps: copy });
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      governanceSteps: steps.filter((_, idx) => idx !== i),
                    })
                  }
                  className="p-1.5 text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <TextArea
                rows={3}
                value={str(s.body)}
                onChange={(v) => {
                  const copy = [...steps];
                  copy[i] = { ...s, body: v };
                  patch({ governanceSteps: copy });
                }}
              />
              <TextArea
                rows={3}
                value={str(s.detail)}
                onChange={(v) => {
                  const copy = [...steps];
                  copy[i] = { ...s, detail: v };
                  patch({ governanceSteps: copy });
                }}
              />
            </div>
          ))}
        </div>
      );
    }
    if (sectionId === "bottom_cards") {
      const cards = arr<JsonObj>(content.bottomCards);
      return (
        <div className="space-y-3">
          {cards.map((c, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <TextInput
                value={str(c.title)}
                onChange={(v) => {
                  const copy = [...cards];
                  copy[i] = { ...c, title: v };
                  patch({ bottomCards: copy });
                }}
              />
              <FriendlyImagePicker
                label="Icon"
                value={str(c.icon)}
                advancedMode={advancedMode}
                onChange={(url) => {
                  const copy = [...cards];
                  copy[i] = { ...c, icon: url };
                  patch({ bottomCards: copy });
                }}
              />
              <StringArrayField
                label="Paragraphs"
                items={arr<string>(c.paragraphs)}
                onChange={(paragraphs) => {
                  const copy = [...cards];
                  copy[i] = { ...c, paragraphs };
                  patch({ bottomCards: copy });
                }}
              />
            </div>
          ))}
        </div>
      );
    }
  }

  /* ── DRIVERS OF CHANGE ── */
  if (tpl === "drivers_of_change") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Heading</FLabel>
            <TextInput
              value={str(content.title, "Drivers of Change")}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <div>
            <FLabel>Introduction Copy</FLabel>
            <TextArea
              rows={5}
              value={str(content.intro)}
              onChange={(v) => patch({ intro: v })}
            />
          </div>
          <FriendlyImagePicker
            label="Drivers Diagram Graphic"
            value={str(content.diagramUrl)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ diagramUrl: url })}
          />
        </div>
      );
    }
    if (sectionId === "drivers") {
      const drivers = arr<JsonObj>(content.drivers);
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Section Heading</FLabel>
            <TextInput
              value={str(content.driversHeading, "Four key drivers of change")}
              onChange={(v) => patch({ driversHeading: v })}
            />
          </div>
          {drivers.map((d, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <div className="grid grid-cols-3 gap-2">
                <TextInput
                  value={str(d.number, `DRIVER ${i + 1}`)}
                  onChange={(v) => {
                    const copy = [...drivers];
                    copy[i] = { ...d, number: v };
                    patch({ drivers: copy });
                  }}
                />
                <div className="col-span-2">
                  <TextInput
                    value={str(d.shortTitle)}
                    onChange={(v) => {
                      const copy = [...drivers];
                      copy[i] = { ...d, shortTitle: v };
                      patch({ drivers: copy });
                    }}
                  />
                </div>
              </div>
              <TextInput
                value={str(d.fullTitle)}
                onChange={(v) => {
                  const copy = [...drivers];
                  copy[i] = { ...d, fullTitle: v };
                  patch({ drivers: copy });
                }}
                placeholder="Full detail title"
              />
              <TextArea
                rows={4}
                value={str(d.fullDesc)}
                onChange={(v) => {
                  const copy = [...drivers];
                  copy[i] = { ...d, fullDesc: v };
                  patch({ drivers: copy });
                }}
              />
            </div>
          ))}
        </div>
      );
    }
    if (sectionId === "megatrends") {
      const megatrends = arr<JsonObj>(content.megatrends);
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Megatrends Heading</FLabel>
            <TextInput
              value={str(content.megatrendsHeading, "Nine megatrends")}
              onChange={(v) => patch({ megatrendsHeading: v })}
            />
          </div>
          <div>
            <FLabel>Megatrends Intro</FLabel>
            <TextInput
              value={str(content.megatrendsIntro)}
              onChange={(v) => patch({ megatrendsIntro: v })}
            />
          </div>
          {megatrends.map((m, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <TextInput
                value={str(m.title)}
                onChange={(v) => {
                  const copy = [...megatrends];
                  copy[i] = { ...m, title: v };
                  patch({ megatrends: copy });
                }}
              />
              <TextArea
                rows={3}
                value={str(m.desc)}
                onChange={(v) => {
                  const copy = [...megatrends];
                  copy[i] = { ...m, desc: v };
                  patch({ megatrends: copy });
                }}
              />
              <FriendlyImagePicker
                label="Megatrend Icon"
                value={str(m.icon)}
                advancedMode={advancedMode}
                onChange={(url) => {
                  const copy = [...megatrends];
                  copy[i] = { ...m, icon: url };
                  patch({ megatrends: copy });
                }}
              />
            </div>
          ))}
          <div>
            <FLabel>Closing Note</FLabel>
            <TextArea
              rows={2}
              value={str(content.megatrendsClosing)}
              onChange={(v) => patch({ megatrendsClosing: v })}
            />
          </div>
        </div>
      );
    }
  }

  /* ── EXECUTIVE SUMMARY ── */
  if (tpl === "executive_summary") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Heading</FLabel>
            <TextInput
              value={str(content.title, "Executive Summary")}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <div>
            <FLabel>Overview Statement</FLabel>
            <TextArea
              rows={4}
              value={str(content.intro)}
              onChange={(v) => patch({ intro: v })}
            />
          </div>
          <StringArrayField
            label="Sequential Flow Icons"
            items={arr<string>(content.flowAssets)}
            onChange={(flowAssets) => patch({ flowAssets })}
            multiline={false}
          />
        </div>
      );
    }
    if (sectionId === "drivers_banner") {
      const db = (content.driversBanner as JsonObj) || {};
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Banner Heading</FLabel>
            <TextInput
              value={str(db.title, "Drivers of Change")}
              onChange={(v) => patch({ driversBanner: { ...db, title: v } })}
            />
          </div>
          <div>
            <FLabel>Banner Description</FLabel>
            <TextArea
              rows={3}
              value={str(db.description)}
              onChange={(v) =>
                patch({ driversBanner: { ...db, description: v } })
              }
            />
          </div>
          <div>
            <FLabel>Button Label</FLabel>
            <TextInput
              value={str(db.buttonLabel, "Present Drivers of Change")}
              onChange={(v) =>
                patch({ driversBanner: { ...db, buttonLabel: v } })
              }
            />
          </div>
        </div>
      );
    }
    if (sectionId === "themes") {
      const theme = (content.theme as JsonObj) || {};
      const insights = arr<JsonObj>(theme.insights);
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Section Heading</FLabel>
            <TextInput
              value={str(content.insightsSectionTitle, "One Theme, Three Insights")}
              onChange={(v) => patch({ insightsSectionTitle: v })}
            />
          </div>
          <div>
            <FLabel>Theme Eyebrow</FLabel>
            <TextInput
              value={str(theme.eyebrow)}
              onChange={(v) => patch({ theme: { ...theme, eyebrow: v } })}
            />
          </div>
          <div>
            <FLabel>Theme Title</FLabel>
            <TextInput
              value={str(theme.title)}
              onChange={(v) => patch({ theme: { ...theme, title: v } })}
            />
          </div>
          <div>
            <FLabel>Theme Overview</FLabel>
            <TextArea
              rows={4}
              value={str(theme.overview)}
              onChange={(v) => patch({ theme: { ...theme, overview: v } })}
            />
          </div>
          <div>
            <FLabel>Insights Lead Sentence</FLabel>
            <TextInput
              value={str(theme.insightsLead)}
              onChange={(v) => patch({ theme: { ...theme, insightsLead: v } })}
            />
          </div>
          {insights.map((ins, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <TextInput
                value={str(ins.eyebrow, `Theme One, Insight ${i + 1}`)}
                onChange={(v) => {
                  const copy = [...insights];
                  copy[i] = { ...ins, eyebrow: v };
                  patch({ theme: { ...theme, insights: copy } });
                }}
              />
              <TextArea
                rows={2}
                value={str(ins.title)}
                onChange={(v) => {
                  const copy = [...insights];
                  copy[i] = { ...ins, title: v };
                  patch({ theme: { ...theme, insights: copy } });
                }}
              />
              <TextArea
                rows={3}
                value={str(ins.detail)}
                onChange={(v) => {
                  const copy = [...insights];
                  copy[i] = { ...ins, detail: v };
                  patch({ theme: { ...theme, insights: copy } });
                }}
              />
            </div>
          ))}
        </div>
      );
    }
    if (sectionId === "strategies") {
      const st = (content.strategy as JsonObj) || {};
      const upSt = (fields: JsonObj) =>
        patch({ strategy: { ...st, ...fields } });
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Section Title</FLabel>
            <TextInput
              value={str(content.strategySectionTitle)}
              onChange={(v) => patch({ strategySectionTitle: v })}
            />
          </div>
          <div>
            <FLabel>Strategy Title</FLabel>
            <TextArea
              rows={2}
              value={str(st.title)}
              onChange={(v) => upSt({ title: v })}
            />
          </div>
          <div>
            <FLabel>Workforce Insight</FLabel>
            <TextInput
              value={str(st.workforceInsight)}
              onChange={(v) => upSt({ workforceInsight: v })}
            />
          </div>
          <div>
            <FLabel>JSC Function</FLabel>
            <TextInput
              value={str(st.jscFunction)}
              onChange={(v) => upSt({ jscFunction: v })}
            />
          </div>
          <div>
            <FLabel>Objective</FLabel>
            <TextArea
              rows={3}
              value={str(st.objective)}
              onChange={(v) => upSt({ objective: v })}
            />
          </div>
          <div>
            <FLabel>Approach Intro</FLabel>
            <TextArea
              rows={2}
              value={str(st.approachIntro)}
              onChange={(v) => upSt({ approachIntro: v })}
            />
          </div>
          <StringArrayField
            label="Capability Areas"
            items={arr<string>(st.capabilityAreas)}
            onChange={(capabilityAreas) => upSt({ capabilityAreas })}
            multiline={false}
          />
          <div>
            <FLabel>Deliverable &amp; Timing</FLabel>
            <div className="grid grid-cols-2 gap-2">
              <TextInput
                value={str(st.deliverable)}
                onChange={(v) => upSt({ deliverable: v })}
                placeholder="Deliverable"
              />
              <TextInput
                value={str(st.timing)}
                onChange={(v) => upSt({ timing: v })}
                placeholder="Anticipated timing"
              />
            </div>
          </div>
          <div>
            <FLabel>Impact</FLabel>
            <TextArea
              rows={2}
              value={str(st.impact)}
              onChange={(v) => upSt({ impact: v })}
            />
          </div>
          <StringArrayField
            label="Key Stakeholders"
            items={arr<string>(st.stakeholders)}
            onChange={(stakeholders) => upSt({ stakeholders })}
            multiline={false}
          />
        </div>
      );
    }
    if (sectionId === "looking_forward") {
      const fw = (content.lookingForward as JsonObj) || {};
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Heading</FLabel>
            <TextInput
              value={str(fw.title)}
              onChange={(v) => patch({ lookingForward: { ...fw, title: v } })}
            />
          </div>
          <div>
            <FLabel>Description</FLabel>
            <TextArea
              rows={3}
              value={str(fw.description)}
              onChange={(v) =>
                patch({ lookingForward: { ...fw, description: v } })
              }
            />
          </div>
          <div>
            <FLabel>Button Label</FLabel>
            <TextInput
              value={str(fw.buttonLabel)}
              onChange={(v) =>
                patch({ lookingForward: { ...fw, buttonLabel: v } })
              }
            />
          </div>
        </div>
      );
    }
  }

  /* ── INDUSTRY OVERVIEW ── */
  if (tpl === "industry_overview") {
    if (sectionId === "hero") {
      const stats = arr<JsonObj>(content.stats);
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Heading</FLabel>
            <TextInput
              value={str(content.title)}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <div>
            <FLabel>Intro Paragraph</FLabel>
            <TextArea
              rows={4}
              value={str(content.intro)}
              onChange={(v) => patch({ intro: v })}
            />
          </div>
          <FriendlyImagePicker
            label="Hero Illustration"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
          <div className="space-y-2 border-t border-[#E5E8DA] pt-3">
            <FLabel>KPI Stat Tiles ({stats.length})</FLabel>
            {stats.map((st, i) => (
              <div key={i} className="p-2.5 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-1.5">
                <div className="grid grid-cols-3 gap-1.5">
                  <TextInput
                    value={str(st.prefix)}
                    onChange={(v) => {
                      const copy = [...stats];
                      copy[i] = { ...st, prefix: v };
                      patch({ stats: copy });
                    }}
                    placeholder="Prefix $"
                  />
                  <input
                    type="number"
                    step="any"
                    value={num(st.value, 0)}
                    onChange={(e) => {
                      const copy = [...stats];
                      copy[i] = { ...st, value: Number(e.target.value) || 0 };
                      patch({ stats: copy });
                    }}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs"
                  />
                  <TextInput
                    value={str(st.suffix)}
                    onChange={(v) => {
                      const copy = [...stats];
                      copy[i] = { ...st, suffix: v };
                      patch({ stats: copy });
                    }}
                    placeholder="Suffix"
                  />
                </div>
                <TextInput
                  value={str(st.label)}
                  onChange={(v) => {
                    const copy = [...stats];
                    copy[i] = { ...st, label: v };
                    patch({ stats: copy });
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }
    if (sectionId === "stories") {
      const stories = arr<JsonObj>(content.stories);
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Lead Note Above Cards</FLabel>
            <TextArea
              rows={3}
              value={str(content.leadNote)}
              onChange={(v) => patch({ leadNote: v })}
            />
          </div>
          {stories.map((s, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <TextInput
                value={str(s.title)}
                onChange={(v) => {
                  const copy = [...stories];
                  copy[i] = { ...s, title: v };
                  patch({ stories: copy });
                }}
              />
              <TextArea
                rows={4}
                value={str(s.body)}
                onChange={(v) => {
                  const copy = [...stories];
                  copy[i] = { ...s, body: v };
                  patch({ stories: copy });
                }}
              />
              <StringArrayField
                label="Highlight Chips"
                items={arr<string>(s.metrics)}
                onChange={(metrics) => {
                  const copy = [...stories];
                  copy[i] = { ...s, metrics };
                  patch({ stories: copy });
                }}
                multiline={false}
              />
              <FriendlyPageLinkSelect
                label="Open Supporting Data Target"
                value={str(s.href, "industry_profile")}
                pages={pages}
                advancedMode={advancedMode}
                onChange={(pt) => {
                  const copy = [...stories];
                  copy[i] = { ...s, href: pt };
                  patch({ stories: copy });
                }}
              />
            </div>
          ))}
        </div>
      );
    }
  }

  /* ── DATA STORY & COMMUNITY DATA STORY ── */
  if (tpl === "data_story" || tpl === "industry_profile_community") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Eyebrow Label</FLabel>
            <TextInput
              value={str(content.eyebrow)}
              onChange={(v) => patch({ eyebrow: v })}
            />
          </div>
          <div>
            <FLabel>Data Story Title</FLabel>
            <TextInput
              value={str(content.title)}
              onChange={(v) => patch({ title: v })}
            />
          </div>
        </div>
      );
    }
    if (sectionId === "charts") {
      const charts = arr<JsonObj>(content.charts);
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <FLabel>Charts ({charts.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  charts: [
                    ...charts,
                    {
                      kind: "horizontal_bar",
                      title: "New Chart",
                      max: 100,
                      ticks: [0, 25, 50, 75, 100],
                      valueSuffix: "%",
                      barColor: "#424996",
                      rows: [{ label: "Row 1", value: 50 }],
                    },
                  ],
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer"
            >
              + Add Chart
            </button>
          </div>
          {charts.map((ch, i) => (
            <CsDataChartItemEditor
              key={i}
              chart={ch}
              advancedMode={advancedMode}
              onChange={(nextCh) => {
                const copy = [...charts];
                copy[i] = nextCh;
                patch({ charts: copy });
              }}
              onDelete={() =>
                patch({ charts: charts.filter((_, idx) => idx !== i) })
              }
            />
          ))}
        </div>
      );
    }
  }

  /* ── INDUSTRY PROFILE PRESENTATION READER ── */
  if (tpl === "industry_profile_presentation") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Badge Label</FLabel>
            <TextInput
              value={str(content.eyebrow)}
              onChange={(v) => patch({ eyebrow: v })}
            />
          </div>
          <div>
            <FLabel>Heading</FLabel>
            <TextInput
              value={str(content.title, "Industry Profile")}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <div>
            <FLabel>Subtitle</FLabel>
            <TextInput
              value={str(content.subtitle)}
              onChange={(v) => patch({ subtitle: v })}
            />
          </div>
        </div>
      );
    }
    if (sectionId === "reader") {
      const tabs = arr<JsonObj>(content.tabs);
      return (
        <div className="space-y-3">
          <FLabel>Presentation Tabs / Charts ({tabs.length})</FLabel>
          {tabs.map((t, i) => (
            <CsDataChartItemEditor
              key={i}
              chart={t}
              advancedMode={advancedMode}
              onChange={(nextTab) => {
                const copy = [...tabs];
                copy[i] = nextTab;
                patch({ tabs: copy });
              }}
              onDelete={() =>
                patch({ tabs: tabs.filter((_, idx) => idx !== i) })
              }
            />
          ))}
        </div>
      );
    }
  }

  /* ── WORKFORCE INSIGHTS INTRO ── */
  if (tpl === "workforce_insights_intro") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Heading</FLabel>
            <TextInput
              value={str(content.title)}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <StringArrayField
            label="Paragraphs"
            items={arr<string>(content.paragraphs)}
            onChange={(paragraphs) => patch({ paragraphs })}
          />
          <FriendlyImagePicker
            label="Hero Graphic"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
        </div>
      );
    }
    if (sectionId === "groups") {
      const groups = arr<JsonObj>(content.cardGroups);
      return (
        <div className="space-y-3">
          {groups.map((g, gi) => {
            const gCards = arr<JsonObj>(g.cards);
            const upGrp = (fields: JsonObj) => {
              const copy = [...groups];
              copy[gi] = { ...g, ...fields };
              patch({ cardGroups: copy });
            };
            return (
              <div key={gi} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
                <TextInput
                  value={str(g.heading)}
                  onChange={(v) => upGrp({ heading: v })}
                  placeholder="Group heading"
                />
                {g.intro !== undefined && (
                  <TextArea
                    rows={2}
                    value={str(g.intro)}
                    onChange={(v) => upGrp({ intro: v })}
                  />
                )}
                {gCards.map((c, ci) => (
                  <div key={ci} className="p-2.5 rounded-lg bg-white border border-[#E5E8DA] space-y-1.5">
                    <TextInput
                      value={str(c.label)}
                      onChange={(v) => {
                        const copy = [...gCards];
                        copy[ci] = { ...c, label: v };
                        upGrp({ cards: copy });
                      }}
                    />
                    <TextInput
                      value={str(c.title)}
                      onChange={(v) => {
                        const copy = [...gCards];
                        copy[ci] = { ...c, title: v };
                        upGrp({ cards: copy });
                      }}
                    />
                    <TextArea
                      rows={3}
                      value={str(c.body)}
                      onChange={(v) => {
                        const copy = [...gCards];
                        copy[ci] = { ...c, body: v };
                        upGrp({ cards: copy });
                      }}
                    />
                  </div>
                ))}
                {g.closing !== undefined && (
                  <TextArea
                    rows={2}
                    value={str(g.closing)}
                    onChange={(v) => upGrp({ closing: v })}
                  />
                )}
              </div>
            );
          })}
        </div>
      );
    }
  }

  /* ── WORKFORCE INSIGHTS OVERVIEW (2026) ── */
  if (tpl === "workforce_insights_overview") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Heading</FLabel>
            <TextInput
              value={str(content.title)}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <div>
            <FLabel>Intro</FLabel>
            <TextArea
              rows={3}
              value={str(content.intro)}
              onChange={(v) => patch({ intro: v })}
            />
          </div>
          <FriendlyImagePicker
            label="Hero Graphic"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
        </div>
      );
    }
    if (sectionId === "themes") {
      const insights = arr<JsonObj>(content.insights);
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Theme Eyebrow</FLabel>
            <TextInput
              value={str(content.themeEyebrow)}
              onChange={(v) => patch({ themeEyebrow: v })}
            />
          </div>
          <div>
            <FLabel>Theme Title</FLabel>
            <TextInput
              value={str(content.themeTitle)}
              onChange={(v) => patch({ themeTitle: v })}
            />
          </div>
          <div>
            <FLabel>Theme Overview</FLabel>
            <TextArea
              rows={4}
              value={str(content.themeOverview)}
              onChange={(v) => patch({ themeOverview: v })}
            />
          </div>
          {insights.map((ins, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <TextInput
                value={str(ins.eyebrow)}
                onChange={(v) => {
                  const copy = [...insights];
                  copy[i] = { ...ins, eyebrow: v };
                  patch({ insights: copy });
                }}
              />
              <TextArea
                rows={3}
                value={str(ins.summary)}
                onChange={(v) => {
                  const copy = [...insights];
                  copy[i] = { ...ins, summary: v };
                  patch({ insights: copy });
                }}
              />
              <FriendlyPageLinkSelect
                label="Links to Detail Page"
                value={str(ins.targetPageType)}
                pages={pages}
                advancedMode={advancedMode}
                onChange={(pt) => {
                  const copy = [...insights];
                  copy[i] = { ...ins, targetPageType: pt };
                  patch({ insights: copy });
                }}
              />
            </div>
          ))}
        </div>
      );
    }
    if (sectionId === "challenges") {
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Heading</FLabel>
            <TextInput
              value={str(content.challengesHeading)}
              onChange={(v) => patch({ challengesHeading: v })}
            />
          </div>
          <div>
            <FLabel>Intro Sentence</FLabel>
            <TextInput
              value={str(content.challengesIntro)}
              onChange={(v) => patch({ challengesIntro: v })}
            />
          </div>
          <StringArrayField
            label="Challenge Bullets"
            items={arr<string>(content.challengesBullets)}
            onChange={(challengesBullets) => patch({ challengesBullets })}
          />
        </div>
      );
    }
  }

  /* ── INSIGHT DETAIL (1, 2, 3) ── */
  if (tpl === "insight_detail") {
    if (sectionId === "header") {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <FLabel>Insight #</FLabel>
              <input
                type="number"
                value={num(content.insightNumber, 1)}
                onChange={(e) =>
                  patch({ insightNumber: Number(e.target.value) || 1 })
                }
                className="w-full px-2.5 py-2 rounded-lg border border-[#E5E8DA] bg-white text-sm"
              />
            </div>
            <div className="col-span-2">
              <FLabel>Eyebrow</FLabel>
              <TextInput
                value={str(content.eyebrow)}
                onChange={(v) => patch({ eyebrow: v })}
              />
            </div>
          </div>
          <div>
            <FLabel>Insight Headline</FLabel>
            <TextArea
              rows={2}
              value={str(content.title)}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <div>
            <FLabel>Lead Summary</FLabel>
            <TextArea
              rows={3}
              value={str(content.detail)}
              onChange={(v) => patch({ detail: v })}
            />
          </div>
          <FriendlyImagePicker
            label="Custom Artwork (optional)"
            value={str(content.artworkUrl)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ artworkUrl: url })}
          />
        </div>
      );
    }
    if (sectionId === "bands") {
      const bands = arr<JsonObj>(content.bands);
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <FLabel>Content Bands ({bands.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  bands: [
                    ...bands,
                    { kind: "full_card", heading: "New Section", paragraphs: [""] },
                  ],
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer"
            >
              + Add Band
            </button>
          </div>
          {bands.map((b, bi) => {
            const upB = (fields: JsonObj) => {
              const copy = [...bands];
              copy[bi] = { ...b, ...fields };
              patch({ bands: copy });
            };
            const bKind = str(b.kind, "full_card");
            return (
              <div key={bi} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-[#424996]">
                    Band #{bi + 1} · {bKind.replace(/_/g, " ")}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      patch({ bands: bands.filter((_, idx) => idx !== bi) })
                    }
                    className="p-1 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {b.heading !== undefined && (
                  <TextInput
                    value={str(b.heading)}
                    onChange={(v) => upB({ heading: v })}
                    placeholder="Band heading"
                  />
                )}
                {b.paragraphs !== undefined && (
                  <StringArrayField
                    label="Paragraphs"
                    items={arr<string>(b.paragraphs)}
                    onChange={(paragraphs) => upB({ paragraphs })}
                  />
                )}
                {bKind === "card_with_callout" && (
                  <>
                    <div>
                      <FLabel>Indigo CTA Button Label</FLabel>
                      <TextInput
                        value={str(b.ctaLabel)}
                        onChange={(v) => upB({ ctaLabel: v })}
                      />
                    </div>
                    <FriendlyPageLinkSelect
                      label="CTA Button Target"
                      value={str(b.ctaTarget)}
                      pages={pages}
                      advancedMode={advancedMode}
                      onChange={(pt) => upB({ ctaTarget: pt })}
                    />
                    <StringArrayField
                      label="After-CTA Paragraphs"
                      items={arr<string>(b.afterParagraphs)}
                      onChange={(afterParagraphs) => upB({ afterParagraphs })}
                    />
                    <div>
                      <FLabel>Industry Insight Aside Callout</FLabel>
                      <TextArea
                        rows={4}
                        value={str(b.callout)}
                        onChange={(v) => upB({ callout: v })}
                      />
                    </div>
                  </>
                )}
                {bKind === "kpi_strip" && (
                  <div className="space-y-2">
                    {arr<JsonObj>(b.metrics).map((m, mi) => (
                      <div key={mi} className="p-2 rounded bg-white border border-[#E5E8DA] space-y-1.5">
                        <TextInput
                          value={str(m.label)}
                          onChange={(v) => {
                            const nextM = [...arr<JsonObj>(b.metrics)];
                            nextM[mi] = { ...m, label: v };
                            upB({ metrics: nextM });
                          }}
                        />
                        <TextInput
                          value={str(m.value)}
                          onChange={(v) => {
                            const nextM = [...arr<JsonObj>(b.metrics)];
                            nextM[mi] = { ...m, value: v };
                            upB({ metrics: nextM });
                          }}
                        />
                        <TextArea
                          rows={2}
                          value={str(m.detail)}
                          onChange={(v) => {
                            const nextM = [...arr<JsonObj>(b.metrics)];
                            nextM[mi] = { ...m, detail: v };
                            upB({ metrics: nextM });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                )}
                {bKind === "specialisation_panels" && (
                  <div className="space-y-2">
                    {arr<JsonObj>(b.panels).map((pan, pi) => {
                      const upPan = (fields: JsonObj) => {
                        const copy = [...arr<JsonObj>(b.panels)];
                        copy[pi] = { ...pan, ...fields };
                        upB({ panels: copy });
                      };
                      return (
                        <div key={pi} className="p-2.5 rounded-lg bg-white border border-[#E5E8DA] space-y-2">
                          <TextInput
                            value={str(pan.title)}
                            onChange={(v) => upPan({ title: v })}
                          />
                          <StringArrayField
                            label="Bullet Items"
                            items={arr<string>(pan.items)}
                            onChange={(items) => upPan({ items })}
                            multiline={false}
                          />
                          <TextInput
                            value={str(pan.chartTitle)}
                            onChange={(v) => upPan({ chartTitle: v })}
                            placeholder="Chart title"
                          />
                          <TextInput
                            value={str(pan.source)}
                            onChange={(v) => upPan({ source: v })}
                            placeholder="Chart source"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    }
  }

  /* ── WORKFORCE STRATEGIES ── */
  if (tpl === "workforce_strategies") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Badge</FLabel>
            <TextInput
              value={str(content.eyebrow)}
              onChange={(v) => patch({ eyebrow: v })}
            />
          </div>
          <div>
            <FLabel>Title</FLabel>
            <TextInput
              value={str(content.title)}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <div>
            <FLabel>Intro</FLabel>
            <TextArea
              rows={3}
              value={str(content.intro)}
              onChange={(v) => patch({ intro: v })}
            />
          </div>
          <FriendlyImagePicker
            label="Hero Graphic"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
        </div>
      );
    }
    if (sectionId === "strategies") {
      const strategies = arr<JsonObj>(content.strategies);
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <FLabel>Proposed Strategies ({strategies.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  strategies: [
                    ...strategies,
                    {
                      badge: `Strategy ${strategies.length + 1}`,
                      title: "New Workforce Strategy",
                      workforceInsight: "",
                      jscFunction: "",
                      objective: "",
                      approachIntro: "",
                      capabilityAreas: [],
                      deliverable: "",
                      impact: "",
                      timing: "",
                      stakeholders: [],
                    },
                  ],
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer"
            >
              + Add Strategy
            </button>
          </div>
          {strategies.map((st, si) => {
            const upSt = (fields: JsonObj) => {
              const copy = [...strategies];
              copy[si] = { ...st, ...fields };
              patch({ strategies: copy });
            };
            return (
              <div key={si} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <TextInput
                    value={str(st.badge, `Strategy ${si + 1}`)}
                    onChange={(v) => upSt({ badge: v })}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        strategies: strategies.filter((_, idx) => idx !== si),
                      })
                    }
                    className="p-1.5 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <TextArea
                  rows={2}
                  value={str(st.title)}
                  onChange={(v) => upSt({ title: v })}
                />
                <TextInput
                  value={str(st.workforceInsight)}
                  onChange={(v) => upSt({ workforceInsight: v })}
                  placeholder="Workforce Insight"
                />
                <TextInput
                  value={str(st.jscFunction)}
                  onChange={(v) => upSt({ jscFunction: v })}
                  placeholder="JSC Function"
                />
                <TextArea
                  rows={2}
                  value={str(st.objective)}
                  onChange={(v) => upSt({ objective: v })}
                  placeholder="Objective"
                />
                <TextArea
                  rows={2}
                  value={str(st.approachIntro)}
                  onChange={(v) => upSt({ approachIntro: v })}
                  placeholder="Approach"
                />
                <StringArrayField
                  label="Capability Areas"
                  items={arr<string>(st.capabilityAreas)}
                  onChange={(capabilityAreas) => upSt({ capabilityAreas })}
                  multiline={false}
                />
                <div className="grid grid-cols-2 gap-2">
                  <TextInput
                    value={str(st.deliverable)}
                    onChange={(v) => upSt({ deliverable: v })}
                    placeholder="Deliverable"
                  />
                  <TextInput
                    value={str(st.timing)}
                    onChange={(v) => upSt({ timing: v })}
                    placeholder="Anticipated timing"
                  />
                </div>
                <TextArea
                  rows={2}
                  value={str(st.impact)}
                  onChange={(v) => upSt({ impact: v })}
                  placeholder="Impact"
                />
                <StringArrayField
                  label="Key Stakeholders"
                  items={arr<string>(st.stakeholders)}
                  onChange={(stakeholders) => upSt({ stakeholders })}
                  multiline={false}
                />
              </div>
            );
          })}
        </div>
      );
    }
  }

  /* ── STRATEGY UPDATE HUB (2024 & 2025) ── */
  if (tpl === "strategy_update_hub") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <TextInput
            value={str(content.eyebrow)}
            onChange={(v) => patch({ eyebrow: v })}
            placeholder="Eyebrow"
          />
          <TextInput
            value={str(content.title)}
            onChange={(v) => patch({ title: v })}
            placeholder="Heading"
          />
          <StringArrayField
            label="Paragraphs"
            items={arr<string>(content.paragraphs)}
            onChange={(paragraphs) => patch({ paragraphs })}
          />
          <FriendlyImagePicker
            label="Hero Illustration"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
        </div>
      );
    }
    if (sectionId === "challenges") {
      const challenges = arr<JsonObj>(content.challenges);
      return (
        <div className="space-y-3">
          <FLabel>Workforce Challenges ({challenges.length})</FLabel>
          {challenges.map((ch, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <TextInput
                value={str(ch.label)}
                onChange={(v) => {
                  const copy = [...challenges];
                  copy[i] = { ...ch, label: v };
                  patch({ challenges: copy });
                }}
              />
              <TextInput
                value={str(ch.title)}
                onChange={(v) => {
                  const copy = [...challenges];
                  copy[i] = { ...ch, title: v };
                  patch({ challenges: copy });
                }}
              />
              <TextArea
                rows={3}
                value={str(ch.summary)}
                onChange={(v) => {
                  const copy = [...challenges];
                  copy[i] = { ...ch, summary: v };
                  patch({ challenges: copy });
                }}
              />
              <StringArrayField
                label="Bullets"
                items={arr<string>(ch.bullets)}
                onChange={(bullets) => {
                  const copy = [...challenges];
                  copy[i] = { ...ch, bullets };
                  patch({ challenges: copy });
                }}
                multiline={false}
              />
            </div>
          ))}
        </div>
      );
    }
    if (sectionId === "projects") {
      const projects = arr<JsonObj>(content.projects);
      return (
        <div className="space-y-3">
          {content.projectsHeading !== undefined && (
            <TextInput
              value={str(content.projectsHeading)}
              onChange={(v) => patch({ projectsHeading: v })}
              placeholder="Projects section heading"
            />
          )}
          {content.projectsIntro !== undefined && (
            <TextArea
              rows={2}
              value={str(content.projectsIntro)}
              onChange={(v) => patch({ projectsIntro: v })}
              placeholder="Projects intro"
            />
          )}
          {projects.map((p, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <TextInput
                value={str(p.eyebrow)}
                onChange={(v) => {
                  const copy = [...projects];
                  copy[i] = { ...p, eyebrow: v };
                  patch({ projects: copy });
                }}
              />
              <TextInput
                value={str(p.title)}
                onChange={(v) => {
                  const copy = [...projects];
                  copy[i] = { ...p, title: v };
                  patch({ projects: copy });
                }}
              />
              {p.summary !== undefined && (
                <TextArea
                  rows={3}
                  value={str(p.summary)}
                  onChange={(v) => {
                    const copy = [...projects];
                    copy[i] = { ...p, summary: v };
                    patch({ projects: copy });
                  }}
                />
              )}
              <FriendlyPageLinkSelect
                label="Opens Project Detail Page"
                value={str(p.targetPageType)}
                pages={pages}
                advancedMode={advancedMode}
                onChange={(pt) => {
                  const copy = [...projects];
                  copy[i] = { ...p, targetPageType: pt };
                  patch({ projects: copy });
                }}
              />
            </div>
          ))}
        </div>
      );
    }
  }

  /* ── STRATEGY PROJECT DETAIL ── */
  if (tpl === "strategy_project_detail") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <TextInput
            value={str(content.eyebrow)}
            onChange={(v) => patch({ eyebrow: v })}
          />
          <TextInput
            value={str(content.title)}
            onChange={(v) => patch({ title: v })}
          />
          <StringArrayField
            label="Paragraphs"
            items={arr<string>(content.paragraphs)}
            onChange={(paragraphs) => patch({ paragraphs })}
          />
          <FriendlyImagePicker
            label="Hero Graphic"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
        </div>
      );
    }
    if (sectionId === "aims") {
      return (
        <div className="space-y-3">
          <TextInput
            value={str(content.aimsHeading, "This project aims to:")}
            onChange={(v) => patch({ aimsHeading: v })}
          />
          <StringArrayField
            label="Aims"
            items={arr<string>(content.aims)}
            onChange={(aims) => patch({ aims })}
          />
        </div>
      );
    }
    if (sectionId === "priorities") {
      const priorities = arr<JsonObj>(content.priorities);
      return (
        <div className="space-y-3">
          {content.prioritiesLead !== undefined && (
            <TextInput
              value={str(content.prioritiesLead)}
              onChange={(v) => patch({ prioritiesLead: v })}
            />
          )}
          {priorities.map((pr, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <TextInput
                value={str(pr.title)}
                onChange={(v) => {
                  const copy = [...priorities];
                  copy[i] = { ...pr, title: v };
                  patch({ priorities: copy });
                }}
              />
              <TextArea
                rows={2}
                value={str(pr.description)}
                onChange={(v) => {
                  const copy = [...priorities];
                  copy[i] = { ...pr, description: v };
                  patch({ priorities: copy });
                }}
              />
            </div>
          ))}
        </div>
      );
    }
    if (sectionId === "parts") {
      const parts = arr<JsonObj>(content.reportParts);
      return (
        <div className="space-y-3">
          <TextInput
            value={str(content.partsHeading)}
            onChange={(v) => patch({ partsHeading: v })}
            placeholder="Heading"
          />
          {parts.map((pt, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <TextInput
                value={str(pt.title)}
                onChange={(v) => {
                  const copy = [...parts];
                  copy[i] = { ...pt, title: v };
                  patch({ reportParts: copy });
                }}
              />
              <TextArea
                rows={3}
                value={str(pt.description)}
                onChange={(v) => {
                  const copy = [...parts];
                  copy[i] = { ...pt, description: v };
                  patch({ reportParts: copy });
                }}
              />
            </div>
          ))}
        </div>
      );
    }
    if (sectionId === "table") {
      const tbl = (content.table as JsonObj) || {};
      const rows = arr<JsonObj>(tbl.rows);
      return (
        <div className="space-y-3">
          <TextInput
            value={str(tbl.heading)}
            onChange={(v) => patch({ table: { ...tbl, heading: v } })}
            placeholder="Table Heading"
          />
          <div className="grid grid-cols-2 gap-2">
            <TextInput
              value={str(tbl.col1Header, "Item")}
              onChange={(v) => patch({ table: { ...tbl, col1Header: v } })}
            />
            <TextInput
              value={str(tbl.col2Header, "Description")}
              onChange={(v) => patch({ table: { ...tbl, col2Header: v } })}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setCsvImportOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer"
            >
              <Upload className="w-3 h-3" /> Import CSV
            </button>
            <button
              type="button"
              onClick={() =>
                patch({
                  table: {
                    ...tbl,
                    rows: [...rows, { col1: "Item", col2: "Details" }],
                  },
                })
              }
              className="px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              + Add Row
            </button>
          </div>
          {rows.map((r, ri) => (
            <div key={ri} className="p-2.5 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <TextInput
                  value={str(r.col1)}
                  onChange={(v) => {
                    const copy = [...rows];
                    copy[ri] = { ...r, col1: v };
                    patch({ table: { ...tbl, rows: copy } });
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      table: {
                        ...tbl,
                        rows: rows.filter((_, idx) => idx !== ri),
                      },
                    })
                  }
                  className="p-1 text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <TextArea
                rows={2}
                value={str(r.col2)}
                onChange={(v) => {
                  const copy = [...rows];
                  copy[ri] = { ...r, col2: v };
                  patch({ table: { ...tbl, rows: copy } });
                }}
              />
            </div>
          ))}
          <CsvTableImportModal
            open={csvImportOpen}
            title="Import Table Rows from CSV"
            expectedColumnsHint={`${str(tbl.col1Header, "Column 1")}, ${str(tbl.col2Header, "Column 2")}`}
            sampleCsv={`"${str(tbl.col1Header, "Item")}","${str(tbl.col2Header, "Description")}"\n"Finding 1","Supporting detail"`}
            onClose={() => setCsvImportOpen(false)}
            onImportRows={(importedRows) =>
              patch({
                table: {
                  ...tbl,
                  rows: importedRows.map((row) => ({
                    col1: String(row[0] ?? ""),
                    col2: String(row[1] ?? ""),
                  })),
                },
              })
            }
          />
        </div>
      );
    }
    if (sectionId === "recommendations") {
      const recs = arr<JsonObj>(content.recommendations);
      return (
        <div className="space-y-3">
          <TextInput
            value={str(content.recommendationsHeading)}
            onChange={(v) => patch({ recommendationsHeading: v })}
          />
          {recs.map((rec, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <TextArea
                rows={3}
                value={str(rec.text)}
                onChange={(v) => {
                  const copy = [...recs];
                  copy[i] = { ...rec, text: v };
                  patch({ recommendations: copy });
                }}
              />
              <TextInput
                value={str(rec.outcome)}
                onChange={(v) => {
                  const copy = [...recs];
                  copy[i] = { ...rec, outcome: v };
                  patch({ recommendations: copy });
                }}
                placeholder="Primary Outcome"
              />
            </div>
          ))}
        </div>
      );
    }
    if (sectionId === "progress") {
      const pb = (content.progressBox as JsonObj) || {};
      return (
        <div className="space-y-3">
          <TextInput
            value={str(pb.title, "Next Steps")}
            onChange={(v) => patch({ progressBox: { ...pb, title: v } })}
          />
          <TextArea
            rows={3}
            value={str(pb.body)}
            onChange={(v) => patch({ progressBox: { ...pb, body: v } })}
          />
          <StringArrayField
            label="Progress Bullets"
            items={arr<string>(pb.bullets)}
            onChange={(bullets) => patch({ progressBox: { ...pb, bullets } })}
            multiline={false}
          />
        </div>
      );
    }
  }

  /* ── EXISTING STRATEGIES ── */
  if (tpl === "existing_strategies") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <TextInput
            value={str(content.eyebrow, "Workforce Strategies")}
            onChange={(v) => patch({ eyebrow: v })}
          />
          <TextInput
            value={str(content.title, "Existing Industry-Sector Strategies")}
            onChange={(v) => patch({ title: v })}
          />
          <TextArea
            rows={3}
            value={str(content.subtitle)}
            onChange={(v) => patch({ subtitle: v })}
          />
          <FriendlyImagePicker
            label="Hero Illustration"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
        </div>
      );
    }
    if (sectionId === "strategies") {
      const list = arr<JsonObj>(content.strategies);
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <FLabel>Jurisdiction Strategies ({list.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  strategies: [
                    ...list,
                    {
                      number: String(list.length + 1).padStart(2, "0"),
                      jurisdiction: "National",
                      period: "2026 – 2030",
                      title: "New Jurisdiction Strategy",
                      summary: "",
                      consultation: "",
                      update2024: "",
                      update2025: "",
                      update2026: "",
                    },
                  ],
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer"
            >
              + Add Strategy
            </button>
          </div>
          {list.map((st, i) => {
            const up = (fields: JsonObj) => {
              const copy = [...list];
              copy[i] = { ...st, ...fields };
              patch({ strategies: copy });
            };
            return (
              <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  <TextInput
                    value={str(st.number)}
                    onChange={(v) => up({ number: v })}
                    placeholder="01"
                  />
                  <TextInput
                    value={str(st.jurisdiction)}
                    onChange={(v) => up({ jurisdiction: v })}
                    placeholder="State"
                  />
                  <div className="flex items-center gap-1">
                    <TextInput
                      value={str(st.period)}
                      onChange={(v) => up({ period: v })}
                      placeholder="Period"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        patch({
                          strategies: list.filter((_, idx) => idx !== i),
                        })
                      }
                      className="p-1.5 text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <TextInput
                  value={str(st.title)}
                  onChange={(v) => up({ title: v })}
                  placeholder="Title"
                />
                <TextArea
                  rows={3}
                  value={str(st.summary)}
                  onChange={(v) => up({ summary: v })}
                  placeholder="Summary text"
                />
                <TextArea
                  rows={2}
                  value={str(st.consultation)}
                  onChange={(v) => up({ consultation: v })}
                  placeholder="Consultation note"
                />
                <TextArea
                  rows={2}
                  value={str(st.update2026)}
                  onChange={(v) => up({ update2026: v })}
                  placeholder="How this informs 2026 strategy"
                />
              </div>
            );
          })}
        </div>
      );
    }
  }

  /* ── FEDERAL INITIATIVES ── */
  if (tpl === "federal_initiatives") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <TextInput
            value={str(content.eyebrow, "Workforce Strategies")}
            onChange={(v) => patch({ eyebrow: v })}
          />
          <TextInput
            value={str(content.title, "Federal Government Initiatives")}
            onChange={(v) => patch({ title: v })}
          />
          <TextArea
            rows={3}
            value={str(content.subtitle)}
            onChange={(v) => patch({ subtitle: v })}
          />
          <FriendlyImagePicker
            label="Hero Illustration"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
        </div>
      );
    }
    if (sectionId === "initiatives") {
      const list = arr<JsonObj>(content.initiatives);
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <FLabel>Federal Initiatives ({list.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  initiatives: [
                    ...list,
                    {
                      number: String(list.length + 1).padStart(2, "0"),
                      owner: "Australian Government",
                      period: "2026 – ongoing",
                      title: "New Initiative",
                      summary: [""],
                    },
                  ],
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer"
            >
              + Add Initiative
            </button>
          </div>
          {list.map((it, i) => {
            const up = (fields: JsonObj) => {
              const copy = [...list];
              copy[i] = { ...it, ...fields };
              patch({ initiatives: copy });
            };
            return (
              <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  <TextInput
                    value={str(it.number)}
                    onChange={(v) => up({ number: v })}
                  />
                  <TextInput
                    value={str(it.owner)}
                    onChange={(v) => up({ owner: v })}
                  />
                  <div className="flex items-center gap-1">
                    <TextInput
                      value={str(it.period)}
                      onChange={(v) => up({ period: v })}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        patch({
                          initiatives: list.filter((_, idx) => idx !== i),
                        })
                      }
                      className="p-1.5 text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <TextInput
                  value={str(it.title)}
                  onChange={(v) => up({ title: v })}
                />
                <StringArrayField
                  label="Summary Paragraphs"
                  items={arr<string>(it.summary)}
                  onChange={(summary) => up({ summary })}
                />
              </div>
            );
          })}
        </div>
      );
    }
  }

  /* ── LOOKING FORWARD ── */
  if (tpl === "looking_forward") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <TextInput
            value={str(content.eyebrow, "Looking Forward")}
            onChange={(v) => patch({ eyebrow: v })}
          />
          <TextInput
            value={str(content.title)}
            onChange={(v) => patch({ title: v })}
          />
          <TextArea
            rows={4}
            value={str(content.intro)}
            onChange={(v) => patch({ intro: v })}
          />
          <FriendlyImagePicker
            label="Hero Graphic"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
        </div>
      );
    }
    if (sectionId === "cards") {
      const broader = arr<JsonObj>(content.broaderPriorities);
      const emerging = arr<JsonObj>(content.emergingPriorities);
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Broader Priorities Lead Sentence</FLabel>
            <TextArea
              rows={2}
              value={str(content.broaderIntro)}
              onChange={(v) => patch({ broaderIntro: v })}
            />
          </div>
          {broader.map((b, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <TextInput
                  value={str(b.label, "Broader priority")}
                  onChange={(v) => {
                    const copy = [...broader];
                    copy[i] = { ...b, label: v };
                    patch({ broaderPriorities: copy });
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      broaderPriorities: broader.filter((_, idx) => idx !== i),
                    })
                  }
                  className="p-1 text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <TextArea
                rows={2}
                value={str(b.title)}
                onChange={(v) => {
                  const copy = [...broader];
                  copy[i] = { ...b, title: v };
                  patch({ broaderPriorities: copy });
                }}
              />
            </div>
          ))}
          <div>
            <FLabel>Emerging Priorities Lead Sentence</FLabel>
            <TextArea
              rows={2}
              value={str(content.emergingIntro)}
              onChange={(v) => patch({ emergingIntro: v })}
            />
          </div>
          {emerging.map((em, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <TextInput
                  value={str(em.label, "Emerging priority")}
                  onChange={(v) => {
                    const copy = [...emerging];
                    copy[i] = { ...em, label: v };
                    patch({ emergingPriorities: copy });
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      emergingPriorities: emerging.filter((_, idx) => idx !== i),
                    })
                  }
                  className="p-1 text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <TextArea
                rows={2}
                value={str(em.title)}
                onChange={(v) => {
                  const copy = [...emerging];
                  copy[i] = { ...em, title: v };
                  patch({ emergingPriorities: copy });
                }}
              />
            </div>
          ))}
        </div>
      );
    }
    if (sectionId === "summary_box") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Highlighted Callout Text</FLabel>
            <TextArea
              rows={3}
              value={str(content.calloutText)}
              onChange={(v) => patch({ calloutText: v })}
            />
          </div>
          <LgHeroButtonsField
            label="Closing Action Buttons"
            buttons={resolveLgHeroButtons(content, [
              {
                label: `Download ${reportYear} PDF`,
                variant: "dark",
                icon: "download",
                linkType: "page",
                pageType: "downloads",
              },
              {
                label: "Revisit the Executive Summary",
                variant: "outline-green",
                linkType: "page",
                pageType: "executive_summary",
              },
            ])}
            pages={pages}
            advancedMode={advancedMode}
            onChange={(nextBtns) => patch({ heroButtons: nextBtns })}
          />
        </div>
      );
    }
  }

  /* ── DOWNLOADS ── */
  if (tpl === "downloads") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <TextInput
            value={str(content.eyebrow, "Download PDF")}
            onChange={(v) => patch({ eyebrow: v })}
          />
          <TextArea
            rows={2}
            value={str(content.title)}
            onChange={(v) => patch({ title: v })}
          />
        </div>
      );
    }
    if (sectionId === "full_report") {
      const full = (content.fullReport as JsonObj) || {};
      return (
        <div className="space-y-3">
          <TextInput
            value={str(full.heading, "FULL REPORT")}
            onChange={(v) => patch({ fullReport: { ...full, heading: v } })}
          />
          <TextInput
            value={str(full.title)}
            onChange={(v) => patch({ fullReport: { ...full, title: v } })}
          />
          <TextInput
            value={str(full.buttonLabel, `Open ${reportYear} PDF`)}
            onChange={(v) => patch({ fullReport: { ...full, buttonLabel: v } })}
          />
          <FriendlyPdfPicker
            label="Full Report PDF File / URL"
            value={str(full.url)}
            onChange={(url) => patch({ fullReport: { ...full, url } })}
          />
        </div>
      );
    }
    if (sectionId === "previous_reports") {
      const prev = arr<JsonObj>(content.previousReports);
      return (
        <div className="space-y-3">
          <TextInput
            value={str(content.previousHeading, "PREVIOUS REPORTS")}
            onChange={(v) => patch({ previousHeading: v })}
          />
          <div className="flex items-center justify-between">
            <FLabel>Previous PDF Links ({prev.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  previousReports: [
                    ...prev,
                    { year: String(reportYear - 1), title: "Correctional Services WIR", url: "" },
                  ],
                })
              }
              className="px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer"
            >
              + Add PDF
            </button>
          </div>
          {prev.map((pr, i) => {
            const up = (fields: JsonObj) => {
              const copy = [...prev];
              copy[i] = { ...pr, ...fields };
              patch({ previousReports: copy });
            };
            return (
              <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
                <div className="flex items-center gap-2">
                  <TextInput
                    value={str(pr.year)}
                    onChange={(v) => up({ year: v })}
                    placeholder="Year"
                  />
                  <TextInput
                    value={str(pr.title)}
                    onChange={(v) => up({ title: v })}
                    placeholder="Title"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        previousReports: prev.filter((_, idx) => idx !== i),
                      })
                    }
                    className="p-1.5 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <FriendlyPdfPicker
                  label="PDF Link"
                  value={str(pr.url)}
                  onChange={(url) => up({ url })}
                />
              </div>
            );
          })}
        </div>
      );
    }
  }

  /* ── STATE & TERRITORY / CUSTOM PAGE FALLBACK ── */
  if (tpl === "state_territory") {
    if (sectionId === "header") {
      return (
        <div className="space-y-4">
          <TextInput
            value={str(content.title)}
            onChange={(v) => patch({ title: v })}
            placeholder="Heading"
          />
          <TextArea
            rows={3}
            value={str(content.subtitle)}
            onChange={(v) => patch({ subtitle: v })}
            placeholder="Subtitle"
          />
        </div>
      );
    }
    if (sectionId === "states") {
      const states = arr<JsonObj>(content.states);
      return (
        <div className="space-y-3">
          <FLabel>Jurisdiction KPI Profiles ({states.length})</FLabel>
          {states.map((s, i) => (
            <div key={i} className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2">
              <div className="text-xs font-bold text-[#424996]">
                {str(s.code)} · {str(s.name)}
              </div>
              <TextInput
                value={str(s.overview)}
                onChange={(v) => {
                  const copy = [...states];
                  copy[i] = { ...s, overview: v };
                  patch({ states: copy });
                }}
                placeholder="Overview note"
              />
            </div>
          ))}
        </div>
      );
    }
  }

  /* ── CUSTOM PAGE HERO ── */
  if (tpl === "custom_page" && sectionId === "hero") {
    return (
      <div className="space-y-4">
        <div>
          <FLabel>Eyebrow Label (optional)</FLabel>
          <TextInput
            value={str(content.eyebrow)}
            onChange={(v) => patch({ eyebrow: v })}
          />
        </div>
        <div>
          <FLabel>Page Heading</FLabel>
          <TextInput
            value={str(content.title, page.title)}
            onChange={(v) => patch({ title: v })}
          />
        </div>
        <div>
          <FLabel>Intro Paragraph</FLabel>
          <TextArea
            rows={4}
            value={str(content.intro)}
            onChange={(v) => patch({ intro: v })}
          />
        </div>
      </div>
    );
  }

  return (
    <p className="text-xs text-[#535862]">
      Select Style tab or Add Extra Elements below to customize this section.
    </p>
  );
}

/* ── Section Form Wrapper (Content/Style Tabs + Extra Elements + Remove) ── */

function CsSectionForm({
  sectionId,
  page,
  pages,
  report,
  advancedMode,
  builtInSections,
  editorTab: externalTab,
  focusColumn,
  onChangePage,
  onSectionRemoved,
}: {
  sectionId: string;
  page: CmsChapterPage;
  pages: CmsChapterPage[];
  report: CmsReport;
  advancedMode: boolean;
  builtInSections: CsSectionDef[];
  editorTab?: "content" | "style";
  focusColumn?: { colIndex: number; nonce: number } | null;
  onChangePage: (patch: Partial<CmsChapterPage>) => void;
  onSectionRemoved?: () => void;
}) {
  const [localTab, setLocalTab] = useState<"content" | "style">("content");
  const [extrasExpanded, setExtrasExpanded] = useState(false);
  const content = (page.content || {}) as JsonObj;
  const tpl = resolveCsTemplateKey(
    page.pageType,
    str(content.csTemplate) || undefined
  );
  const customSections = getCustomSections(content);
  const customSec = customSections.find((s) => s.id === sectionId);
  const resolvedTab = externalTab ?? localTab;

  if (customSec) {
    return (
      <LgCustomSectionForm
        section={customSec}
        existingSections={builtInSections}
        pages={pages}
        advancedMode={advancedMode}
        editorTab={resolvedTab}
        focusColumn={focusColumn}
        onChange={(nextSec) => {
          const nextList = customSections.map((s) =>
            s.id === customSec.id ? nextSec : s
          );
          onChangePage({ content: { ...content, customSections: nextList } });
        }}
        onDelete={() => {
          const nextList = customSections.filter((s) => s.id !== customSec.id);
          const nextContent: JsonObj = { ...content };
          if (nextList.length === 0) delete nextContent.customSections;
          else nextContent.customSections = nextList;
          onChangePage({ content: nextContent });
          onSectionRemoved?.();
        }}
      />
    );
  }

  const canStyle = sectionId !== "footnotes";
  const hasSectionEyebrow =
    sectionId === "hero" &&
    (tpl === "transition" ||
      tpl === "introduction" ||
      tpl === "data_story" ||
      tpl === "looking_forward" ||
      tpl === "downloads" ||
      tpl === "custom_page");
  const sectionExtras = getSectionExtras(content, sectionId);

  const handleUpdateExtras = (nextEls: LgSectionElement[]) => {
    const prevMap = (content.sectionExtras || {}) as Record<string, LgSectionElement[]>;
    const nextMap = { ...prevMap };
    if (nextEls.length === 0) delete nextMap[sectionId];
    else nextMap[sectionId] = nextEls;
    const nextContent: JsonObj = { ...content };
    if (Object.keys(nextMap).length === 0) delete nextContent.sectionExtras;
    else nextContent.sectionExtras = nextMap;
    onChangePage({ content: nextContent });
  };

  return (
    <div className="space-y-4">
      {!externalTab && canStyle && (
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA]">
          <button
            type="button"
            onClick={() => setLocalTab("content")}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
              resolvedTab === "content"
                ? "bg-[#424996] text-white"
                : "bg-white text-[#535862]"
            }`}
          >
            Content
          </button>
          <button
            type="button"
            onClick={() => setLocalTab("style")}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
              resolvedTab === "style"
                ? "bg-[#424996] text-white"
                : "bg-white text-[#535862]"
            }`}
          >
            Style
          </button>
        </div>
      )}

      {resolvedTab === "style" && canStyle ? (
        <LgSectionStylePanel
          tpl={tpl}
          sectionId={sectionId}
          content={content}
          advancedMode={advancedMode}
          hasSectionEyebrow={hasSectionEyebrow}
          onChangeContent={(nextContent) => onChangePage({ content: nextContent })}
        />
      ) : (
        <>
          <CsSectionFormFields
            sectionId={sectionId}
            page={page}
            pages={pages}
            reportYear={report.year}
            advancedMode={advancedMode}
            onChangePage={onChangePage}
          />
          {sectionId === "hero" &&
            (tpl === "introduction" ||
              tpl === "transition" ||
              tpl === "custom_page" ||
              tpl === "methodology") && (
              <div className="pt-3 border-t border-[#E5E8DA]">
                <LgHeroButtonsField
                  buttons={resolveLgHeroButtons(content, [])}
                  pages={pages}
                  advancedMode={advancedMode}
                  onChange={(nextBtns) =>
                    onChangePage({ content: { ...content, heroButtons: nextBtns } })
                  }
                />
              </div>
            )}
          {canStyle && (
            <div className="pt-3 border-t border-[#E5E8DA] space-y-3">
              <button
                type="button"
                onClick={() => setExtrasExpanded((v) => !v)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F7F8F0] hover:bg-[#F0F5DF] border border-[#E5E8DA] text-xs font-extrabold text-[#252D02] cursor-pointer"
              >
                <span>
                  Add / Edit Extra Elements in Section ({sectionExtras.length})
                </span>
                {extrasExpanded || sectionExtras.length > 0 ? (
                  <ChevronUp className="w-4 h-4 text-[#598303]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#598303]" />
                )}
              </button>
              {(extrasExpanded || sectionExtras.length > 0) && (
                <LgElementsListEditor
                  elements={sectionExtras}
                  pages={pages}
                  advancedMode={advancedMode}
                  emptyMessage="Add extra headings, charts, stat boxes, cards, buttons, or images inside this section."
                  onChange={handleUpdateExtras}
                />
              )}
            </div>
          )}
          <div className="pt-3 border-t border-[#E5E8DA] flex justify-end">
            <button
              type="button"
              onClick={() => {
                const hidden = getHiddenSections(content);
                if (!hidden.includes(sectionId)) {
                  onChangePage({
                    content: {
                      ...content,
                      hiddenSections: [...hidden, sectionId],
                    },
                  });
                }
                onSectionRemoved?.();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-red-200 bg-white hover:bg-red-50 text-red-600 text-xs font-bold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove Section from Page</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ── CS Landing / Transition Visual Preview ── */

function CsTransitionVisualPreview({
  report,
  page,
  siteSettings,
  onSelectPageByType,
}: {
  report: CmsReport;
  page: CmsChapterPage;
  siteSettings: CmsSiteSettings | null;
  onSelectPageByType: (pageType: string) => void;
}) {
  const tc = (page.content || {}) as JsonObj;
  const hidden = getHiddenSections(tc);
  const heroStyle = getSectionStyleObj(tc, "hero");
  const introStyle = getSectionStyleObj(tc, "intro_card");
  const execStyle = getSectionStyleObj(tc, "exec_card");
  const logoUrl = resolveCmsAssetUrl(
    siteSettings?.logoDarkUrl ||
      siteSettings?.logoLightUrl ||
      SITE_SETTINGS.logoDarkUrl
  );

  return (
    <LgBuilderContentProvider content={tc} onNavigate={onSelectPageByType}>
      <div className="bg-[#FAFAF0] relative overflow-hidden flex flex-col justify-between font-sans antialiased">
        <div className="w-full bg-[#FAFAF0] border-b border-[#E9EAEB] px-6 py-3 flex items-center justify-between">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Public Skills Australia"
              className="h-8 w-auto object-contain"
            />
          ) : (
            <span className="font-bold text-sm text-[#252D02]">
              Public Skills Australia
            </span>
          )}
          <span className="bg-[#424996] text-white text-xs font-bold px-3.5 py-1.5 rounded-full uppercase">
            {report.sector?.badgeText || "Correctional Services"}
          </span>
        </div>

        <div className="p-6 sm:p-10 space-y-8">
          <LgCustomSectionSlot anchor="__top__" />
          {!hidden.includes("hero") && (
            <EditableBlock sectionId="hero" label="Headline & Intro Prompt">
              <div
                style={getLgBorderStyle(heroStyle, "all")}
                className="max-w-4xl mx-auto text-center space-y-4 py-4 px-5 rounded-2xl"
              >
                <p
                  style={getLgEyebrowColorStyle({ ...tc, ...heroStyle }, { color: "#598303" })}
                  className="text-xs font-semibold uppercase tracking-wider"
                >
                  {str(tc.eyebrow, `${report.year} • PUBLIC SKILLS AUSTRALIA`)}
                </p>
                <h1
                  style={getLgHeadingStyle(heroStyle)}
                  className="text-3xl font-bold text-[#252D02]"
                >
                  {str(tc.headline, report.title)}
                </h1>
                <p
                  style={getLgTextStyle(heroStyle)}
                  className="text-base font-medium text-[#535862]"
                >
                  <LgRichInline
                    text={str(
                      tc.promptText,
                      "Choose how you explore the digital report; begin with the introduction for a comprehensive overview, or go straight to the executive summary for the key insights and strategies."
                    )}
                  />
                </p>
                {Array.isArray(tc.heroButtons) && tc.heroButtons.length > 0 && (
                  <LgHeroActionButtons
                    buttons={resolveLgHeroButtons(tc)}
                    align="center"
                    onNavigate={onSelectPageByType}
                  />
                )}
              </div>
            </EditableBlock>
          )}

          <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />

          {(!hidden.includes("intro_card") || !hidden.includes("exec_card")) && (
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {!hidden.includes("intro_card") && (
                <EditableBlock sectionId="intro_card" label="Introduction Card">
                  <div
                    style={{
                      borderTopColor: "#9CA9D2",
                      ...getLgBorderStyle(introStyle, "top"),
                    }}
                    className="h-full bg-white rounded-2xl border border-[#E9EAEB] border-t-12 p-7 flex flex-col justify-between"
                  >
                    <div>
                      <h2
                        style={{ color: "#9CA9D2", ...getLgHeadingStyle(introStyle) }}
                        className="text-2xl font-bold mb-3"
                      >
                        {str(tc.introCardTitle, "Introduction")}
                      </h2>
                      <p
                        style={getLgTextStyle(introStyle)}
                        className="text-xs text-[#535862] leading-relaxed mb-6"
                      >
                        <LgRichInline
                          text={str(tc.introCardDescription, report.landingIntroDesc || "")}
                        />
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectPageByType("introduction");
                      }}
                      className="font-bold text-xs px-5 py-2 rounded-full bg-[#8AC900] text-[#252D02] inline-flex items-center gap-2 w-fit cursor-pointer"
                    >
                      <span>{str(tc.introButtonLabel, "Explore the Introduction")}</span>
                      <span>→</span>
                    </button>
                  </div>
                </EditableBlock>
              )}

              {!hidden.includes("exec_card") && (
                <EditableBlock sectionId="exec_card" label="Executive Summary Card">
                  <div
                    style={{
                      borderTopColor: "#424996",
                      ...getLgBorderStyle(execStyle, "top"),
                    }}
                    className="h-full bg-white rounded-2xl border border-[#E9EAEB] border-t-12 p-7 flex flex-col justify-between"
                  >
                    <div>
                      <h2
                        style={{ color: "#424996", ...getLgHeadingStyle(execStyle) }}
                        className="text-2xl font-bold mb-3"
                      >
                        {str(tc.execCardTitle, "Executive Summary")}
                      </h2>
                      <p
                        style={getLgTextStyle(execStyle)}
                        className="text-xs text-[#535862] leading-relaxed mb-6"
                      >
                        <LgRichInline
                          text={str(tc.execCardDescription, report.landingExecDesc || "")}
                        />
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectPageByType("executive_summary");
                      }}
                      className="font-bold text-xs px-5 py-2 rounded-full bg-[#8AC900] text-[#252D02] inline-flex items-center gap-2 w-fit cursor-pointer"
                    >
                      <span>{str(tc.execButtonLabel, "Explore the Executive Summary")}</span>
                      <span>→</span>
                    </button>
                  </div>
                </EditableBlock>
              )}
            </div>
          )}

          <LgCustomSectionSlot anchor="__bottom__" />
        </div>
      </div>
    </LgBuilderContentProvider>
  );
}

/* ── Main Correctional Services Visual Studio Component ── */

export default function CsVisualPageEditor({
  report,
  pages,
  page,
  siteSettings,
  saving,
  isDirty,
  readOnly,
  sidebarCollapsed,
  onToggleSidebar,
  onChangePage,
  onSavePage,
  onDeletePage,
  onPageRestored,
  onSelectPageByType,
}: {
  report: CmsReport;
  pages: CmsChapterPage[];
  page: CmsChapterPage;
  siteSettings: CmsSiteSettings | null;
  saving: boolean;
  isDirty: boolean;
  readOnly: boolean;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onChangePage: (patch: Partial<CmsChapterPage>) => void;
  onSavePage: () => void;
  onDeletePage: () => void;
  onPageRestored?: (restored: CmsChapterPage) => void;
  onSelectPageByType: (pageType: string) => void;
}) {
  const [viewMode, setViewMode] = useState<ViewMode>("visual");
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [editorTab, setEditorTab] = useState<"content" | "style">("content");
  const [advancedMode, setAdvancedMode] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);
  const [rawText, setRawText] = useState(() =>
    JSON.stringify(page.content || {}, null, 2)
  );
  const [rawError, setRawError] = useState<string | null>(null);
  const [addSectionOpen, setAddSectionOpen] = useState(false);
  const [addSectionContext, setAddSectionContext] = useState<{
    anchorId?: string;
    placement?: "before" | "after";
    insertBeforeSectionId?: string;
  } | null>(null);
  const [elementFocusRequest, setElementFocusRequest] = useState<{
    sectionId: string;
    colIndex: number;
    nonce: number;
  } | null>(null);
  const [past, setPast] = useState<
    Array<Pick<CmsChapterPage, "title" | "isVisible" | "paletteMode" | "subSectorCode" | "content" | "footnotes">>
  >([]);
  const [future, setFuture] = useState<
    Array<Pick<CmsChapterPage, "title" | "isVisible" | "paletteMode" | "subSectorCode" | "content" | "footnotes">>
  >([]);
  const [savePageTplOpen, setSavePageTplOpen] = useState(false);
  const [pageTplName, setPageTplName] = useState("");
  const [pageTplDesc, setPageTplDesc] = useState("");
  const [pageTplCat, setPageTplCat] = useState("General");
  const [savingPageTpl, setSavingPageTpl] = useState(false);
  const [pageTplStatus, setPageTplStatus] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [revisions, setRevisions] = useState<CmsChapterPageRevision[]>([]);
  const [restoreConfirmRev, setRestoreConfirmRev] =
    useState<CmsChapterPageRevision | null>(null);
  const [restoringRev, setRestoringRev] = useState(false);

  const pageRef = useRef(page);
  pageRef.current = page;

  useEffect(() => {
    setActiveSectionId(null);
    setEditorTab("content");
    setShowRawJson(false);
    setPast([]);
    setFuture([]);
    setRawText(JSON.stringify(page.content || {}, null, 2));
  }, [page.id]);

  const makeSnapshot = (p: CmsChapterPage) => ({
    title: p.title,
    isVisible: p.isVisible,
    paletteMode: p.paletteMode,
    subSectorCode: p.subSectorCode,
    content: JSON.parse(JSON.stringify(p.content || {})),
    footnotes: JSON.parse(JSON.stringify(p.footnotes || [])),
  });

  const applyPageChange = useCallback(
    (patch: Partial<CmsChapterPage>) => {
      if (readOnly) return;
      const snap = makeSnapshot(pageRef.current);
      setPast((prev) => [...prev.slice(-24), snap]);
      setFuture([]);
      onChangePage(patch);
    },
    [onChangePage, readOnly]
  );

  const handleUndo = useCallback(() => {
    if (readOnly || past.length === 0) return;
    const prevSnap = past[past.length - 1];
    const currSnap = makeSnapshot(pageRef.current);
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [currSnap, ...f.slice(0, 24)]);
    onChangePage(prevSnap);
  }, [onChangePage, past, readOnly]);

  const handleRedo = useCallback(() => {
    if (readOnly || future.length === 0) return;
    const nextSnap = future[0];
    const currSnap = makeSnapshot(pageRef.current);
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-24), currSnap]);
    onChangePage(nextSnap);
  }, [future, onChangePage, readOnly]);

  const csTemplate = str(page.content?.csTemplate);
  const isCustomModularPage =
    page.pageType === "custom_page" ||
    page.pageType.startsWith("custom_page_") ||
    str(page.content?.renderMode) === "modular_blocks" ||
    str(page.content?.lgTemplate) === "custom_page";
  const effectiveTemplateKey = isCustomModularPage ? "custom_page" : csTemplate;

  const builtInSections = useMemo(
    () =>
      getCsSectionsForPage(
        page.pageType,
        effectiveTemplateKey,
        report.year
      ),
    [page.pageType, effectiveTemplateKey, report.year]
  );
  const hiddenSections = useMemo(
    () => getHiddenSections(page.content),
    [page.content]
  );
  const customSections = useMemo(
    () => getCustomSections(page.content),
    [page.content]
  );

  const visibleBuiltIn = builtInSections.filter(
    (s) => !hiddenSections.includes(s.id)
  );
  const sections: CsSectionDef[] = [
    ...visibleBuiltIn,
    ...customSections.map((cs) => ({
      id: cs.id,
      label: cs.label || "Custom Section",
    })),
  ];

  const resolvedActiveSection =
    activeSectionId && sections.some((s) => s.id === activeSectionId)
      ? activeSectionId
      : null;
  const activeIdx = sections.findIndex((s) => s.id === resolvedActiveSection);
  const activeDef = activeIdx >= 0 ? sections[activeIdx] : null;
  const activeCanStyle = Boolean(activeDef && activeDef.id !== "footnotes");
  const resolvedEditorTab = activeCanStyle ? editorTab : "content";

  const activeHasCustomStyle = useMemo(() => {
    if (!activeDef || !activeCanStyle) return false;
    const contentObj = (page.content || {}) as JsonObj;
    const stylesMap = (contentObj.sectionStyles || {}) as Record<string, JsonObj>;
    if (stylesMap[activeDef.id] && Object.keys(stylesMap[activeDef.id]).length > 0) {
      return true;
    }
    const cs = customSections.find((s) => s.id === activeDef.id);
    return Boolean(
      cs && (cs.backgroundColor || (cs.style && Object.keys(cs.style).length > 0))
    );
  }, [activeDef, activeCanStyle, customSections, page.content]);

  const handleSelectSection = useCallback((id: string) => {
    setActiveSectionId(id);
    if (id === "footnotes") setEditorTab("content");
    if (typeof document !== "undefined") {
      document
        .querySelector(`[data-visual-section="${id}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, []);

  const openAddSection = useCallback(
    (
      anchorId?: string,
      placement: "before" | "after" = "after",
      insertBeforeSectionId?: string
    ) => {
      if (readOnly) return;
      setAddSectionContext(
        anchorId ? { anchorId, placement, insertBeforeSectionId } : null
      );
      setAddSectionOpen(true);
    },
    [readOnly]
  );

  const handleRequestAddElement = useCallback(
    (secId: string, colIndex = 0) => {
      if (readOnly) return;
      setShowRawJson(false);
      setEditorTab("content");
      setActiveSectionId(secId);
      setElementFocusRequest({ sectionId: secId, colIndex, nonce: Date.now() });
    },
    [readOnly]
  );

  const handleHideSectionFromCanvas = useCallback(
    (secId: string) => {
      if (readOnly) return;
      if (customSections.some((cs) => cs.id === secId)) {
        applyPageChange({
          content: {
            ...(page.content || {}),
            customSections: customSections.filter((cs) => cs.id !== secId),
          },
        });
      } else {
        applyPageChange({
          content: {
            ...(page.content || {}),
            hiddenSections: Array.from(new Set([...hiddenSections, secId])),
          },
        });
      }
      setActiveSectionId((prev) => (prev === secId ? null : prev));
    },
    [applyPageChange, customSections, hiddenSections, page.content, readOnly]
  );

  const openHistoryModal = async () => {
    setHistoryOpen(true);
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const list = await getChapterPageRevisions(page.id);
      setRevisions(list);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : "Failed to load history"
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const confirmRestoreRevision = async () => {
    if (!restoreConfirmRev || readOnly) return;
    setRestoringRev(true);
    try {
      const restored = await restoreChapterPageRevision(
        page.id,
        restoreConfirmRev.id
      );
      setPast([]);
      setFuture([]);
      onPageRestored?.(restored);
      setRestoreConfirmRev(null);
      setHistoryOpen(false);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : "Failed to restore revision"
      );
    } finally {
      setRestoringRev(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!readOnly && !saving) onSavePage();
        return;
      }
      if (e.key === "Escape") {
        if (restoreConfirmRev) setRestoreConfirmRev(null);
        else if (historyOpen) setHistoryOpen(false);
        else if (addSectionOpen) {
          setAddSectionOpen(false);
          setAddSectionContext(null);
        } else if (activeSectionId) {
          setActiveSectionId(null);
        }
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName || "";
      const isTextField =
        tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (!isTextField && mod && !readOnly) {
        if (e.key.toLowerCase() === "z" && !e.shiftKey) {
          e.preventDefault();
          handleUndo();
        } else if (
          (e.key.toLowerCase() === "z" && e.shiftKey) ||
          e.key.toLowerCase() === "y"
        ) {
          e.preventDefault();
          handleRedo();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    readOnly,
    saving,
    onSavePage,
    restoreConfirmRev,
    historyOpen,
    addSectionOpen,
    activeSectionId,
    handleUndo,
    handleRedo,
  ]);

  const liveData: PublicReportPageResponse = useMemo(() => {
    const sector = report.sector || {
      id: report.sectorId,
      code: "correctional-services",
      slug: "correctional-services",
      name: "Correctional Services",
      badgeText: "Correctional Services",
      shortCode: "CS",
      primaryColor: "#424996",
      secondaryColor: "#9CA9D2",
      accentColor: "#8AC900",
      surfaceTint: "#F0F0F7",
      borderTint: "#9CA9D2",
      headerBg: "#252D02",
      subtitle: "Correctional Services workforce insights",
      defaultCoverImage: "/images/reports/sector-card-correctional-services.png",
      subSectors: [],
    };
    const resolvedTheme: ResolvedThemeTokens = {
      paletteMode: page.paletteMode || "SECTOR",
      subSectorCode: page.subSectorCode,
      headerBg: sector.headerBg,
      primaryColor: sector.primaryColor,
      secondaryColor: sector.secondaryColor,
      accentColor: sector.accentColor,
      surfaceTint: sector.surfaceTint,
      borderTint: sector.borderTint,
      notesColor: "#598303",
      pageBg: "#FAFAF0",
      cta: siteSettings?.ctaColours || FALLBACK_CS_CTA_COLOURS,
    };
    return {
      siteSettings: siteSettings || {
        title: "Public Skills Australia — Workforce Insights Reports",
        description: "",
        logoLightUrl: SITE_SETTINGS.logoLightUrl,
        logoDarkUrl: SITE_SETTINGS.logoDarkUrl,
        introVideoUrl: "",
        psaBrandPalette: {},
        ctaColours: FALLBACK_CS_CTA_COLOURS,
        homePageConfig: {},
      },
      report,
      sector,
      page,
      resolvedTheme,
      navigation: pages
        .filter((p) => p.pageType !== "transition")
        .map((p) => ({
          id: p.id,
          pageType: p.pageType,
          title: p.title,
          slug: p.slug,
          sortOrder: p.sortOrder,
          paletteMode: p.paletteMode,
        })),
    };
  }, [report, page, pages, siteSettings]);

  const blockPalette = useMemo(
    () =>
      resolveCmsBlockPalette({
        sectorCode: liveData.sector.code,
        sectorName: liveData.sector.name,
        sector: liveData.sector,
        theme: liveData.resolvedTheme,
        paletteMode: page.paletteMode,
        subSectorCode: page.subSectorCode,
      }),
    [liveData.sector, liveData.resolvedTheme, page.paletteMode, page.subSectorCode]
  );

  const friendlyTemplateTitle = getCsTemplateDisplayName(
    resolveCsTemplateKey(page.pageType, effectiveTemplateKey || undefined),
    report.year
  );

  const previewHref =
    page.pageType !== "transition"
      ? `/reports/cms/${report.slug}/${page.pageType}?preview=1`
      : `/reports/cms/${report.slug}?preview=1`;

  return (
    <CmsBlockThemeProvider palette={blockPalette}>
      <RichTextFootnotesContext.Provider value={page.footnotes || []}>
        <div className="space-y-3">
          {/* Studio Control Toolbar */}
          <div className="bg-white rounded-2xl border border-[#E5E8DA] p-4 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={onToggleSidebar}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E8DA] bg-[#F7F8F0] hover:bg-[#F0F5DF] text-xs font-bold text-[#252D02] cursor-pointer"
                  title={sidebarCollapsed ? "Show chapter list" : "Expand canvas"}
                >
                  <PanelLeft className="w-4 h-4 text-[#424996]" />
                  <span className="hidden sm:inline">
                    {sidebarCollapsed ? "Show Chapters" : "Hide Chapters"}
                  </span>
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase text-[#424996] truncate">
                      {friendlyTemplateTitle}
                    </span>
                    {readOnly && (
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-300 text-slate-700 text-[10px] font-bold">
                        Read-Only Reviewer
                      </span>
                    )}
                    {isDirty && !readOnly && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold">
                        Unsaved changes
                      </span>
                    )}
                  </div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#252D02] truncate">
                    {page.title}
                  </h2>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!readOnly && (
                  <div className="inline-flex items-center bg-[#F7F8F0] p-1 rounded-full border border-[#E5E8DA]">
                    <button
                      type="button"
                      disabled={past.length === 0}
                      onClick={handleUndo}
                      title="Undo (Ctrl+Z)"
                      className="p-1.5 rounded-full text-[#252D02] hover:bg-white disabled:opacity-30 cursor-pointer"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={future.length === 0}
                      onClick={handleRedo}
                      title="Redo (Ctrl+Y)"
                      className="p-1.5 rounded-full text-[#252D02] hover:bg-white disabled:opacity-30 cursor-pointer"
                    >
                      <Redo2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {viewMode === "form" && (
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode("visual");
                      setActiveSectionId(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
                  >
                    <MousePointerClick className="w-3.5 h-3.5" />
                    <span>Back to Visual Canvas</span>
                  </button>
                )}

                {/* More Tools Menu */}
                <div className="relative">
                  {moreMenuOpen && (
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setMoreMenuOpen(false)}
                      aria-hidden="true"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setMoreMenuOpen((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-xs font-bold text-[#252D02] cursor-pointer ${
                      moreMenuOpen ? "relative z-20" : ""
                    }`}
                  >
                    <MoreHorizontal className="w-3.5 h-3.5 text-[#424996]" />
                    <span>More</span>
                  </button>
                  {moreMenuOpen && (
                    <div className="absolute right-0 mt-1.5 w-56 rounded-2xl border border-[#E5E8DA] bg-white shadow-xl py-1.5 z-20 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          openHistoryModal();
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-[#F7F8F0] text-[#252D02] font-semibold cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5 text-[#424996]" />
                        <span>Revision History</span>
                      </button>
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            setPageTplName(page.title || "Reusable CS Chapter");
                            setPageTplDesc("");
                            setPageTplStatus(null);
                            setSavePageTplOpen(true);
                          }}
                          className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-[#F7F8F0] text-[#252D02] font-semibold cursor-pointer"
                        >
                          <BookmarkPlus className="w-3.5 h-3.5 text-[#424996]" />
                          <span>Save Page as Template</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          setShowRawJson(false);
                          if (viewMode === "visual") setViewMode("form");
                          else {
                            setViewMode("visual");
                            setActiveSectionId(null);
                          }
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-[#F7F8F0] text-[#252D02] font-semibold cursor-pointer"
                      >
                        {viewMode === "visual" ? (
                          <>
                            <ListChecks className="w-3.5 h-3.5 text-[#424996]" />
                            <span>All Fields View</span>
                          </>
                        ) : (
                          <>
                            <MousePointerClick className="w-3.5 h-3.5 text-[#424996]" />
                            <span>Visual Canvas View</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextAdv = !advancedMode;
                          setAdvancedMode(nextAdv);
                          if (!nextAdv) setShowRawJson(false);
                          setMoreMenuOpen(false);
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 hover:bg-[#F7F8F0] text-[#252D02] font-semibold cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <SlidersHorizontal className="w-3.5 h-3.5 text-[#424996]" />
                          <span>Advanced Mode</span>
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            advancedMode
                              ? "bg-[#252D02] text-white"
                              : "bg-[#F7F8F0] text-[#535862]"
                          }`}
                        >
                          {advancedMode ? "ON" : "OFF"}
                        </span>
                      </button>
                      {advancedMode && (
                        <button
                          type="button"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            setRawText(JSON.stringify(page.content || {}, null, 2));
                            setRawError(null);
                            setShowRawJson((v) => !v);
                          }}
                          className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-[#F7F8F0] text-[#252D02] font-semibold cursor-pointer border-t border-[#E5E8DA] mt-1 pt-2"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#424996]" />
                          <span>
                            {showRawJson ? "Exit Raw JSON" : "Edit Raw JSON"}
                          </span>
                        </button>
                      )}
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            onDeletePage();
                          }}
                          className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-red-50 text-red-600 font-semibold cursor-pointer border-t border-[#E5E8DA] mt-1 pt-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete Chapter Page</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <Link
                  href={previewHref}
                  target="_blank"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#B2DB79] bg-[#F0F5DF] text-[#416102] text-xs font-bold no-underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </Link>

                {!readOnly && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={onSavePage}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#8AC900] hover:bg-[#699A05] hover:text-white text-[#252D02] text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? "Saving..." : "Save Chapter"}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Section Jump Bar */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E5E8DA]">
              <span className="text-[11px] font-bold uppercase text-[#535862] mr-1">
                Sections:
              </span>
              {sections.map((sec) => {
                const isAct = resolvedActiveSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => handleSelectSection(sec.id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      isAct
                        ? "bg-[#424996] text-white border-[#424996]"
                        : "bg-[#F7F8F0] text-[#252D02] border-[#E5E8DA] hover:bg-[#F0F0F7] hover:border-[#9CA9D2]"
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => openAddSection()}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#8AC900] hover:bg-[#77A60D] text-[#252D02] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Section
                </button>
              )}
            </div>

            {/* Hidden Sections Restore Bar */}
            {hiddenSections.length > 0 && !readOnly && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-dashed border-[#E5E8DA]">
                <span className="text-[11px] font-bold uppercase text-[#535862] mr-1">
                  Removed Sections:
                </span>
                {hiddenSections.map((hid) => {
                  const secDef = builtInSections.find((b) => b.id === hid);
                  return (
                    <button
                      key={hid}
                      type="button"
                      onClick={() => {
                        const nextHidden = hiddenSections.filter((x) => x !== hid);
                        const nextContent: JsonObj = { ...(page.content || {}) };
                        if (nextHidden.length === 0) delete nextContent.hiddenSections;
                        else nextContent.hiddenSections = nextHidden;
                        applyPageChange({ content: nextContent });
                        setActiveSectionId(hid);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border border-[#B2DB79] bg-white hover:bg-[#F0F5DF] text-[#416102] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restore {secDef?.label || hid}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Advanced Page Meta Bar */}
            {advancedMode && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA]">
                <div>
                  <FLabel>Chapter Title</FLabel>
                  <TextInput
                    value={page.title}
                    onChange={(v) => applyPageChange({ title: v })}
                  />
                </div>
                <div>
                  <FLabel>Colour Rule</FLabel>
                  <select
                    disabled={readOnly}
                    value={page.paletteMode}
                    onChange={(e) =>
                      applyPageChange({
                        paletteMode: e.target.value as CmsChapterPage["paletteMode"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-xs bg-white disabled:opacity-60"
                  >
                    <option value="GLOBAL_PSA">GLOBAL_PSA (PSA Green)</option>
                    <option value="SECTOR">SECTOR ({report.sector?.shortCode})</option>
                    <option value="SUB_SECTOR">SUB_SECTOR</option>
                  </select>
                </div>
                <div className="flex items-end justify-end gap-2">
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => applyPageChange({ isVisible: !page.isVisible })}
                    className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg border text-xs font-bold cursor-pointer disabled:opacity-60 ${
                      page.isVisible
                        ? "bg-white border-[#B2DB79] text-[#416102]"
                        : "bg-amber-50 border-amber-200 text-amber-800"
                    }`}
                  >
                    {page.isVisible ? (
                      <>
                        <Eye className="w-3.5 h-3.5" /> Visible
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Hidden
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Main Studio Body */}
          {showRawJson && advancedMode ? (
            <div className="bg-white rounded-2xl border border-[#E5E8DA] p-6 space-y-3">
              <FLabel>Advanced Raw JSON Content</FLabel>
              <textarea
                rows={22}
                readOnly={readOnly}
                value={rawText}
                onChange={(e) => {
                  const val = e.target.value;
                  setRawText(val);
                  try {
                    const parsed = JSON.parse(val) as JsonObj;
                    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
                      setRawError(null);
                      applyPageChange({ content: parsed });
                    } else {
                      setRawError("Root JSON value must be an object.");
                    }
                  } catch (err) {
                    setRawError(
                      err instanceof Error ? err.message : "Invalid JSON syntax"
                    );
                  }
                }}
                className="w-full p-3 rounded-xl border border-[#E5E8DA] font-mono text-xs bg-[#F7F8F0]"
              />
              {rawError && (
                <p className="text-xs font-bold text-red-600">{rawError}</p>
              )}
            </div>
          ) : viewMode === "form" ? (
            <fieldset disabled={readOnly} className="space-y-4 min-w-0 w-full max-w-full">
              {sections.map((sec) => (
                <div
                  key={sec.id}
                  className="bg-white rounded-2xl border border-[#E5E8DA] p-5 space-y-4"
                >
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#424996] border-b border-[#E5E8DA] pb-2">
                    {sec.label}
                  </h3>
                  <CsSectionForm
                    sectionId={sec.id}
                    page={page}
                    pages={pages}
                    report={report}
                    advancedMode={advancedMode}
                    builtInSections={builtInSections}
                    onChangePage={applyPageChange}
                    onSectionRemoved={() => setActiveSectionId(null)}
                  />
                </div>
              ))}
            </fieldset>
          ) : (
            <div className="flex flex-col xl:flex-row gap-5 items-start relative">
              {/* Live Real Block Preview Frame */}
              <div
                data-cms-report-root
                className="flex-1 min-w-0 w-full rounded-2xl border border-[#D8D4CC] bg-[#FAFAF0] overflow-hidden shadow-sm"
              >
                <div className="bg-[#252D02] text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#8AC900] inline-block" />
                    <span className="font-bold">Live Visual Preview</span>
                    <span className="text-white/70 hidden sm:inline">
                      — Click any outlined block to {readOnly ? "inspect" : "edit its content"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-full bg-white/10 p-0.5">
                      {(
                        [
                          ["desktop", "Desktop", Monitor],
                          ["tablet", "Tablet", Tablet],
                          ["mobile", "Mobile", Smartphone],
                        ] as const
                      ).map(([vp, title, Icon]) => (
                        <button
                          key={vp}
                          type="button"
                          onClick={() => setPreviewViewport(vp)}
                          title={`${title} preview`}
                          className={`p-1 rounded-full cursor-pointer transition-colors ${
                            previewViewport === vp
                              ? "bg-[#8AC900] text-[#252D02]"
                              : "text-white/75 hover:text-white"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </button>
                      ))}
                    </div>
                    <span className="text-[11px] font-semibold text-[#9CA9D2] hidden md:inline">
                      {report.year} · {friendlyTemplateTitle}
                    </span>
                  </div>
                </div>

                <div
                  className={
                    previewViewport === "tablet"
                      ? "max-w-[768px] mx-auto my-4 rounded-xl border border-[#D8D4CC] overflow-hidden shadow-md bg-[#FAFAF0]"
                      : previewViewport === "mobile"
                        ? "max-w-[390px] mx-auto my-4 rounded-xl border border-[#D8D4CC] overflow-hidden shadow-md bg-[#FAFAF0]"
                        : ""
                  }
                >
                  <VisualEditProvider
                    enabled={!readOnly}
                    activeSectionId={resolvedActiveSection}
                    onSelectSection={handleSelectSection}
                    onHideSection={readOnly ? undefined : handleHideSectionFromCanvas}
                    onRequestAddSection={readOnly ? undefined : openAddSection}
                    onRequestAddElement={readOnly ? undefined : handleRequestAddElement}
                  >
                    {page.pageType === "transition" ? (
                      <CsTransitionVisualPreview
                        report={report}
                        page={page}
                        siteSettings={siteSettings}
                        onSelectPageByType={onSelectPageByType}
                      />
                    ) : isCustomModularPage ? (
                      <div className="p-4 sm:p-6">
                        <UniversalCustomPageView
                          data={liveData}
                          content={page.content || {}}
                          onNavigate={onSelectPageByType}
                        />
                      </div>
                    ) : (
                      <div className="p-4 sm:p-6">
                        <CorrectionalServicesCmsPageView
                          data={liveData}
                          content={page.content || {}}
                          shellSlug={`cms/${report.slug}`}
                          onNavigate={onSelectPageByType}
                        />
                      </div>
                    )}
                  </VisualEditProvider>
                </div>
              </div>

              {resolvedActiveSection && activeDef && (
                <div
                  onClick={() => setActiveSectionId(null)}
                  className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px]"
                  aria-hidden="true"
                />
              )}

              {resolvedActiveSection && activeDef && (
                <div
                  role="complementary"
                  aria-label="Block Editor"
                  data-admin-ui="true"
                  className="fixed inset-y-0 right-0 z-50 w-full max-w-[460px] bg-white shadow-2xl border-l border-[#E5E8DA] flex flex-col"
                >
                  <div className="px-5 py-4 border-b border-[#E5E8DA] flex items-center justify-between gap-2 bg-[#F7F8F0]">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#424996]">
                        Editing Block {activeIdx + 1} of {sections.length}
                      </div>
                      <h3 className="text-base font-extrabold text-[#252D02] truncate">
                        {activeDef.label}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={activeIdx <= 0}
                        onClick={() =>
                          activeIdx > 0 && handleSelectSection(sections[activeIdx - 1].id)
                        }
                        className="p-1.5 rounded-lg border border-[#E5E8DA] bg-white text-[#252D02] disabled:opacity-30 cursor-pointer"
                        title="Previous block"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={activeIdx >= sections.length - 1}
                        onClick={() =>
                          activeIdx < sections.length - 1 &&
                          handleSelectSection(sections[activeIdx + 1].id)
                        }
                        className="p-1.5 rounded-lg border border-[#E5E8DA] bg-white text-[#252D02] disabled:opacity-30 cursor-pointer"
                        title="Next block"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveSectionId(null)}
                        className="p-1.5 rounded-lg border border-[#E5E8DA] bg-white text-[#535862] hover:text-[#252D02] cursor-pointer ml-1"
                        title="Close editor"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {activeCanStyle && (
                    <div className="px-5 py-2 border-b border-[#E5E8DA] bg-[#F7F8F0] grid grid-cols-2 gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditorTab("content")}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                          resolvedEditorTab === "content"
                            ? "bg-[#424996] text-white shadow-xs"
                            : "bg-white text-[#535862] border border-[#E5E8DA] hover:text-[#252D02]"
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Content</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorTab("style")}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                          resolvedEditorTab === "style"
                            ? "bg-[#424996] text-white shadow-xs"
                            : "bg-white text-[#535862] border border-[#E5E8DA] hover:text-[#252D02]"
                        }`}
                      >
                        <Palette className="w-3.5 h-3.5" />
                        <span>Style</span>
                        {activeHasCustomStyle && (
                          <span
                            className={`w-2 h-2 rounded-full ${
                              resolvedEditorTab === "style"
                                ? "bg-[#8AC900]"
                                : "bg-[#424996]"
                            }`}
                          />
                        )}
                      </button>
                    </div>
                  )}

                  <div className="flex-1 overflow-y-auto overflow-x-hidden p-5 space-y-4 min-w-0">
                    <fieldset disabled={readOnly} className="space-y-4 min-w-0 w-full max-w-full">
                      <CsSectionForm
                        sectionId={activeDef.id}
                        page={page}
                        pages={pages}
                        report={report}
                        advancedMode={advancedMode}
                        builtInSections={builtInSections}
                        editorTab={resolvedEditorTab}
                        focusColumn={
                          elementFocusRequest?.sectionId === activeDef.id
                            ? elementFocusRequest
                            : null
                        }
                        onChangePage={applyPageChange}
                        onSectionRemoved={() => setActiveSectionId(null)}
                      />
                    </fieldset>
                  </div>

                  <div className="px-5 py-3 border-t border-[#E5E8DA] bg-[#F7F8F0] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSectionId(null)}
                      className="px-4 py-2 rounded-full border border-[#E5E8DA] bg-white text-xs font-bold text-[#252D02] cursor-pointer"
                    >
                      Done Editing Block
                    </button>
                    {!readOnly && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={onSavePage}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#8AC900] hover:bg-[#699A05] hover:text-white text-[#252D02] text-xs font-bold cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{saving ? "Saving..." : "Save Chapter"}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <LgAddSectionModal
            open={addSectionOpen && !readOnly}
            existingSections={builtInSections}
            initialAnchor={addSectionContext?.anchorId}
            initialPlacement={addSectionContext?.placement}
            onClose={() => {
              setAddSectionOpen(false);
              setAddSectionContext(null);
            }}
            onAdd={(newSec) => {
              const beforeId = addSectionContext?.insertBeforeSectionId;
              const insertIdx = beforeId
                ? customSections.findIndex((s) => s.id === beforeId)
                : -1;
              const nextList =
                insertIdx >= 0
                  ? [
                      ...customSections.slice(0, insertIdx),
                      newSec,
                      ...customSections.slice(insertIdx),
                    ]
                  : [...customSections, newSec];
              applyPageChange({
                content: { ...(page.content || {}), customSections: nextList },
              });
              setShowRawJson(false);
              setActiveSectionId(newSec.id);
            }}
          />

          {savePageTplOpen && (
            <div
              data-admin-ui="true"
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
            >
              <div className="bg-white rounded-2xl border border-[#E5E8DA] shadow-2xl max-w-md w-full p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookmarkPlus className="w-5 h-5 text-[#424996]" />
                    <h3 className="text-base font-extrabold text-[#252D02]">
                      Save Page as Reusable Template
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSavePageTplOpen(false)}
                    className="w-7 h-7 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] flex items-center justify-center text-[#535862] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {pageTplStatus && (
                  <div
                    className={`p-2.5 rounded-lg text-xs font-semibold border ${
                      pageTplStatus.type === "ok"
                        ? "bg-[#F0F5DF] border-[#B2DB79] text-[#416102]"
                        : "bg-red-50 border-red-200 text-red-700"
                    }`}
                  >
                    {pageTplStatus.text}
                  </div>
                )}
                <div className="space-y-3">
                  <div>
                    <FLabel>Template Name</FLabel>
                    <TextInput value={pageTplName} onChange={setPageTplName} />
                  </div>
                  <div>
                    <FLabel>Category</FLabel>
                    <select
                      value={pageTplCat}
                      onChange={(e) => setPageTplCat(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] bg-white text-sm text-[#252D02]"
                    >
                      <option value="General">General</option>
                      <option value="Overview">Overview</option>
                      <option value="Workforce Insights">Workforce Insights</option>
                      <option value="Strategies">Strategies</option>
                      <option value="Data & Charts">Data &amp; Charts</option>
                    </select>
                  </div>
                  <div>
                    <FLabel>Description (optional)</FLabel>
                    <TextInput value={pageTplDesc} onChange={setPageTplDesc} />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSavePageTplOpen(false)}
                    className="px-4 py-2 rounded-full border border-[#E5E8DA] bg-white text-xs font-bold text-[#535862] cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={savingPageTpl || !pageTplName.trim()}
                    onClick={async () => {
                      setSavingPageTpl(true);
                      setPageTplStatus(null);
                      try {
                        await createSavedTemplate({
                          kind: "PAGE",
                          name: pageTplName.trim(),
                          description: pageTplDesc.trim(),
                          category: pageTplCat,
                          sectorCode: report.sector?.code || null,
                          payload: {
                            pageType: page.pageType,
                            paletteMode: page.paletteMode,
                            content: JSON.parse(JSON.stringify(page.content || {})),
                            footnotes: JSON.parse(
                              JSON.stringify(page.footnotes || [])
                            ),
                          },
                        });
                        setPageTplStatus({
                          type: "ok",
                          text: "Page saved to Template Library!",
                        });
                      } catch (err) {
                        setPageTplStatus({
                          type: "err",
                          text:
                            err instanceof Error
                              ? err.message
                              : "Failed to save template",
                        });
                      } finally {
                        setSavingPageTpl(false);
                      }
                    }}
                    className="px-5 py-2 rounded-full bg-[#424996] hover:bg-[#343A7A] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {savingPageTpl ? "Saving..." : "Save Page Template"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {historyOpen && (
            <div
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
            >
              <div className="bg-white rounded-2xl border border-[#E5E8DA] shadow-2xl max-w-lg w-full p-6 space-y-4 max-h-[85vh] flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <History className="w-5 h-5 text-[#424996]" />
                    <h3 className="text-base font-extrabold text-[#252D02]">
                      Revision History — {page.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHistoryOpen(false)}
                    className="w-7 h-7 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] flex items-center justify-center text-[#535862] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {historyError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
                    {historyError}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {historyLoading ? (
                    <p className="text-xs text-[#535862] py-6 text-center">
                      Loading saved revisions...
                    </p>
                  ) : revisions.length === 0 ? (
                    <p className="text-xs text-[#535862] py-6 text-center">
                      No previous revisions yet.
                    </p>
                  ) : (
                    revisions.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#252D02] truncate">
                            {rev.title}
                          </div>
                          <div className="text-[11px] text-[#535862]">
                            {new Date(rev.createdAt).toLocaleString()}
                            {rev.editedBy ? ` · ${rev.editedBy}` : ""}
                          </div>
                        </div>
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() => setRestoreConfirmRev(rev)}
                            className="px-3 py-1.5 rounded-full border border-[#B2DB79] bg-white hover:bg-[#F0F5DF] text-[#046D2A] text-xs font-bold shrink-0 cursor-pointer"
                          >
                            Restore
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          <ConfirmModal
            open={Boolean(restoreConfirmRev)}
            title="Restore Previous Revision?"
            message={
              restoreConfirmRev
                ? `Replace the current chapter content with the snapshot saved on ${new Date(restoreConfirmRev.createdAt).toLocaleString()}?`
                : ""
            }
            confirmLabel="Restore Revision"
            loading={restoringRev}
            onCancel={() => setRestoreConfirmRev(null)}
            onConfirm={confirmRestoreRevision}
          />
        </div>
      </RichTextFootnotesContext.Provider>
    </CmsBlockThemeProvider>
  );
}
