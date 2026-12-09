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
import {
  LgHeroActionButtons,
  LocalGovernmentCmsPageView,
} from "@/components/cms/LocalGovernmentCmsViews";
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
  type StateEditorFocusTarget,
} from "@/components/cms/VisualEditContext";
import {
  FriendlyColorPresetPicker,
  FriendlyImagePicker,
  FriendlyPageLinkSelect,
  FriendlyPdfPicker,
  FriendlyThemeColorPicker,
  SimpleRichTextTip,
} from "@/components/admin/LgVisualPickers";
import { LgHeroButtonsField } from "@/components/admin/LgHeroButtonsField";
import {
  LgAddSectionModal,
  LgCustomSectionForm,
  LgElementsListEditor,
} from "@/components/admin/LgCustomSectionEditor";
import { LgSectionStylePanel } from "@/components/admin/LgSectionStylePanel";
import { LgStateTerritoryEditor } from "@/components/admin/LgStateTerritoryEditor";
import {
  getLgBorderStyle,
  getLgHeadingStyle,
  getLgTextStyle,
  getSectionStyleObj,
} from "@/lib/lgStyleHelpers";
import {
  getDefaultIntroHeroButtons,
  getLgEyebrowColorStyle,
  resolveLgHeroButtons,
} from "@/lib/lgHeroButtons";
import {
  getCustomSections,
  getHiddenSections,
  getSectionExtras,
  type LgChartType,
  type LgCustomSection,
  type LgSectionElement,
} from "@/lib/lgCustomBlocks";
import FootnotesSourcesEditor from "@/components/admin/FootnotesSourcesEditor";
import { SITE_SETTINGS } from "@/config/reports/sectors";
import {
  createSavedTemplate,
  getChapterPageRevisions,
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

const FALLBACK_CTA_COLOURS: CtaColours = {
  primaryBg: "#8AC900",
  primaryText: "#252D02",
  hoverBg: "#699A05",
  hoverText: "#FFFFFF",
  downloadBg: "#046D2A",
  downloadText: "#FFFFFF",
};

type JsonObj = Record<string, unknown>;
type ViewMode = "visual" | "form";

export interface LgSectionDef {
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
  return typeof v === "number" ? v : fallback;
}

function getTemplateDisplayName(key: string, reportYear = 2026): string {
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
    state_territory: "State & Territory Workforce Profile",
    industry_profile: "Industry Profile & Charts",
    workforce_insights: "Workforce Insights Overview",
    insight_detail: "Workforce Insight Detail",
    workforce_strategies: `${reportYear} Proposed Workforce Strategies`,
    update_2025_strategies: `Update on ${prevYear} Strategies`,
    existing_strategies: "Existing Industry-Sector Strategies",
    federal_initiatives: "Federal Government Initiatives",
    looking_forward: `Looking Forward (${nextYear} & Beyond)`,
    downloads: "Downloads & Previous Reports",
    custom_page: "Custom Visual Page",
  };
  return names[key] || "";
}

export function getLgSectionsForPage(
  pageType: string,
  lgTemplate?: string,
  reportYear = 2026
): LgSectionDef[] {
  const prevYear = reportYear - 1;
  const nextYear = reportYear + 1;
  const key = pageType === "transition" ? "transition" : lgTemplate || pageType;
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
        { id: "footnotes", label: "Footnotes & Sources" },
      ];
    case "methodology":
      return [
        { id: "hero", label: "Methodology Intro & Steps" },
        { id: "representatives", label: "Key Representatives" },
        { id: "research", label: "Council Engagement Stats" },
        { id: "governance", label: "Governance Process" },
        { id: "bottom_cards", label: "Data Sources & Thanks" },
        { id: "footnotes", label: "Footnotes & Sources" },
      ];
    case "executive_summary":
      return [
        { id: "hero", label: "Hero & Flow Graphics" },
        { id: "drivers_banner", label: "Drivers of Change Banner" },
        { id: "themes", label: "Workforce Themes & Insights" },
        { id: "strategies", label: `${reportYear} Proposed Strategies` },
        { id: "looking_forward", label: "Looking Forward & Links" },
        { id: "footnotes", label: "Footnotes & Sources" },
      ];
    case "drivers_of_change":
      return [
        { id: "hero", label: "Drivers Intro & Diagram" },
        { id: "drivers", label: "Four Key Drivers" },
        { id: "megatrends", label: "Nine Megatrends" },
        { id: "footnotes", label: "Footnotes & Sources" },
      ];
    case "industry_overview":
      return [
        { id: "hero", label: "Overview Hero & Diagram" },
        { id: "stats", label: "Industry Key Stats" },
        { id: "workforce", label: "Multidisciplinary Workforce" },
        { id: "callouts", label: "Profile Callouts" },
        { id: "footnotes", label: "Footnotes & Sources" },
      ];
    case "state_territory":
      return [
        { id: "header", label: "Profile Header" },
        { id: "states", label: "State Profiles & Data" },
        { id: "footnotes", label: "Council & Source Footnotes" },
      ];
    case "industry_profile":
      return [
        { id: "hero", label: "Profile Intro & Graphic" },
        { id: "growth_chart", label: "Employment Growth Chart" },
        { id: "training_chart", label: "VET Training Chart" },
        { id: "assets", label: "Asset Management Cards" },
      ];
    case "workforce_insights":
      return [
        { id: "hero", label: "Insights Hero & Intro" },
        { id: "themes", label: "Themes & Insight Cards" },
        { id: "footnotes", label: "Footnotes & Sources" },
      ];
    case "insight_detail":
      return [
        { id: "header", label: "Theme & Insight Headline" },
        { id: "left_content", label: "Left Detail Content" },
        { id: "right_content", label: "Right Insight / Shortages" },
        { id: "footnotes", label: "Footnotes & Sources" },
      ];
    case "workforce_strategies":
      return [
        { id: "nav_ctas", label: "Top Back/Next Buttons" },
        { id: "hero", label: "Strategies Hero & Graphic" },
        { id: "strategies", label: "Proposed Strategies Cards" },
      ];
    case "update_2025_strategies":
      return [
        { id: "nav_ctas", label: "Top Back/Next Buttons" },
        { id: "hero", label: `${prevYear} Challenges & Intro` },
        { id: "projects", label: `${prevYear} Project Cards` },
      ];
    case "existing_strategies":
      return [
        { id: "nav_ctas", label: "Top Back/Next Buttons" },
        { id: "hero", label: "Existing Strategies Hero" },
        { id: "strategies", label: "Existing Strategies List" },
      ];
    case "federal_initiatives":
      return [
        { id: "nav_ctas", label: "Top Back/Next Buttons" },
        { id: "hero", label: "Federal Initiatives Hero" },
        { id: "initiatives", label: "Federal Initiatives List" },
      ];
    case "looking_forward":
      return [
        { id: "nav_ctas", label: "Top Back Button" },
        { id: "hero", label: `${nextYear} & Beyond Hero` },
        { id: "cards", label: "Line of Inquiry Cards" },
        { id: "summary_box", label: "Summary Callout & Actions" },
      ];
    case "downloads":
      return [
        { id: "nav_ctas", label: "Top Back Button" },
        { id: "hero", label: "Downloads Hero Header" },
        { id: "full_report", label: "Full Report PDF Card" },
        { id: "previous_reports", label: "Previous Reports Card" },
      ];
    case "custom_page":
      return [
        { id: "hero", label: "Page Header & Intro" },
        { id: "footnotes", label: "Footnotes & Sources" },
      ];
    default:
      return [];
  }
}

/* ── Small Shared Field Helpers ── */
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
      className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] bg-white text-sm text-[#252D02] focus:outline-none focus:ring-2 focus:ring-[#8AC900]"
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
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <FLabel>{label}</FLabel>
        <button
          type="button"
          onClick={() => onChange([...items, ""])}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F0F5DF] border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer"
        >
          <Plus className="w-3 h-3" /> {addLabel}
        </button>
      </div>
      {items.map((item, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="flex-1">
            {multiline ? (
              <TextArea
                rows={2}
                value={item}
                onChange={(v) => {
                  const next = [...items];
                  next[i] = v;
                  onChange(next);
                }}
              />
            ) : (
              <TextInput
                value={item}
                onChange={(v) => {
                  const next = [...items];
                  next[i] = v;
                  onChange(next);
                }}
              />
            )}
          </div>
          <button
            type="button"
            onClick={() => onChange(items.filter((_, idx) => idx !== i))}
            className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer mt-0.5"
            title="Remove"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

function NavButtonPairFields({
  label,
  value,
  pages,
  advancedMode,
  onChange,
}: {
  label: string;
  value: JsonObj;
  pages: CmsChapterPage[];
  advancedMode: boolean;
  onChange: (next: JsonObj) => void;
}) {
  return (
    <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-3">
      <FLabel>{label}</FLabel>
      <div>
        <FLabel>Button Label</FLabel>
        <TextInput
          value={str(value.label)}
          onChange={(v) => onChange({ ...value, label: v })}
          placeholder="Button label"
        />
      </div>
      <FriendlyPageLinkSelect
        label="Opens Page"
        value={str(value.pageType)}
        pages={pages}
        advancedMode={advancedMode}
        onChange={(pt) => onChange({ ...value, pageType: pt })}
      />
    </div>
  );
}

/* Per-card styling moved into LgSectionStylePanel (Style tab); keep signature for in-form callsites */
function CardStyleControl({
  value: _value,
  advancedMode: _advancedMode,
  title: _title,
  showBorder: _showBorder,
  onChange: _onChange,
}: {
  value: JsonObj;
  advancedMode?: boolean;
  title?: string;
  showBorder?: boolean;
  onChange: (nextObj: JsonObj) => void;
}) {
  return null;
}

/* HeroButtonsField extracted to @/components/admin/LgHeroButtonsField */

function StrategiesListFields({
  strategies,
  advancedMode,
  onChange,
}: {
  strategies: JsonObj[];
  advancedMode: boolean;
  onChange: (next: JsonObj[]) => void;
}) {
  const update = (idx: number, nextItem: JsonObj) => {
    const copy = [...strategies];
    copy[idx] = nextItem;
    onChange(copy);
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <FLabel>Proposed Strategies ({strategies.length})</FLabel>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...strategies,
              {
                badge: `STRATEGY ${strategies.length + 1}`,
                borderColor: strategies.length % 2 === 0 ? "#9CAA54" : "#046D2A",
                title: "New Workforce Strategy",
                objective: "",
                workforceInsight: "",
                jscFunction: "",
                approach: "",
                deliverable: "",
                anticipatedTiming: "",
                keyStakeholders: [],
              },
            ])
          }
          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Strategy
        </button>
      </div>
      {strategies.map((st, si) => (
        <div
          key={si}
          className="p-4 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <TextInput
              value={str(st.badge)}
              onChange={(v) => update(si, { ...st, badge: v })}
              placeholder="STRATEGY 1"
            />
            <button
              type="button"
              onClick={() => onChange(strategies.filter((_, i) => i !== si))}
              className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
              title="Remove strategy"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          <FriendlyColorPresetPicker
            label="Top Accent Colour"
            value={str(st.borderColor, si === 0 ? "#9CAA54" : "#046D2A")}
            advancedMode={advancedMode}
            onChange={(hex) => update(si, { ...st, borderColor: hex })}
          />
          <div>
            <FLabel>Strategy Title</FLabel>
            <TextInput
              value={str(st.title)}
              onChange={(v) => update(si, { ...st, title: v })}
            />
          </div>
          <div>
            <FLabel>Objective</FLabel>
            <TextArea
              rows={2}
              value={str(st.objective)}
              onChange={(v) => update(si, { ...st, objective: v })}
            />
          </div>
          <div>
            <FLabel>Workforce Insight Tag</FLabel>
            <TextInput
              value={str(st.workforceInsight)}
              onChange={(v) => update(si, { ...st, workforceInsight: v })}
            />
          </div>
          <div>
            <FLabel>JSC Function</FLabel>
            <TextInput
              value={str(st.jscFunction)}
              onChange={(v) => update(si, { ...st, jscFunction: v })}
            />
          </div>
          {st.approachPartA !== undefined || st.approachPartB !== undefined ? (
            <>
              <div>
                <FLabel>Approach – Part A</FLabel>
                <TextArea
                  rows={3}
                  value={str(st.approachPartA)}
                  onChange={(v) => update(si, { ...st, approachPartA: v })}
                />
              </div>
              <div>
                <FLabel>Approach – Part B</FLabel>
                <TextArea
                  rows={3}
                  value={str(st.approachPartB)}
                  onChange={(v) => update(si, { ...st, approachPartB: v })}
                />
              </div>
            </>
          ) : (
            <div>
              <FLabel>Approach</FLabel>
              <TextArea
                rows={3}
                value={str(st.approach)}
                onChange={(v) => update(si, { ...st, approach: v })}
              />
            </div>
          )}
          {st.deliverablePartA !== undefined ||
          st.deliverablePartB !== undefined ? (
            <>
              <div>
                <FLabel>Deliverable – Part A</FLabel>
                <TextArea
                  rows={2}
                  value={str(st.deliverablePartA)}
                  onChange={(v) => update(si, { ...st, deliverablePartA: v })}
                />
              </div>
              <div>
                <FLabel>Deliverable – Part B</FLabel>
                <TextArea
                  rows={2}
                  value={str(st.deliverablePartB)}
                  onChange={(v) => update(si, { ...st, deliverablePartB: v })}
                />
              </div>
            </>
          ) : (
            <div>
              <FLabel>Deliverable</FLabel>
              <TextArea
                rows={2}
                value={str(st.deliverable)}
                onChange={(v) => update(si, { ...st, deliverable: v })}
              />
            </div>
          )}
          {st.anticipatedTimingPartA !== undefined ||
          st.anticipatedTimingPartB !== undefined ? (
            <>
              <div>
                <FLabel>Timing – Part A</FLabel>
                <TextInput
                  value={str(st.anticipatedTimingPartA)}
                  onChange={(v) =>
                    update(si, { ...st, anticipatedTimingPartA: v })
                  }
                />
              </div>
              <div>
                <FLabel>Timing – Part B</FLabel>
                <TextInput
                  value={str(st.anticipatedTimingPartB)}
                  onChange={(v) =>
                    update(si, { ...st, anticipatedTimingPartB: v })
                  }
                />
              </div>
            </>
          ) : (
            <div>
              <FLabel>Anticipated Timing</FLabel>
              <TextInput
                value={str(st.anticipatedTiming)}
                onChange={(v) => update(si, { ...st, anticipatedTiming: v })}
              />
            </div>
          )}
          <StringArrayField
            label="Key Stakeholders"
            items={arr<string>(st.keyStakeholders)}
            onChange={(nextK) => update(si, { ...st, keyStakeholders: nextK })}
            addLabel="Add Stakeholder"
            multiline={false}
          />
          <CardStyleControl
            value={st}
            advancedMode={advancedMode}
            title="Strategy Card Border & Text Styling"
            onChange={(nextObj) => update(si, nextObj)}
          />
        </div>
      ))}
    </div>
  );
}

function ThemesListFields({
  themes,
  pages,
  advancedMode,
  onChange,
}: {
  themes: JsonObj[];
  pages: CmsChapterPage[];
  advancedMode: boolean;
  onChange: (next: JsonObj[]) => void;
}) {
  const updateTheme = (idx: number, nextT: JsonObj) => {
    const copy = [...themes];
    copy[idx] = nextT;
    onChange(copy);
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <FLabel>Workforce Themes ({themes.length})</FLabel>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...themes,
              {
                eyebrow: `THEME ${themes.length + 1}`,
                title: "New Workforce Theme",
                borderColor: themes.length % 2 === 0 ? "#9CAA54" : "#046D2A",
                overviewParagraphs: [""],
                insights: [],
              },
            ])
          }
          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Theme
        </button>
      </div>
      {themes.map((th, ti) => {
        const insList = arr<JsonObj>(th.insights);
        return (
          <div
            key={ti}
            className="p-4 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <TextInput
                value={str(th.eyebrow)}
                onChange={(v) => updateTheme(ti, { ...th, eyebrow: v })}
                placeholder="THEME 1 · 3 INSIGHTS"
              />
              <button
                type="button"
                onClick={() => onChange(themes.filter((_, i) => i !== ti))}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div>
              <FLabel>Theme Title</FLabel>
              <TextInput
                value={str(th.title)}
                onChange={(v) => updateTheme(ti, { ...th, title: v })}
              />
            </div>
            <FriendlyColorPresetPicker
              label="Theme Accent Colour"
              value={str(th.borderColor, ti === 0 ? "#9CAA54" : "#046D2A")}
              advancedMode={advancedMode}
              onChange={(hex) => updateTheme(ti, { ...th, borderColor: hex })}
            />
            <StringArrayField
              label="Theme Overview Paragraphs"
              items={arr<string>(th.overviewParagraphs)}
              onChange={(nextP) =>
                updateTheme(ti, { ...th, overviewParagraphs: nextP })
              }
              addLabel="Add Paragraph"
            />
            <div className="space-y-2 pt-2 border-t border-[#E5E8DA]">
              <div className="flex items-center justify-between">
                <FLabel>Insight Cards ({insList.length})</FLabel>
                <button
                  type="button"
                  onClick={() =>
                    updateTheme(ti, {
                      ...th,
                      insights: [
                        ...insList,
                        {
                          number: String(insList.length + 1),
                          eyebrow: `Theme ${ti + 1}, Insight ${insList.length + 1}`,
                          text: "",
                          targetPageType: `theme${ti + 1}_insight_${insList.length + 1}`,
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Insight
                </button>
              </div>
              {insList.map((ins, ii) => (
                <div
                  key={ii}
                  className="p-3 rounded-lg bg-white border border-[#E5E8DA] space-y-2"
                >
                  <div className="grid grid-cols-3 gap-2">
                    <TextInput
                      value={str(ins.number)}
                      onChange={(v) => {
                        const n = [...insList];
                        n[ii] = { ...ins, number: v };
                        updateTheme(ti, { ...th, insights: n });
                      }}
                      placeholder="#"
                    />
                    <div className="col-span-2 flex gap-1.5">
                      <TextInput
                        value={str(ins.eyebrow)}
                        onChange={(v) => {
                          const n = [...insList];
                          n[ii] = { ...ins, eyebrow: v };
                          updateTheme(ti, { ...th, insights: n });
                        }}
                        placeholder="Eyebrow"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateTheme(ti, {
                            ...th,
                            insights: insList.filter((_, x) => x !== ii),
                          })
                        }
                        className="p-2 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <TextArea
                    rows={2}
                    value={str(ins.text)}
                    onChange={(v) => {
                      const n = [...insList];
                      n[ii] = { ...ins, text: v };
                      updateTheme(ti, { ...th, insights: n });
                    }}
                    placeholder="Insight summary sentence"
                  />
                  <FriendlyPageLinkSelect
                    label="Opens Insight Detail Page"
                    value={str(ins.targetPageType)}
                    pages={pages}
                    advancedMode={advancedMode}
                    onChange={(pt) => {
                      const n = [...insList];
                      n[ii] = { ...ins, targetPageType: pt };
                      updateTheme(ti, { ...th, insights: n });
                    }}
                  />
                  <CardStyleControl
                    value={ins}
                    advancedMode={advancedMode}
                    title="Insight Card Styling"
                    onChange={(nextIns) => {
                      const n = [...insList];
                      n[ii] = nextIns;
                      updateTheme(ti, { ...th, insights: n });
                    }}
                  />
                </div>
              ))}
            </div>
            <CardStyleControl
              value={th}
              advancedMode={advancedMode}
              title="Theme Box Border & Text Styling"
              onChange={(nextT) => updateTheme(ti, nextT)}
            />
          </div>
        );
      })}
    </div>
  );
}

function ChartFields({
  chart,
  advancedMode = false,
  onChange,
}: {
  chart: JsonObj;
  advancedMode?: boolean;
  onChange: (next: JsonObj) => void;
}) {
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const years = arr<string>(chart.years);
  const series = arr<JsonObj>(chart.series);
  const chartType = (str(chart.chartType, "bar") || "bar") as LgChartType;

  const updateYearAt = (yi: number, nextLabel: string) => {
    const nextYears = [...years];
    nextYears[yi] = nextLabel;
    onChange({ ...chart, years: nextYears });
  };

  const updateStatValue = (si: number, yi: number, val: number) => {
    const nextSeries = series.map((s, idx) => {
      if (idx !== si) return s;
      const nextVals = [...arr<number>(s.values)];
      while (nextVals.length <= yi) nextVals.push(0);
      nextVals[yi] = val;
      return { ...s, values: nextVals };
    });
    onChange({ ...chart, series: nextSeries });
  };

  const handleAddDataPoint = () => {
    const nextYears = [...years, `Stat ${years.length + 1}`];
    const baseSeries =
      series.length > 0
        ? series
        : [{ name: "Series 1", color: "#598303", values: years.map(() => 0) }];
    const nextSeries = baseSeries.map((s) => ({
      ...s,
      values: [...arr<number>(s.values), 0],
    }));
    onChange({ ...chart, years: nextYears, series: nextSeries });
  };

  const handleRemoveDataPoint = (yi: number) => {
    const nextYears = years.filter((_, i) => i !== yi);
    const nextSeries = series.map((s) => ({
      ...s,
      values: arr<number>(s.values).filter((_, i) => i !== yi),
    }));
    onChange({ ...chart, years: nextYears, series: nextSeries });
  };

  const handleAddSeries = () => {
    const palette = ["#8AC900", "#598303", "#046D2A", "#9CAA54"];
    const nextSeries = [
      ...series,
      {
        name: `Series ${series.length + 1}`,
        color: palette[series.length % palette.length],
        values: years.map(() => 0),
      },
    ];
    onChange({ ...chart, series: nextSeries });
  };

  return (
    <div className="space-y-3">
      <div>
        <FLabel>Chart Heading</FLabel>
        <TextInput
          value={str(chart.title)}
          onChange={(v) => onChange({ ...chart, title: v })}
        />
      </div>

      <div className="space-y-1">
        <FLabel>Chart Style / Type</FLabel>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              ["bar", "Vertical Bar"],
              ["horizontal_bar", "Horizontal Bar"],
              ["line", "Line Chart"],
              ["donut", "Donut Chart"],
            ] as const
          ).map(([val, lbl]) => {
            const active = chartType === val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => onChange({ ...chart, chartType: val })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  active
                    ? "bg-[#046D2A] text-white border-[#046D2A]"
                    : "bg-white text-[#535862] border-[#E5E8DA] hover:border-[#8AC900]"
                }`}
              >
                {lbl}
              </button>
            );
          })}
        </div>
      </div>

      {chartType === "bar" ? (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <FLabel>Minimum Scale</FLabel>
            <TextInput
              value={String(num(chart.min))}
              onChange={(v) => onChange({ ...chart, min: Number(v) || 0 })}
            />
          </div>
          <div>
            <FLabel>Maximum Scale</FLabel>
            <TextInput
              value={String(num(chart.max))}
              onChange={(v) => onChange({ ...chart, max: Number(v) || 0 })}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 items-end">
          <div>
            <FLabel>Value Unit Suffix</FLabel>
            <TextInput
              value={str(chart.unitSuffix)}
              onChange={(v) => onChange({ ...chart, unitSuffix: v })}
              placeholder="e.g. % or k"
            />
          </div>
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#E5E8DA] bg-white text-xs font-bold text-[#252D02] cursor-pointer">
            <input
              type="checkbox"
              checked={chart.showValues !== false}
              onChange={(e) =>
                onChange({ ...chart, showValues: e.target.checked })
              }
            />
            <span>Show Values</span>
          </label>
        </div>
      )}

      {/* Series Colours & Names */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <FLabel>Data Series &amp; Colours ({series.length})</FLabel>
          <button
            type="button"
            onClick={handleAddSeries}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Add Series
          </button>
        </div>
        {series.map((s, si) => (
          <div
            key={si}
            className="p-3 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA] space-y-2"
          >
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <FLabel>Series #{si + 1} Name</FLabel>
                <TextInput
                  value={str(s.name)}
                  onChange={(v) => {
                    const n = [...series];
                    n[si] = { ...s, name: v };
                    onChange({ ...chart, series: n });
                  }}
                />
              </div>
              {series.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...chart,
                      series: series.filter((_, idx) => idx !== si),
                    })
                  }
                  className="p-2 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                  title="Remove series"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <FriendlyThemeColorPicker
              label="Series Colour"
              value={str(s.color, "#598303")}
              advancedMode={advancedMode}
              onChange={(hex) => {
                const n = [...series];
                n[si] = { ...s, color: hex || "#598303" };
                onChange({ ...chart, series: n });
              }}
            />
          </div>
        ))}
      </div>

      {/* Data Points / Stats Rows */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <FLabel>Stats / Data Points ({years.length})</FLabel>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCsvImportOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#B2DB79] bg-white hover:bg-[#F0F5DF] text-[#046D2A] text-[11px] font-bold cursor-pointer"
            >
              <Upload className="w-3 h-3" /> Import CSV
            </button>
            <button
              type="button"
              onClick={handleAddDataPoint}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add Stat
            </button>
          </div>
        </div>
        {years.map((yr, yi) => (
          <div
            key={yi}
            className="p-2.5 rounded-xl bg-white border border-[#E5E8DA] space-y-2"
          >
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <FLabel>Label #{yi + 1}</FLabel>
                <TextInput
                  value={yr}
                  onChange={(v) => updateYearAt(yi, v)}
                  placeholder="2025"
                />
              </div>
              <button
                type="button"
                onClick={() => handleRemoveDataPoint(yi)}
                className="p-2 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                title="Remove stat row"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {series.map((s, si) => {
                const vals = arr<number>(s.values);
                return (
                  <div key={si}>
                    <FLabel>{str(s.name, `Series ${si + 1}`)} Value</FLabel>
                    <input
                      type="number"
                      value={String(vals[yi] ?? 0)}
                      onChange={(e) =>
                        updateStatValue(si, yi, Number(e.target.value) || 0)
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-sm text-[#252D02] focus:outline-none focus:ring-2 focus:ring-[#8AC900]"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div>
        <FLabel>Chart Source Citation</FLabel>
        <TextArea
          rows={2}
          value={str(chart.sourceMarkdown)}
          onChange={(v) => onChange({ ...chart, sourceMarkdown: v })}
        />
      </div>

      <CsvTableImportModal
        open={csvImportOpen}
        title="Import Chart Stats CSV"
        description="First column sets each stat/year label; each numeric column updates the corresponding series."
        expectedColumnsHint="Label, Series 1 Value, Series 2 Value (optional)"
        sampleCsv={"Label,Local Government,Total Sector\n2021,198000,205000\n2022,204000,210000\n2023,218000,224000"}
        onClose={() => setCsvImportOpen(false)}
        onImportRows={(rows) => {
          const filtered = rows.filter((r) => (r[0] || "").trim().length > 0);
          if (filtered.length === 0) return;
          const nextYears = filtered.map((r) => r[0].trim());
          const colCount = Math.max(
            1,
            series.length,
            ...filtered.map((r) => Math.max(1, r.length - 1))
          );
          const palette = ["#8AC900", "#598303", "#046D2A", "#9CAA54"];
          const nextSeries = Array.from({ length: colCount }, (_, si) => {
            const existing = series[si];
            return {
              name: existing ? str(existing.name, `Series ${si + 1}`) : `Series ${si + 1}`,
              color: existing ? str(existing.color, palette[si % palette.length]) : palette[si % palette.length],
              values: filtered.map((r) => {
                const rawNum = (r[si + 1] || "0").replace(/[%,\s]/g, "");
                const parsed = Number.parseFloat(rawNum);
                return Number.isFinite(parsed) ? parsed : 0;
              }),
            };
          });
          onChange({ ...chart, years: nextYears, series: nextSeries });
        }}
      />
    </div>
  );
}

/* ── Transition Page Live Preview (Absolute waves clipped inside preview frame) ── */
function LgTransitionVisualPreview({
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
  const heroStyle = getSectionStyleObj(tc, "hero");
  const introStyle = getSectionStyleObj(tc, "intro_card");
  const execStyle = getSectionStyleObj(tc, "exec_card");
  const customSections = getCustomSections(tc);
  const hiddenSections = getHiddenSections(tc);
  const hasTopSlots = customSections.some(
    (s) =>
      s.anchorSectionId === "__top__" ||
      (s.anchorSectionId === "hero" && (s.placement || "after") === "before")
  );
  const hasMidSlots = customSections.some(
    (s) =>
      (s.anchorSectionId === "hero" && (s.placement || "after") === "after") ||
      (s.anchorSectionId === "intro_card" &&
        (s.placement || "after") === "before") ||
      (s.anchorSectionId === "exec_card" &&
        (s.placement || "after") === "before")
  );
  const hasBottomSlots = customSections.some(
    (s) =>
      s.anchorSectionId === "__bottom__" ||
      (s.anchorSectionId === "intro_card" &&
        (s.placement || "after") === "after") ||
      (s.anchorSectionId === "exec_card" && (s.placement || "after") === "after")
  );
  const logoUrl =
    siteSettings?.logoDarkUrl ||
    siteSettings?.logoLightUrl ||
    SITE_SETTINGS.logoDarkUrl;
  const introDesc =
    str(tc.introCardDescription) ||
    report.landingIntroDesc ||
    "For readers who want the report background — how it was developed, the methodology and the full report structure.";
  const execDesc =
    str(tc.execCardDescription) ||
    report.landingExecDesc ||
    "Straight to the key insights and strategies — the workforce story on one page, built for large screens and briefings.";

  return (
    <div className="min-h-[680px] bg-[#F7F8F0] relative overflow-hidden flex flex-col justify-between font-sans antialiased text-[#252D02]">
      <img
        src="/images/wave-left.png"
        alt=""
        className="absolute bottom-0 left-0 pointer-events-none z-0 max-h-[340px] object-bottom-left select-none"
      />
      <img
        src="/images/wave-right.png"
        alt=""
        className="absolute top-0 right-0 pointer-events-none z-0 max-h-[420px] object-top-right select-none"
      />

      <header className="w-full bg-[#FAFAF0] z-10 relative border-b border-gray200">
        <div className="max-w-360 mx-auto px-6 sm:px-10 py-4 flex items-center justify-between">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={siteSettings?.title || "Public Skills Australia"}
              className="h-9 w-auto object-contain"
            />
          ) : (
            <span className="font-extrabold text-sm">Public Skills Australia</span>
          )}
          <span className="bg-lg-dark text-white text-xs font-bold px-3.5 py-1.5 rounded-full uppercase">
            {report.sector?.badgeText || "Local Government"}
          </span>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-start pt-10 pb-12 z-10 relative px-6">
        <LgBuilderContentProvider content={tc} onNavigate={onSelectPageByType}>
        {hasTopSlots && (
          <div className="w-full max-w-5xl mx-auto space-y-6 mb-8">
            <LgCustomSectionSlot anchor="__top__" />
            <LgCustomSectionSlot anchor="hero" placement="before" />
          </div>
        )}
        <EditableBlock sectionId="hero" label="Headline & Prompt" className="w-full max-w-5xl mx-auto mb-8">
          <div style={getLgBorderStyle(heroStyle, "all")} className="text-center space-y-5 p-4 rounded-2xl">
            <p
              style={getLgEyebrowColorStyle(tc, getLgTextStyle(heroStyle))}
              className="text-xs font-semibold uppercase tracking-wider text-[#046D2A]"
            >
              {str(tc.eyebrow, `${report.year} • PUBLIC SKILLS AUSTRALIA`)}
            </p>
            <h1
              style={getLgHeadingStyle(heroStyle)}
              className="text-3xl sm:text-4xl font-bold leading-tight text-gray800"
            >
              {str(tc.headline, report.title)}
            </h1>
            <p
              style={getLgTextStyle(heroStyle)}
              className="text-base sm:text-lg font-medium text-gray-600 max-w-3xl mx-auto"
            >
              {str(tc.promptText)}
            </p>
            <LgHeroActionButtons
              buttons={resolveLgHeroButtons(tc)}
              align="center"
              onNavigate={onSelectPageByType}
            />
          </div>
        </EditableBlock>

        {hasMidSlots && (
          <div className="w-full max-w-5xl mx-auto space-y-6 mb-8">
            <LgCustomSectionSlot anchor="hero" placement="after" />
            <LgCustomSectionSlot anchor="intro_card" placement="before" />
            <LgCustomSectionSlot anchor="exec_card" placement="before" />
          </div>
        )}

        {!(
          hiddenSections.includes("intro_card") &&
          hiddenSections.includes("exec_card")
        ) && (
        <div className="max-w-4xl mx-auto w-full grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          <EditableBlock sectionId="intro_card" label="Introduction Card" className="flex flex-col">
            <div
              style={{
                borderTopColor: "#85CC00",
                ...getLgBorderStyle(introStyle, "top"),
              }}
              className="bg-white rounded-2xl border border-gray200 border-t-12 p-8 flex flex-col justify-between flex-1"
            >
              <div>
                <h2
                  style={getLgHeadingStyle(introStyle)}
                  className="text-2xl font-bold mb-4 text-[#046D2A]"
                >
                  {str(tc.introCardTitle, "Introduction")}
                </h2>
                <p
                  style={getLgTextStyle(introStyle)}
                  className="text-xs leading-relaxed mb-8 text-gray600"
                >
                  {introDesc}
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => onSelectPageByType("introduction")}
                  className="font-bold text-sm px-6 py-2 rounded-full flex items-center gap-2 bg-[#85CC00] text-[#252D02]"
                >
                  {str(tc.introButtonLabel, "Explore the Introduction")} →
                </button>
              </div>
            </div>
          </EditableBlock>

          <EditableBlock sectionId="exec_card" label="Executive Summary Card" className="flex flex-col">
            <div
              style={{
                borderTopColor: "#046D2A",
                ...getLgBorderStyle(execStyle, "top"),
              }}
              className="bg-white rounded-2xl border border-gray200 border-t-12 p-8 flex flex-col justify-between flex-1"
            >
              <div>
                <h2
                  style={getLgHeadingStyle(execStyle)}
                  className="text-2xl font-bold mb-4 text-[#046D2A]"
                >
                  {str(tc.execCardTitle, "Executive Summary")}
                </h2>
                <p
                  style={getLgTextStyle(execStyle)}
                  className="text-xs leading-relaxed mb-8 text-gray600"
                >
                  {execDesc}
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => onSelectPageByType("executive_summary")}
                  className="font-bold text-sm px-6 py-2 rounded-full flex items-center gap-2 bg-[#046D2A] text-white"
                >
                  {str(tc.execButtonLabel, "Explore the Executive Summary")} →
                </button>
              </div>
            </div>
          </EditableBlock>
        </div>
        )}

        {hasBottomSlots && (
          <div className="w-full max-w-5xl mx-auto space-y-6 mt-8">
            <LgCustomSectionSlot
              anchor="intro_card"
              placement="after"
              showAddButton={false}
            />
            <LgCustomSectionSlot
              anchor="exec_card"
              placement="after"
              showAddButton={false}
            />
            <LgCustomSectionSlot anchor="__bottom__" />
          </div>
        )}
        </LgBuilderContentProvider>
      </main>
    </div>
  );
}

/* ── Focused Per-Section Form Renderer ── */
export function LgSectionForm({
  sectionId,
  page,
  pages,
  report,
  advancedMode,
  builtInSections,
  editorTab,
  focusColumn,
  stateFocusTarget,
  onChangePage,
  onSectionRemoved,
}: {
  sectionId: string;
  page: CmsChapterPage;
  pages: CmsChapterPage[];
  report?: CmsReport;
  advancedMode: boolean;
  builtInSections?: LgSectionDef[];
  editorTab?: "content" | "style";
  focusColumn?: { colIndex: number; nonce: number } | null;
  stateFocusTarget?: StateEditorFocusTarget | null;
  onChangePage: (patch: Partial<CmsChapterPage>) => void;
  onSectionRemoved?: () => void;
}) {
  const [extrasExpanded, setExtrasExpanded] = useState(false);
  const [localTab, setLocalTab] = useState<"content" | "style">("content");
  const content = (page.content || {}) as JsonObj;
  const isModularCustomTpl =
    page.pageType === "custom_page" ||
    page.pageType.startsWith("custom_page_") ||
    str(content.renderMode) === "modular_blocks" ||
    str(content.lgTemplate) === "custom_page";
  const tpl =
    page.pageType === "transition"
      ? "transition"
      : isModularCustomTpl
        ? "custom_page"
        : str(content.lgTemplate, page.pageType);
  const anchorSections = builtInSections || getLgSectionsForPage(page.pageType, tpl);
  const customSections = getCustomSections(content);
  const matchedCustom = customSections.find((s) => s.id === sectionId);
  const canStyle = sectionId !== "footnotes" && sectionId !== "nav_ctas";
  const resolvedTab = canStyle ? (editorTab ?? localTab) : "content";

  const showInlineTabs = editorTab === undefined && canStyle;

  if (matchedCustom) {
    return (
      <div className="space-y-4">
        {showInlineTabs && (
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA]">
            <button
              type="button"
              onClick={() => setLocalTab("content")}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                resolvedTab === "content"
                  ? "bg-[#046D2A] text-white"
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
                  ? "bg-[#046D2A] text-white"
                  : "bg-white text-[#535862]"
              }`}
            >
              Style
            </button>
          </div>
        )}
        <LgCustomSectionForm
          section={matchedCustom}
          existingSections={anchorSections}
          pages={pages}
          advancedMode={advancedMode}
          editorTab={resolvedTab}
          focusColumn={focusColumn}
          onChange={(nextSec: LgCustomSection) => {
            const nextList = customSections.map((s) =>
              s.id === matchedCustom.id ? nextSec : s
            );
            onChangePage({
              content: { ...content, customSections: nextList },
            });
          }}
          onDelete={() => {
            const nextList = customSections.filter((s) => s.id !== matchedCustom.id);
            const nextContent: JsonObj = { ...content };
            if (nextList.length === 0) {
              delete nextContent.customSections;
            } else {
              nextContent.customSections = nextList;
            }
            onChangePage({ content: nextContent });
            onSectionRemoved?.();
          }}
        />
      </div>
    );
  }

  const hasSectionEyebrow =
    (sectionId === "hero" &&
      [
        "transition",
        "introduction",
        "workforce_strategies",
        "looking_forward",
        "downloads",
        "custom_page",
      ].includes(tpl)) ||
    (sectionId === "header" && tpl === "insight_detail");

  const heroButtons =
    tpl === "introduction"
      ? resolveLgHeroButtons(
          content,
          getDefaultIntroHeroButtons(
            report?.year || 2026,
            str(content.previousReportHref),
            report?.psaSectorPageUrl
          )
        )
      : resolveLgHeroButtons(content);

  const sectionExtras = getSectionExtras(content, sectionId);
  const allExtrasMap =
    content.sectionExtras && typeof content.sectionExtras === "object"
      ? ({ ...(content.sectionExtras as Record<string, LgSectionElement[]>) } as Record<
          string,
          LgSectionElement[]
        >)
      : {};

  const handleUpdateExtras = (nextExtras: LgSectionElement[]) => {
    if (nextExtras.length === 0) {
      delete allExtrasMap[sectionId];
    } else {
      allExtrasMap[sectionId] = nextExtras;
    }
    const nextContent: JsonObj = { ...content };
    if (Object.keys(allExtrasMap).length === 0) {
      delete nextContent.sectionExtras;
    } else {
      nextContent.sectionExtras = allExtrasMap;
    }
    onChangePage({ content: nextContent });
  };

  const handleHideSection = () => {
    const currentHidden = getHiddenSections(content);
    if (currentHidden.includes(sectionId)) return;
    onChangePage({
      content: { ...content, hiddenSections: [...currentHidden, sectionId] },
    });
    onSectionRemoved?.();
  };

  return (
    <div className="space-y-5">
      {showInlineTabs && (
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA]">
          <button
            type="button"
            onClick={() => setLocalTab("content")}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
              resolvedTab === "content"
                ? "bg-[#046D2A] text-white"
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
                ? "bg-[#046D2A] text-white"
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
          <LgSectionFormFields
            sectionId={sectionId}
            page={page}
            pages={pages}
            reportYear={report?.year}
            advancedMode={advancedMode}
            stateFocusTarget={stateFocusTarget}
            onChangePage={onChangePage}
          />
          {sectionId === "hero" && (
            <div className="pt-3 border-t border-[#E5E8DA]">
              <LgHeroButtonsField
                buttons={heroButtons}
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
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleHideSection}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove Section from Page
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function LgSectionFormFields({
  sectionId,
  page,
  pages,
  reportYear = 2026,
  advancedMode,
  stateFocusTarget,
  onChangePage,
}: {
  sectionId: string;
  page: CmsChapterPage;
  pages: CmsChapterPage[];
  reportYear?: number;
  advancedMode: boolean;
  stateFocusTarget?: StateEditorFocusTarget | null;
  onChangePage: (patch: Partial<CmsChapterPage>) => void;
}) {
  const prevYear = reportYear - 1;
  const [activeStateCode, setActiveStateCode] = useState("NSW");
  const content = (page.content || {}) as JsonObj;
  const isModularCustomTpl =
    page.pageType === "custom_page" ||
    page.pageType.startsWith("custom_page_") ||
    str(content.renderMode) === "modular_blocks" ||
    str(content.lgTemplate) === "custom_page";
  const tpl =
    page.pageType === "transition"
      ? "transition"
      : isModularCustomTpl
        ? "custom_page"
        : str(content.lgTemplate, page.pageType);

  const patch = (nextP: JsonObj) =>
    onChangePage({ content: { ...content, ...nextP } });

  if (sectionId === "footnotes") {
    return (
      <div className="space-y-3">
        <SimpleRichTextTip />
        <FootnotesSourcesEditor
          footnotes={page.footnotes || []}
          onChange={(nextFn: CmsFootnote[]) =>
            onChangePage({ footnotes: nextFn })
          }
        />
      </div>
    );
  }

  /* ── TRANSITION ── */
  if (tpl === "transition") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Top Eyebrow Text</FLabel>
            <TextInput
              value={str(content.eyebrow)}
              onChange={(v) => patch({ eyebrow: v })}
              placeholder="2026 • PUBLIC SKILLS AUSTRALIA"
            />
          </div>
          <div>
            <FLabel>Report Main Headline</FLabel>
            <TextInput
              value={str(content.headline)}
              onChange={(v) => patch({ headline: v })}
            />
          </div>
          <div>
            <FLabel>Introductory Prompt Paragraph</FLabel>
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
              rows={3}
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
              rows={3}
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
          <SimpleRichTextTip />
          <div>
            <FLabel>Eyebrow Label</FLabel>
            <TextInput
              value={str(content.eyebrow)}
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
            onChange={(np) => patch({ paragraphs: np })}
            addLabel="Add Paragraph"
          />
        </div>
      );
    }
    if (sectionId === "glance") {
      const cells = arr<JsonObj>(content.glanceCells);
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Box Header</FLabel>
            <TextInput
              value={str(content.glanceTitle)}
              onChange={(v) => patch({ glanceTitle: v })}
            />
          </div>
          <div className="flex items-center justify-between">
            <FLabel>Stat Boxes ({cells.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  glanceCells: [...cells, { value: 0, label: "New Stat" }],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Stat Box
            </button>
          </div>
          {cells.map((cell, ci) => {
            const pair = arr<JsonObj>(cell.pair);
            const updateCell = (nc: JsonObj) => {
              const n = [...cells];
              n[ci] = nc;
              patch({ glanceCells: n });
            };
            const removeCell = () =>
              patch({ glanceCells: cells.filter((_, i) => i !== ci) });
            if (pair.length > 0) {
              return (
                <div
                  key={ci}
                  className="p-3 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <FLabel>Paired Stat Box #{ci + 1}</FLabel>
                    <button
                      type="button"
                      onClick={removeCell}
                      className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                      title="Remove stat box"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {pair.map((sub, si) => (
                    <div key={si} className="grid grid-cols-3 gap-2">
                      <TextInput
                        value={String(num(sub.value))}
                        onChange={(v) => {
                          const np = [...pair];
                          np[si] = { ...sub, value: Number(v) || 0 };
                          updateCell({ ...cell, pair: np });
                        }}
                        placeholder="Number"
                      />
                      <div className="col-span-2">
                        <TextInput
                          value={str(sub.label).replace(/\n/g, " / ")}
                          onChange={(v) => {
                            const np = [...pair];
                            np[si] = {
                              ...sub,
                              label: v.replace(/\s*\/\s*/g, "\n"),
                            };
                            updateCell({ ...cell, pair: np });
                          }}
                          placeholder="Label (use / for line break)"
                        />
                      </div>
                    </div>
                  ))}
                  <CardStyleControl
                    value={cell}
                    advancedMode={advancedMode}
                    title="Box Border & Text Styling"
                    onChange={updateCell}
                  />
                </div>
              );
            }
            return (
              <div
                key={ci}
                className="p-3 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2"
              >
                <div className="flex items-center justify-between">
                  <FLabel>Stat Box #{ci + 1}</FLabel>
                  <button
                    type="button"
                    onClick={removeCell}
                    className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                    title="Remove stat box"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <TextInput
                    value={String(num(cell.value))}
                    onChange={(v) =>
                      updateCell({ ...cell, value: Number(v) || 0 })
                    }
                  />
                  <div className="col-span-2">
                    <TextInput
                      value={str(cell.label).replace(/\n/g, " / ")}
                      onChange={(v) =>
                        updateCell({
                          ...cell,
                          label: v.replace(/\s*\/\s*/g, "\n"),
                        })
                      }
                    />
                  </div>
                </div>
                <CardStyleControl
                  value={cell}
                  advancedMode={advancedMode}
                  title="Box Border & Text Styling"
                  onChange={updateCell}
                />
              </div>
            );
          })}
        </div>
      );
    }
    if (sectionId === "structure") {
      const cards = arr<JsonObj>(content.structureCards);
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Section Heading</FLabel>
            <TextInput
              value={str(content.structureHeading)}
              onChange={(v) => patch({ structureHeading: v })}
            />
          </div>
          <div className="flex items-center justify-between">
            <FLabel>Structure Cards ({cards.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  structureCards: [
                    ...cards,
                    {
                      title: "New Section Card",
                      icon: "/images/reports/introduction/exec-summary.svg",
                      description: "",
                      tags: [],
                      pageType: "executive_summary",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Card
            </button>
          </div>
          {cards.map((card, ci) => {
            const updateCard = (nc: JsonObj) => {
              const n = [...cards];
              n[ci] = nc;
              patch({ structureCards: n });
            };
            return (
              <div
                key={ci}
                className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <FLabel>Card #{ci + 1}</FLabel>
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        structureCards: cards.filter((_, i) => i !== ci),
                      })
                    }
                    className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                    title="Remove card"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div>
                  <FLabel>Card Title</FLabel>
                  <TextInput
                    value={str(card.title)}
                    onChange={(v) => updateCard({ ...card, title: v })}
                  />
                </div>
                <FriendlyImagePicker
                  label="Card Icon"
                  value={str(card.icon)}
                  advancedMode={advancedMode}
                  onChange={(url) => updateCard({ ...card, icon: url })}
                />
                <div>
                  <FLabel>Description</FLabel>
                  <TextArea
                    rows={2}
                    value={str(card.description)}
                    onChange={(v) => updateCard({ ...card, description: v })}
                  />
                </div>
                <div>
                  <FLabel>Topic Pills (comma separated)</FLabel>
                  <TextInput
                    value={arr<string>(card.tags).join(", ")}
                    onChange={(v) =>
                      updateCard({
                        ...card,
                        tags: v
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>
                <FriendlyPageLinkSelect
                  label="Opens Page"
                  value={str(card.pageType)}
                  pages={pages}
                  advancedMode={advancedMode}
                  onChange={(pt) => updateCard({ ...card, pageType: pt })}
                />
                <CardStyleControl
                  value={card}
                  advancedMode={advancedMode}
                  title="Card Border & Text Styling"
                  onChange={updateCard}
                />
              </div>
            );
          })}
        </div>
      );
    }
    if (sectionId === "banners") {
      const banners = arr<JsonObj>(content.featureBanners);
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <FLabel>Feature Banners ({banners.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  featureBanners: [
                    ...banners,
                    {
                      title: "New Feature Banner",
                      description: "",
                      icon: "/images/reports/introduction/about-psa.svg",
                      pageType: "about",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Banner
            </button>
          </div>
          {banners.map((b, bi) => {
            const updateB = (nb: JsonObj) => {
              const n = [...banners];
              n[bi] = nb;
              patch({ featureBanners: n });
            };
            return (
              <div
                key={bi}
                className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <FLabel>Banner #{bi + 1}</FLabel>
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        featureBanners: banners.filter((_, i) => i !== bi),
                      })
                    }
                    className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                    title="Remove banner"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div>
                  <FLabel>Banner Title</FLabel>
                  <TextInput
                    value={str(b.title)}
                    onChange={(v) => updateB({ ...b, title: v })}
                  />
                </div>
                <div>
                  <FLabel>Short Description</FLabel>
                  <TextInput
                    value={str(b.description)}
                    onChange={(v) => updateB({ ...b, description: v })}
                  />
                </div>
                <FriendlyImagePicker
                  label="Banner Icon"
                  value={str(b.icon)}
                  advancedMode={advancedMode}
                  onChange={(url) => updateB({ ...b, icon: url })}
                />
                <FriendlyPageLinkSelect
                  label="View Button Opens"
                  value={str(b.pageType)}
                  pages={pages}
                  advancedMode={advancedMode}
                  onChange={(pt) => updateB({ ...b, pageType: pt })}
                />
                <CardStyleControl
                  value={b}
                  advancedMode={advancedMode}
                  title="Banner Border & Text Styling"
                  onChange={updateB}
                />
              </div>
            );
          })}
        </div>
      );
    }
  }

  /* ── ABOUT ── */
  if (tpl === "about") {
    const partnership = (content.partnership || {}) as JsonObj;
    const cards = arr<JsonObj>(content.cards);
    const commitment = (content.commitment || {}) as JsonObj;
    if (sectionId === "hero") {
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
            <FLabel>Introduction Text</FLabel>
            <TextArea
              rows={4}
              value={str(content.intro)}
              onChange={(v) => patch({ intro: v })}
            />
          </div>
          <FriendlyImagePicker
            label="Background Wave Graphic"
            value={str(content.waveImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ waveImage: url })}
          />
          <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-3">
            <FLabel>Working in Partnership Callout</FLabel>
            <TextInput
              value={str(partnership.title)}
              onChange={(v) =>
                patch({ partnership: { ...partnership, title: v } })
              }
            />
            <FriendlyImagePicker
              label="Partnership Icon"
              value={str(partnership.icon)}
              advancedMode={advancedMode}
              onChange={(url) =>
                patch({ partnership: { ...partnership, icon: url } })
              }
            />
            <TextArea
              rows={3}
              value={str(partnership.text)}
              onChange={(v) =>
                patch({ partnership: { ...partnership, text: v } })
              }
            />
            <CardStyleControl
              value={partnership}
              advancedMode={advancedMode}
              title="Partnership Box Border & Text Styling"
              onChange={(nextP) => patch({ partnership: nextP })}
            />
          </div>
        </div>
      );
    }
    if (sectionId === "cards") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Section Heading</FLabel>
            <TextInput
              value={str(content.sectionHeading)}
              onChange={(v) => patch({ sectionHeading: v })}
            />
          </div>
          <div className="flex items-center justify-between">
            <FLabel>Pillar Cards ({cards.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  cards: [
                    ...cards,
                    {
                      title: "New Pillar Card",
                      icon: "/images/reports/about/pillar-1.svg",
                      text: "",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Card
            </button>
          </div>
          {cards.map((c, ci) => {
            const updateC = (nc: JsonObj) => {
              const n = [...cards];
              n[ci] = nc;
              patch({ cards: n });
            };
            return (
              <div
                key={ci}
                className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <FLabel>Card #{ci + 1}</FLabel>
                  <button
                    type="button"
                    onClick={() =>
                      patch({ cards: cards.filter((_, i) => i !== ci) })
                    }
                    className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                    title="Remove card"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div>
                  <FLabel>Card Title</FLabel>
                  <TextInput
                    value={str(c.title)}
                    onChange={(v) => updateC({ ...c, title: v })}
                  />
                </div>
                <FriendlyImagePicker
                  label="Card Icon"
                  value={str(c.icon)}
                  advancedMode={advancedMode}
                  onChange={(url) => updateC({ ...c, icon: url })}
                />
                <div>
                  <FLabel>Description</FLabel>
                  <TextArea
                    rows={3}
                    value={str(c.text)}
                    onChange={(v) => updateC({ ...c, text: v })}
                  />
                </div>
                <CardStyleControl
                  value={c}
                  advancedMode={advancedMode}
                  title="Card Border & Text Styling"
                  onChange={updateC}
                />
              </div>
            );
          })}
        </div>
      );
    }
    if (sectionId === "commitment") {
      return (
        <div className="space-y-4">
          <SimpleRichTextTip />
          <div>
            <FLabel>Commitment Title</FLabel>
            <TextInput
              value={str(commitment.title)}
              onChange={(v) =>
                patch({ commitment: { ...commitment, title: v } })
              }
            />
          </div>
          <FriendlyImagePicker
            label="Commitment Icon"
            value={str(commitment.icon)}
            advancedMode={advancedMode}
            onChange={(url) =>
              patch({ commitment: { ...commitment, icon: url } })
            }
          />
          <div>
            <FLabel>Statement Text</FLabel>
            <TextArea
              rows={4}
              value={str(commitment.text)}
              onChange={(v) =>
                patch({ commitment: { ...commitment, text: v } })
              }
            />
          </div>
        </div>
      );
    }
  }

  /* ── METHODOLOGY ── */
  if (tpl === "methodology") {
    const steps = arr<JsonObj>(content.steps);
    const reps = (content.representativesCard || {}) as JsonObj;
    const research = (content.researchSection || {}) as JsonObj;
    const gov = (content.governanceSection || {}) as JsonObj;
    const bottomCards = arr<JsonObj>(content.bottomCards);
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <SimpleRichTextTip />
          <div>
            <FLabel>Page Heading</FLabel>
            <TextInput
              value={str(content.title)}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <StringArrayField
            label="Introduction Paragraphs"
            items={arr<string>(content.introParagraphs)}
            onChange={(np) => patch({ introParagraphs: np })}
            addLabel="Add Paragraph"
          />
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <FLabel>Methodology Steps ({steps.length})</FLabel>
              <button
                type="button"
                onClick={() =>
                  patch({
                    steps: [
                      ...steps,
                      {
                        stepLabel: `STEP ${steps.length + 1}`,
                        title: "New Step",
                        subtitle: "",
                        icon: "/images/reports/methodology/step-1.svg",
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Step
              </button>
            </div>
            {steps.map((s, si) => {
              const updateS = (ns: JsonObj) => {
                const n = [...steps];
                n[si] = ns;
                patch({ steps: n });
              };
              return (
                <div
                  key={si}
                  className="p-3 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <FLabel>Step #{si + 1}</FLabel>
                    <button
                      type="button"
                      onClick={() =>
                        patch({ steps: steps.filter((_, i) => i !== si) })
                      }
                      className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                      title="Remove step"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <TextInput
                      value={str(s.stepLabel)}
                      onChange={(v) => updateS({ ...s, stepLabel: v })}
                      placeholder="STEP 1"
                    />
                    <TextInput
                      value={str(s.title)}
                      onChange={(v) => updateS({ ...s, title: v })}
                      placeholder="Step Title"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {s.count !== undefined ? (
                      <>
                        <TextInput
                          value={String(num(s.count))}
                          onChange={(v) =>
                            updateS({ ...s, count: Number(v) || 0 })
                          }
                          placeholder="Count"
                        />
                        <TextInput
                          value={str(s.suffixText)}
                          onChange={(v) => updateS({ ...s, suffixText: v })}
                          placeholder="Suffix text"
                        />
                      </>
                    ) : (
                      <div className="col-span-2">
                        <TextInput
                          value={str(s.subtitle)}
                          onChange={(v) => updateS({ ...s, subtitle: v })}
                          placeholder="Subtitle"
                        />
                      </div>
                    )}
                  </div>
                  <FriendlyImagePicker
                    label="Step Icon"
                    value={str(s.icon)}
                    advancedMode={advancedMode}
                    onChange={(url) => updateS({ ...s, icon: url })}
                  />
                  <CardStyleControl
                    value={s}
                    advancedMode={advancedMode}
                    title="Step Card Styling"
                    onChange={updateS}
                  />
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    if (sectionId === "representatives") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Box Title</FLabel>
            <TextInput
              value={str(reps.title)}
              onChange={(v) =>
                patch({ representativesCard: { ...reps, title: v } })
              }
            />
          </div>
          <FriendlyImagePicker
            label="Box Icon"
            value={str(reps.icon)}
            advancedMode={advancedMode}
            onChange={(url) =>
              patch({ representativesCard: { ...reps, icon: url } })
            }
          />
          <div>
            <FLabel>Intro Sentence</FLabel>
            <TextArea
              rows={2}
              value={str(reps.intro)}
              onChange={(v) =>
                patch({ representativesCard: { ...reps, intro: v } })
              }
            />
          </div>
          <StringArrayField
            label="Representative Organisations"
            items={arr<string>(reps.items)}
            onChange={(ni) =>
              patch({ representativesCard: { ...reps, items: ni } })
            }
            addLabel="Add Representative"
            multiline={false}
          />
        </div>
      );
    }
    if (sectionId === "research") {
      return (
        <div className="space-y-4">
          <SimpleRichTextTip />
          <div>
            <FLabel>Secondary Research Overview</FLabel>
            <TextArea
              rows={4}
              value={str(research.paragraph)}
              onChange={(v) =>
                patch({ researchSection: { ...research, paragraph: v } })
              }
            />
          </div>
          <div className="flex items-center justify-between">
            <FLabel>Research Stat Cards ({arr<JsonObj>(research.stats).length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  researchSection: {
                    ...research,
                    stats: [...arr<JsonObj>(research.stats), { value: 0, label: "New Metric" }],
                  },
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Stat
            </button>
          </div>
          {arr<JsonObj>(research.stats).map((st, si) => (
            <div
              key={si}
              className="p-3 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2"
            >
              <div className="flex items-center justify-between">
                <FLabel>Stat #{si + 1}</FLabel>
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      researchSection: {
                        ...research,
                        stats: arr<JsonObj>(research.stats).filter((_, i) => i !== si),
                      },
                    })
                  }
                  className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <TextInput
                  value={String(num(st.value))}
                  onChange={(v) => {
                    const ns = [...arr<JsonObj>(research.stats)];
                    ns[si] = { ...st, value: Number(v) || 0 };
                    patch({ researchSection: { ...research, stats: ns } });
                  }}
                />
                <div className="col-span-2">
                  <TextInput
                    value={str(st.label)}
                    onChange={(v) => {
                      const ns = [...arr<JsonObj>(research.stats)];
                      ns[si] = { ...st, label: v };
                      patch({ researchSection: { ...research, stats: ns } });
                    }}
                  />
                </div>
              </div>
              <CardStyleControl
                value={st}
                advancedMode={advancedMode}
                title="Stat Card Styling"
                onChange={(nextSt) => {
                  const ns = [...arr<JsonObj>(research.stats)];
                  ns[si] = nextSt;
                  patch({ researchSection: { ...research, stats: ns } });
                }}
              />
            </div>
          ))}
          <div>
            <FLabel>Appendix Note</FLabel>
            <TextInput
              value={str(research.appendixText)}
              onChange={(v) =>
                patch({ researchSection: { ...research, appendixText: v } })
              }
            />
          </div>
        </div>
      );
    }
    if (sectionId === "governance") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Governance Section Heading</FLabel>
            <TextInput
              value={str(gov.heading)}
              onChange={(v) =>
                patch({ governanceSection: { ...gov, heading: v } })
              }
            />
          </div>
          <div className="flex items-center justify-between">
            <FLabel>Governance Stages ({arr<JsonObj>(gov.stages).length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  governanceSection: {
                    ...gov,
                    stages: [...arr<JsonObj>(gov.stages), { title: "New Stage", paragraphs: [""] }],
                  },
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Stage
            </button>
          </div>
          {arr<JsonObj>(gov.stages).map((st, si) => (
            <div
              key={si}
              className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <TextInput
                  value={str(st.title)}
                  onChange={(v) => {
                    const ns = [...arr<JsonObj>(gov.stages)];
                    ns[si] = { ...st, title: v };
                    patch({ governanceSection: { ...gov, stages: ns } });
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      governanceSection: {
                        ...gov,
                        stages: arr<JsonObj>(gov.stages).filter((_, i) => i !== si),
                      },
                    })
                  }
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <StringArrayField
                label="Stage Paragraphs"
                items={arr<string>(st.paragraphs)}
                onChange={(np) => {
                  const ns = [...arr<JsonObj>(gov.stages)];
                  ns[si] = { ...st, paragraphs: np };
                  patch({ governanceSection: { ...gov, stages: ns } });
                }}
                addLabel="Add Paragraph"
              />
              <CardStyleControl
                value={st}
                advancedMode={advancedMode}
                title="Stage Box Styling"
                onChange={(nextSt) => {
                  const ns = [...arr<JsonObj>(gov.stages)];
                  ns[si] = nextSt;
                  patch({ governanceSection: { ...gov, stages: ns } });
                }}
              />
            </div>
          ))}
        </div>
      );
    }
    if (sectionId === "bottom_cards") {
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <FLabel>Bottom Cards ({bottomCards.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  bottomCards: [
                    ...bottomCards,
                    {
                      title: "New Card",
                      icon: "/images/reports/methodology/bottom-1.svg",
                      text: "",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Card
            </button>
          </div>
          {bottomCards.map((bc, bi) => {
            const updateBc = (nbc: JsonObj) => {
              const n = [...bottomCards];
              n[bi] = nbc;
              patch({ bottomCards: n });
            };
            return (
              <div
                key={bi}
                className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <FLabel>Card #{bi + 1}</FLabel>
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        bottomCards: bottomCards.filter((_, i) => i !== bi),
                      })
                    }
                    className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <TextInput
                  value={str(bc.title)}
                  onChange={(v) => updateBc({ ...bc, title: v })}
                />
                <FriendlyImagePicker
                  label="Card Icon"
                  value={str(bc.icon)}
                  advancedMode={advancedMode}
                  onChange={(url) => updateBc({ ...bc, icon: url })}
                />
                <TextArea
                  rows={4}
                  value={str(bc.text)}
                  onChange={(v) => updateBc({ ...bc, text: v })}
                />
                <CardStyleControl
                  value={bc}
                  advancedMode={advancedMode}
                  title="Card Border & Text Styling"
                  onChange={updateBc}
                />
              </div>
            );
          })}
        </div>
      );
    }
  }

  /* ── EXECUTIVE SUMMARY ── */
  if (tpl === "executive_summary") {
    const driversBanner = (content.driversBanner || {}) as JsonObj;
    const themesHeader = (content.themesHeader || {}) as JsonObj;
    const strategiesHeader = (content.strategiesHeader || {}) as JsonObj;
    const lfBanner = (content.lookingForwardBanner || {}) as JsonObj;
    const supportingLinks = arr<JsonObj>(content.supportingLinks);

    if (sectionId === "hero") {
      const flows = arr<JsonObj>(content.flowImages);
      return (
        <div className="space-y-4">
          <SimpleRichTextTip />
          <div>
            <FLabel>Page Heading</FLabel>
            <TextInput
              value={str(content.title)}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <div>
            <FLabel>Introduction Text</FLabel>
            <TextArea
              rows={4}
              value={str(content.intro)}
              onChange={(v) => patch({ intro: v })}
            />
          </div>
          <div className="space-y-2.5">
            <FLabel>4 Process Flow Graphics</FLabel>
            {flows.map((fl, fi) => (
              <div
                key={fi}
                className="p-3 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2"
              >
                <FriendlyImagePicker
                  label={`Flow Circle #${fi + 1} (${str(fl.alt)})`}
                  value={str(fl.src)}
                  advancedMode={advancedMode}
                  onChange={(url) => {
                    const nf = [...flows];
                    nf[fi] = { ...fl, src: url };
                    patch({ flowImages: nf });
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }
    if (sectionId === "drivers_banner") {
      return (
        <div className="space-y-4">
          <TextInput
            value={str(driversBanner.title)}
            onChange={(v) =>
              patch({ driversBanner: { ...driversBanner, title: v } })
            }
            placeholder="Title"
          />
          <FriendlyImagePicker
            label="Banner Icon"
            value={str(driversBanner.icon)}
            advancedMode={advancedMode}
            onChange={(url) =>
              patch({ driversBanner: { ...driversBanner, icon: url } })
            }
          />
          <TextArea
            rows={3}
            value={str(driversBanner.description)}
            onChange={(v) =>
              patch({ driversBanner: { ...driversBanner, description: v } })
            }
          />
          <TextInput
            value={str(driversBanner.buttonLabel)}
            onChange={(v) =>
              patch({ driversBanner: { ...driversBanner, buttonLabel: v } })
            }
            placeholder="Button Label"
          />
          <FriendlyPageLinkSelect
            label="Button Opens"
            value={str(driversBanner.targetPageType)}
            pages={pages}
            advancedMode={advancedMode}
            onChange={(pt) =>
              patch({ driversBanner: { ...driversBanner, targetPageType: pt } })
            }
          />
        </div>
      );
    }
    if (sectionId === "themes") {
      return (
        <div className="space-y-5">
          <SimpleRichTextTip />
          <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-3">
            <FLabel>Section Banner</FLabel>
            <TextInput
              value={str(themesHeader.title)}
              onChange={(v) =>
                patch({ themesHeader: { ...themesHeader, title: v } })
              }
            />
            <FriendlyImagePicker
              label="Section Icon"
              value={str(themesHeader.icon)}
              advancedMode={advancedMode}
              onChange={(url) =>
                patch({ themesHeader: { ...themesHeader, icon: url } })
              }
            />
            <TextArea
              rows={2}
              value={str(themesHeader.description)}
              onChange={(v) =>
                patch({ themesHeader: { ...themesHeader, description: v } })
              }
            />
            <TextInput
              value={str(themesHeader.buttonLabel)}
              onChange={(v) =>
                patch({ themesHeader: { ...themesHeader, buttonLabel: v } })
              }
            />
          </div>
          <ThemesListFields
            themes={arr<JsonObj>(content.themes)}
            pages={pages}
            advancedMode={advancedMode}
            onChange={(nextT) => patch({ themes: nextT })}
          />
          <div>
            <FLabel>Terminology Callout Note (below themes)</FLabel>
            <TextArea
              rows={2}
              value={str(content.terminologyNote)}
              onChange={(v) => patch({ terminologyNote: v })}
            />
          </div>
        </div>
      );
    }
    if (sectionId === "strategies") {
      return (
        <div className="space-y-5">
          <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-3">
            <FLabel>Strategies Banner Header</FLabel>
            <TextInput
              value={str(strategiesHeader.title)}
              onChange={(v) =>
                patch({ strategiesHeader: { ...strategiesHeader, title: v } })
              }
            />
            <FriendlyImagePicker
              label="Strategies Icon"
              value={str(strategiesHeader.icon)}
              advancedMode={advancedMode}
              onChange={(url) =>
                patch({ strategiesHeader: { ...strategiesHeader, icon: url } })
              }
            />
            <TextArea
              rows={2}
              value={str(strategiesHeader.description)}
              onChange={(v) =>
                patch({
                  strategiesHeader: { ...strategiesHeader, description: v },
                })
              }
            />
            <TextInput
              value={str(strategiesHeader.buttonLabel)}
              onChange={(v) =>
                patch({
                  strategiesHeader: { ...strategiesHeader, buttonLabel: v },
                })
              }
            />
          </div>
          <StrategiesListFields
            strategies={arr<JsonObj>(content.strategies)}
            advancedMode={advancedMode}
            onChange={(nextS) => patch({ strategies: nextS })}
          />
        </div>
      );
    }
    if (sectionId === "looking_forward") {
      return (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-3">
            <FLabel>2027 and Beyond Banner</FLabel>
            <TextInput
              value={str(lfBanner.title)}
              onChange={(v) =>
                patch({ lookingForwardBanner: { ...lfBanner, title: v } })
              }
            />
            <FriendlyImagePicker
              label="Banner Icon"
              value={str(lfBanner.icon)}
              advancedMode={advancedMode}
              onChange={(url) =>
                patch({ lookingForwardBanner: { ...lfBanner, icon: url } })
              }
            />
            <TextArea
              rows={3}
              value={str(lfBanner.description)}
              onChange={(v) =>
                patch({
                  lookingForwardBanner: { ...lfBanner, description: v },
                })
              }
            />
            <TextInput
              value={str(lfBanner.buttonLabel)}
              onChange={(v) =>
                patch({
                  lookingForwardBanner: { ...lfBanner, buttonLabel: v },
                })
              }
            />
          </div>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <FLabel>Bottom Supporting Section Pills ({supportingLinks.length})</FLabel>
              <button
                type="button"
                onClick={() =>
                  patch({
                    supportingLinks: [
                      ...supportingLinks,
                      { label: "New Section Link", pageType: "industry_overview" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Link
              </button>
            </div>
            {supportingLinks.map((lnk, li) => (
              <div
                key={li}
                className="p-3 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <TextInput
                    value={str(lnk.label)}
                    onChange={(v) => {
                      const n = [...supportingLinks];
                      n[li] = { ...lnk, label: v };
                      patch({ supportingLinks: n });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        supportingLinks: supportingLinks.filter((_, i) => i !== li),
                      })
                    }
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <FriendlyPageLinkSelect
                  label="Link Destination"
                  value={str(lnk.pageType)}
                  pages={pages}
                  advancedMode={advancedMode}
                  onChange={(pt) => {
                    const n = [...supportingLinks];
                    n[li] = { ...lnk, pageType: pt };
                    patch({ supportingLinks: n });
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }
  }

  /* ── DRIVERS OF CHANGE ── */
  if (tpl === "drivers_of_change") {
    const drivers = arr<JsonObj>(content.drivers);
    const megatrends = arr<JsonObj>(content.megatrends);
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <SimpleRichTextTip />
          <div>
            <FLabel>Page Heading</FLabel>
            <TextInput
              value={str(content.title)}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <FriendlyImagePicker
            label="Drivers Diagram Graphic"
            value={str(content.diagramImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ diagramImage: url })}
          />
          <StringArrayField
            label="Introduction Paragraphs"
            items={arr<string>(content.introParagraphs)}
            onChange={(np) => patch({ introParagraphs: np })}
            addLabel="Add Paragraph"
          />
        </div>
      );
    }
    if (sectionId === "drivers") {
      return (
        <div className="space-y-4">
          <SimpleRichTextTip />
          <div className="flex items-center justify-between">
            <FLabel>Key Drivers ({drivers.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  drivers: [
                    ...drivers,
                    {
                      id: Date.now(),
                      number: `DRIVER ${drivers.length + 1}`,
                      shortTitle: "New Driver",
                      shortDesc: "",
                      fullTitle: "New Driver",
                      fullDesc: "",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Driver
            </button>
          </div>
          {drivers.map((d, di) => {
            const updateD = (nd: JsonObj) => {
              const n = [...drivers];
              n[di] = nd;
              patch({ drivers: n });
            };
            return (
              <div
                key={di}
                className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <TextInput
                    value={str(d.number)}
                    onChange={(v) => updateD({ ...d, number: v })}
                    placeholder="DRIVER 1"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch({ drivers: drivers.filter((_, i) => i !== di) })
                    }
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <TextInput
                  value={str(d.shortTitle)}
                  onChange={(v) => updateD({ ...d, shortTitle: v })}
                  placeholder="Card Title"
                />
                <TextInput
                  value={str(d.shortDesc)}
                  onChange={(v) => updateD({ ...d, shortDesc: v })}
                  placeholder="Card Short Preview"
                />
                <TextInput
                  value={str(d.fullTitle)}
                  onChange={(v) => updateD({ ...d, fullTitle: v })}
                  placeholder="Expanded Title"
                />
                <TextArea
                  rows={4}
                  value={str(d.fullDesc)}
                  onChange={(v) => updateD({ ...d, fullDesc: v })}
                  placeholder="Full Explanation"
                />
                <CardStyleControl
                  value={d}
                  advancedMode={advancedMode}
                  title="Driver Card Border & Text Styling"
                  onChange={updateD}
                />
              </div>
            );
          })}
        </div>
      );
    }
    if (sectionId === "megatrends") {
      return (
        <div className="space-y-4">
          <SimpleRichTextTip />
          <div className="flex items-center justify-between">
            <FLabel>Megatrends ({megatrends.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  megatrends: [
                    ...megatrends,
                    {
                      id: `m-${Date.now()}`,
                      title: "New Megatrend",
                      icon: "/images/reports/drivers/megatrend-1.svg",
                      desc: "",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Megatrend
            </button>
          </div>
          {megatrends.map((m, mi) => {
            const updateM = (nm: JsonObj) => {
              const n = [...megatrends];
              n[mi] = nm;
              patch({ megatrends: n });
            };
            return (
              <div
                key={mi}
                className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <TextInput
                    value={str(m.title)}
                    onChange={(v) => updateM({ ...m, title: v })}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        megatrends: megatrends.filter((_, i) => i !== mi),
                      })
                    }
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <FriendlyImagePicker
                  label="Megatrend Icon"
                  value={str(m.icon)}
                  advancedMode={advancedMode}
                  onChange={(url) => updateM({ ...m, icon: url })}
                />
                <TextArea
                  rows={2}
                  value={str(m.desc)}
                  onChange={(v) => updateM({ ...m, desc: v })}
                />
                <CardStyleControl
                  value={m}
                  advancedMode={advancedMode}
                  title="Megatrend Tile Border & Text Styling"
                  onChange={updateM}
                />
              </div>
            );
          })}
          <div>
            <FLabel>Closing Summary Note</FLabel>
            <TextArea
              rows={2}
              value={str(content.closingParagraph)}
              onChange={(v) => patch({ closingParagraph: v })}
            />
          </div>
        </div>
      );
    }
  }

  /* ── INDUSTRY OVERVIEW ── */
  if (tpl === "industry_overview") {
    const stats = arr<JsonObj>(content.stats);
    const wf = (content.workforceSection || {}) as JsonObj;
    const callouts = arr<JsonObj>(content.callouts);
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <SimpleRichTextTip />
          <div>
            <FLabel>Page Heading</FLabel>
            <TextInput
              value={str(content.title)}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <FriendlyImagePicker
            label="Overview Hero Graphic"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
          <div>
            <FLabel>Introductory Narrative</FLabel>
            <TextArea
              rows={5}
              value={str(content.intro)}
              onChange={(v) => patch({ intro: v })}
            />
          </div>
        </div>
      );
    }
    if (sectionId === "stats") {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <FLabel>Stat Boxes ({stats.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  stats: [
                    ...stats,
                    {
                      icon: "/images/reports/industry-overview/stat-1.svg",
                      target: 0,
                      suffix: "",
                      description: "New metric description",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Stat Box
            </button>
          </div>
          {stats.map((st, si) => {
            const updateSt = (nst: JsonObj) => {
              const n = [...stats];
              n[si] = nst;
              patch({ stats: n });
            };
            return (
              <div
                key={si}
                className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <FLabel>Stat Box #{si + 1}</FLabel>
                  <button
                    type="button"
                    onClick={() =>
                      patch({ stats: stats.filter((_, i) => i !== si) })
                    }
                    className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <FriendlyImagePicker
                  label="Stat Icon"
                  value={str(st.icon)}
                  advancedMode={advancedMode}
                  onChange={(url) => updateSt({ ...st, icon: url })}
                />
                {str(st.type) === "split" ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <TextInput
                        value={String(num(st.targetA))}
                        onChange={(v) =>
                          updateSt({ ...st, targetA: Number(v) || 0 })
                        }
                        placeholder="First %"
                      />
                      <TextInput
                        value={String(num(st.targetB))}
                        onChange={(v) =>
                          updateSt({ ...st, targetB: Number(v) || 0 })
                        }
                        placeholder="Second %"
                      />
                    </div>
                    <TextInput
                      value={str(st.line1)}
                      onChange={(v) => updateSt({ ...st, line1: v })}
                    />
                    <TextInput
                      value={str(st.line2)}
                      onChange={(v) => updateSt({ ...st, line2: v })}
                    />
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2">
                        <TextInput
                          value={String(num(st.target))}
                          onChange={(v) =>
                            updateSt({ ...st, target: Number(v) || 0 })
                          }
                          placeholder="Number"
                        />
                      </div>
                      <TextInput
                        value={str(st.suffix)}
                        onChange={(v) => updateSt({ ...st, suffix: v })}
                        placeholder="Suffix (+/%)"
                      />
                    </div>
                    <TextInput
                      value={str(st.description)}
                      onChange={(v) => updateSt({ ...st, description: v })}
                    />
                  </>
                )}
                <CardStyleControl
                  value={st}
                  advancedMode={advancedMode}
                  title="Stat Box Border & Text Styling"
                  onChange={updateSt}
                />
              </div>
            );
          })}
        </div>
      );
    }
    if (sectionId === "workforce") {
      return (
        <div className="space-y-4">
          <SimpleRichTextTip />
          <TextInput
            value={str(wf.title)}
            onChange={(v) => patch({ workforceSection: { ...wf, title: v } })}
          />
          <FriendlyImagePicker
            label="Section Icon"
            value={str(wf.icon)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ workforceSection: { ...wf, icon: url } })}
          />
          <div>
            <FLabel>Left Column Paragraph</FLabel>
            <TextArea
              rows={4}
              value={str(wf.leftParagraph)}
              onChange={(v) =>
                patch({ workforceSection: { ...wf, leftParagraph: v } })
              }
            />
          </div>
          <div>
            <FLabel>Right Column Paragraph</FLabel>
            <TextArea
              rows={4}
              value={str(wf.rightParagraph)}
              onChange={(v) =>
                patch({ workforceSection: { ...wf, rightParagraph: v } })
              }
            />
          </div>
        </div>
      );
    }
    if (sectionId === "callouts") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Lead Sentence Above Callouts</FLabel>
            <TextInput
              value={str(content.datapointsLead)}
              onChange={(v) => patch({ datapointsLead: v })}
            />
          </div>
          <div className="flex items-center justify-between">
            <FLabel>Callout Cards ({callouts.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  callouts: [
                    ...callouts,
                    {
                      title: "New Callout",
                      description: "",
                      buttonLabel: "Explore",
                      targetPageType: "state_territory",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Callout
            </button>
          </div>
          {callouts.map((co, ci) => {
            const updateCo = (nco: JsonObj) => {
              const n = [...callouts];
              n[ci] = nco;
              patch({ callouts: n });
            };
            return (
              <div
                key={ci}
                className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <FLabel>Callout Card #{ci + 1}</FLabel>
                  <button
                    type="button"
                    onClick={() =>
                      patch({ callouts: callouts.filter((_, i) => i !== ci) })
                    }
                    className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <TextInput
                  value={str(co.title)}
                  onChange={(v) => updateCo({ ...co, title: v })}
                />
                <TextArea
                  rows={3}
                  value={str(co.description)}
                  onChange={(v) => updateCo({ ...co, description: v })}
                />
                <TextInput
                  value={str(co.buttonLabel)}
                  onChange={(v) => updateCo({ ...co, buttonLabel: v })}
                  placeholder="Button Label"
                />
                <FriendlyPageLinkSelect
                  label="Button Opens"
                  value={str(co.targetPageType)}
                  pages={pages}
                  advancedMode={advancedMode}
                  onChange={(pt) => updateCo({ ...co, targetPageType: pt })}
                />
                <CardStyleControl
                  value={co}
                  advancedMode={advancedMode}
                  title="Callout Card Border & Text Styling"
                  onChange={updateCo}
                />
              </div>
            );
          })}
        </div>
      );
    }
  }

  /* ── STATE AND TERRITORY PROFILE ── */
  if (tpl === "state_territory") {
    const natMetrics = (
      content.nationalMetrics && typeof content.nationalMetrics === "object"
        ? content.nationalMetrics
        : {}
    ) as JsonObj;
    if (sectionId === "header") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Page Heading</FLabel>
            <TextInput
              value={str(content.title)}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <FLabel>Single State Toggle Label</FLabel>
              <TextInput
                value={str(natMetrics.singleTabLabel, "Single state")}
                onChange={(v) =>
                  patch({
                    nationalMetrics: { ...natMetrics, singleTabLabel: v },
                  })
                }
              />
            </div>
            <div>
              <FLabel>Compare Toggle Label</FLabel>
              <TextInput
                value={str(natMetrics.compareTabLabel, "Compare all states")}
                onChange={(v) =>
                  patch({
                    nationalMetrics: { ...natMetrics, compareTabLabel: v },
                  })
                }
              />
            </div>
          </div>
          <div>
            <FLabel>ABS Data Source URL</FLabel>
            <TextInput
              value={str(content.absSourceUrl)}
              onChange={(v) => patch({ absSourceUrl: v })}
            />
          </div>
          <div>
            <FLabel>ALGA Survey Source URL</FLabel>
            <TextInput
              value={str(content.algaSurveyUrl)}
              onChange={(v) => patch({ algaSurveyUrl: v })}
            />
          </div>
        </div>
      );
    }
    if (sectionId === "states") {
      return (
        <LgStateTerritoryEditor
          content={content}
          pages={pages}
          advancedMode={advancedMode}
          focusTarget={stateFocusTarget}
          onChangeContent={(nextContent) =>
            onChangePage({ content: nextContent })
          }
        />
      );
    }
  }

  /* ── INDUSTRY PROFILE ── */
  if (tpl === "industry_profile") {
    const assetSec = (content.assetSection || {}) as JsonObj;
    const assetCards = arr<JsonObj>(assetSec.cards);
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Page Heading</FLabel>
            <TextInput
              value={str(content.title)}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <FriendlyImagePicker
            label="Hero Illustration"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
          <div>
            <FLabel>Introduction Text</FLabel>
            <TextArea
              rows={3}
              value={str(content.intro)}
              onChange={(v) => patch({ intro: v })}
            />
          </div>
        </div>
      );
    }
    if (sectionId === "growth_chart") {
      return (
        <ChartFields
          chart={(content.growthChart || {}) as JsonObj}
          advancedMode={advancedMode}
          onChange={(nc) => patch({ growthChart: nc })}
        />
      );
    }
    if (sectionId === "training_chart") {
      return (
        <ChartFields
          chart={(content.trainingChart || {}) as JsonObj}
          advancedMode={advancedMode}
          onChange={(nc) => patch({ trainingChart: nc })}
        />
      );
    }
    if (sectionId === "assets") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Section Heading</FLabel>
            <TextInput
              value={str(assetSec.heading)}
              onChange={(v) =>
                patch({ assetSection: { ...assetSec, heading: v } })
              }
            />
          </div>
          <div className="flex items-center justify-between">
            <FLabel>Asset Cards ({assetCards.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  assetSection: {
                    ...assetSec,
                    cards: [
                      ...assetCards,
                      {
                        icon: "/images/reports/industry-profile/asset-1.svg",
                        topLabel: "Total Value",
                        prefix: "$",
                        target: 0,
                        suffix: "B",
                        bottomLabel: "",
                      },
                    ],
                  },
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Asset Card
            </button>
          </div>
          {assetCards.map((ac, ai) => {
            const updateAc = (nac: JsonObj) => {
              const n = [...assetCards];
              n[ai] = nac;
              patch({ assetSection: { ...assetSec, cards: n } });
            };
            return (
              <div
                key={ai}
                className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <FLabel>Asset Card #{ai + 1}</FLabel>
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        assetSection: {
                          ...assetSec,
                          cards: assetCards.filter((_, i) => i !== ai),
                        },
                      })
                    }
                    className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <FriendlyImagePicker
                  label="Card Icon"
                  value={str(ac.icon)}
                  advancedMode={advancedMode}
                  onChange={(url) => updateAc({ ...ac, icon: url })}
                />
                <TextInput
                  value={str(ac.topLabel)}
                  onChange={(v) => updateAc({ ...ac, topLabel: v })}
                  placeholder="Top Text"
                />
                <div className="grid grid-cols-3 gap-2">
                  <TextInput
                    value={str(ac.prefix)}
                    onChange={(v) => updateAc({ ...ac, prefix: v })}
                    placeholder="Prefix ($)"
                  />
                  <TextInput
                    value={String(num(ac.target))}
                    onChange={(v) =>
                      updateAc({ ...ac, target: Number(v) || 0 })
                    }
                    placeholder="Number"
                  />
                  <TextInput
                    value={str(ac.suffix)}
                    onChange={(v) => updateAc({ ...ac, suffix: v })}
                    placeholder="Suffix (%)"
                  />
                </div>
                <TextInput
                  value={str(ac.bottomLabel)}
                  onChange={(v) => updateAc({ ...ac, bottomLabel: v })}
                  placeholder="Bottom Text"
                />
                <CardStyleControl
                  value={ac}
                  advancedMode={advancedMode}
                  title="Asset Card Border & Text Styling"
                  onChange={updateAc}
                />
              </div>
            );
          })}
          <div>
            <FLabel>Source Citation</FLabel>
            <TextArea
              rows={2}
              value={str(assetSec.sourceMarkdown)}
              onChange={(v) =>
                patch({ assetSection: { ...assetSec, sourceMarkdown: v } })
              }
            />
          </div>
        </div>
      );
    }
  }

  /* ── WORKFORCE INSIGHTS OVERVIEW ── */
  if (tpl === "workforce_insights") {
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Page Heading</FLabel>
            <TextInput
              value={str(content.title)}
              onChange={(v) => patch({ title: v })}
            />
          </div>
          <FriendlyImagePicker
            label="Hero Illustration"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
          <div>
            <FLabel>Intro Sentence</FLabel>
            <TextArea
              rows={3}
              value={str(content.intro)}
              onChange={(v) => patch({ intro: v })}
            />
          </div>
        </div>
      );
    }
    if (sectionId === "themes") {
      return (
        <div className="space-y-3">
          <SimpleRichTextTip />
          <ThemesListFields
            themes={arr<JsonObj>(content.themes)}
            pages={pages}
            advancedMode={advancedMode}
            onChange={(nextT) => patch({ themes: nextT })}
          />
        </div>
      );
    }
  }

  /* ── INSIGHT DETAIL ── */
  if (tpl === "insight_detail") {
    if (sectionId === "header") {
      return (
        <div className="space-y-4">
          <div>
            <FLabel>Insight Label (Eyebrow)</FLabel>
            <TextInput
              value={str(content.eyebrow)}
              onChange={(v) => patch({ eyebrow: v })}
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
            <FLabel>Insight Main Statement</FLabel>
            <TextArea
              rows={3}
              value={str(content.headline)}
              onChange={(v) => patch({ headline: v })}
            />
          </div>
          <FriendlyColorPresetPicker
            label="Theme Accent Colour"
            value={str(content.accentBorderColor, "#9CAA54")}
            advancedMode={advancedMode}
            onChange={(hex) => patch({ accentBorderColor: hex })}
          />
        </div>
      );
    }
    if (sectionId === "left_content") {
      const leftCard = content.leftCard as JsonObj | undefined;
      const topLeftCard = content.topLeftCard as JsonObj | undefined;
      const leftCards = arr<JsonObj>(content.leftCards);
      const bottomCards = arr<JsonObj>(content.bottomCards);
      return (
        <div className="space-y-4">
          <SimpleRichTextTip />
          {leftCard && (
            <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2.5">
              <FLabel>Main Detail Card</FLabel>
              <TextInput
                value={str(leftCard.title)}
                onChange={(v) => patch({ leftCard: { ...leftCard, title: v } })}
              />
              {leftCard.icon !== undefined && (
                <FriendlyImagePicker
                  label="Card Icon"
                  value={str(leftCard.icon)}
                  advancedMode={advancedMode}
                  onChange={(url) =>
                    patch({ leftCard: { ...leftCard, icon: url } })
                  }
                />
              )}
              <TextArea
                rows={5}
                value={str(leftCard.paragraph)}
                onChange={(v) =>
                  patch({ leftCard: { ...leftCard, paragraph: v } })
                }
              />
              <CardStyleControl
                value={leftCard}
                advancedMode={advancedMode}
                title="Left Card Border & Text Styling"
                onChange={(nextLc) => patch({ leftCard: nextLc })}
              />
            </div>
          )}
          {topLeftCard && (
            <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2">
              <FLabel>Top Left Card</FLabel>
              <TextInput
                value={str(topLeftCard.title)}
                onChange={(v) =>
                  patch({ topLeftCard: { ...topLeftCard, title: v } })
                }
              />
              <TextArea
                rows={4}
                value={str(topLeftCard.paragraph)}
                onChange={(v) =>
                  patch({ topLeftCard: { ...topLeftCard, paragraph: v } })
                }
              />
              <CardStyleControl
                value={topLeftCard}
                advancedMode={advancedMode}
                title="Top Left Card Styling"
                onChange={(nextTl) => patch({ topLeftCard: nextTl })}
              />
            </div>
          )}
          {(content.leftCards !== undefined || leftCards.length > 0) && (
            <div className="flex items-center justify-between">
              <FLabel>Detail Cards ({leftCards.length})</FLabel>
              <button
                type="button"
                onClick={() =>
                  patch({
                    leftCards: [
                      ...leftCards,
                      { title: "New Detail Card", paragraph: "" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Detail Card
              </button>
            </div>
          )}
          {leftCards.map((lc, li) => (
            <div
              key={li}
              className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2"
            >
              <div className="flex items-center justify-between">
                <FLabel>Detail Card #{li + 1}</FLabel>
                <button
                  type="button"
                  onClick={() =>
                    patch({ leftCards: leftCards.filter((_, i) => i !== li) })
                  }
                  className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <TextInput
                value={str(lc.title)}
                onChange={(v) => {
                  const n = [...leftCards];
                  n[li] = { ...lc, title: v };
                  patch({ leftCards: n });
                }}
              />
              <TextArea
                rows={5}
                value={str(lc.paragraph)}
                onChange={(v) => {
                  const n = [...leftCards];
                  n[li] = { ...lc, paragraph: v };
                  patch({ leftCards: n });
                }}
              />
              <CardStyleControl
                value={lc}
                advancedMode={advancedMode}
                title="Card Border & Text Styling"
                onChange={(nextLc) => {
                  const n = [...leftCards];
                  n[li] = nextLc;
                  patch({ leftCards: n });
                }}
              />
            </div>
          ))}
          {(content.bottomCards !== undefined || bottomCards.length > 0) && (
            <div className="flex items-center justify-between">
              <FLabel>Bottom Cards ({bottomCards.length})</FLabel>
              <button
                type="button"
                onClick={() =>
                  patch({
                    bottomCards: [
                      ...bottomCards,
                      { title: "New Bottom Card", paragraph: "" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Bottom Card
              </button>
            </div>
          )}
          {bottomCards.map((bc, bi) => (
            <div
              key={bi}
              className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2"
            >
              <div className="flex items-center justify-between">
                <FLabel>Bottom Card #{bi + 1}</FLabel>
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      bottomCards: bottomCards.filter((_, i) => i !== bi),
                    })
                  }
                  className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <TextInput
                value={str(bc.title)}
                onChange={(v) => {
                  const n = [...bottomCards];
                  n[bi] = { ...bc, title: v };
                  patch({ bottomCards: n });
                }}
              />
              <TextArea
                rows={4}
                value={str(bc.paragraph)}
                onChange={(v) => {
                  const n = [...bottomCards];
                  n[bi] = { ...bc, paragraph: v };
                  patch({ bottomCards: n });
                }}
              />
              <CardStyleControl
                value={bc}
                advancedMode={advancedMode}
                title="Card Border & Text Styling"
                onChange={(nextBc) => {
                  const n = [...bottomCards];
                  n[bi] = nextBc;
                  patch({ bottomCards: n });
                }}
              />
            </div>
          ))}
        </div>
      );
    }
    if (sectionId === "right_content") {
      const rightInsight = content.rightInsightCard as JsonObj | undefined;
      const topRightInsight = content.topRightInsightCard as
        | JsonObj
        | undefined;
      const rightInsights = arr<JsonObj>(content.rightInsightCards);
      const sp = content.shortagePanel as JsonObj | undefined;
      const rs = content.rightSection as JsonObj | undefined;
      return (
        <div className="space-y-4">
          {(rightInsight || topRightInsight) && (() => {
            const k = rightInsight
              ? "rightInsightCard"
              : "topRightInsightCard";
            const obj = (rightInsight || topRightInsight) as JsonObj;
            return (
              <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-3">
                <FLabel>Industry Insight Callout</FLabel>
                <TextInput
                  value={str(obj.title)}
                  onChange={(v) => patch({ [k]: { ...obj, title: v } })}
                />
                <FriendlyImagePicker
                  label="Insight Icon"
                  value={str(obj.icon)}
                  advancedMode={advancedMode}
                  onChange={(url) => patch({ [k]: { ...obj, icon: url } })}
                />
                <TextArea
                  rows={4}
                  value={str(obj.paragraph)}
                  onChange={(v) => patch({ [k]: { ...obj, paragraph: v } })}
                />
                {Array.isArray(obj.bullets) && (
                  <StringArrayField
                    label="Service Bullet Points"
                    items={arr<string>(obj.bullets)}
                    onChange={(nb) => patch({ [k]: { ...obj, bullets: nb } })}
                    addLabel="Add Service"
                    multiline={false}
                  />
                )}
                <CardStyleControl
                  value={obj}
                  advancedMode={advancedMode}
                  title="Insight Card Border & Text Styling"
                  onChange={(nextObj) => patch({ [k]: nextObj })}
                />
              </div>
            );
          })()}
          {(content.rightInsightCards !== undefined || rightInsights.length > 0) && (
            <div className="flex items-center justify-between">
              <FLabel>Industry Insight Boxes ({rightInsights.length})</FLabel>
              <button
                type="button"
                onClick={() =>
                  patch({
                    rightInsightCards: [
                      ...rightInsights,
                      {
                        title: "Industry Insight",
                        icon: "/images/frame-7.svg",
                        paragraph: "",
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Insight Box
              </button>
            </div>
          )}
          {rightInsights.map((rc, ri) => (
            <div
              key={ri}
              className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <FLabel>Industry Insight Box #{ri + 1}</FLabel>
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      rightInsightCards: rightInsights.filter((_, i) => i !== ri),
                    })
                  }
                  className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <TextInput
                value={str(rc.title)}
                onChange={(v) => {
                  const n = [...rightInsights];
                  n[ri] = { ...rc, title: v };
                  patch({ rightInsightCards: n });
                }}
              />
              <FriendlyImagePicker
                label="Icon"
                value={str(rc.icon)}
                advancedMode={advancedMode}
                onChange={(url) => {
                  const n = [...rightInsights];
                  n[ri] = { ...rc, icon: url };
                  patch({ rightInsightCards: n });
                }}
              />
              <TextArea
                rows={4}
                value={str(rc.paragraph)}
                onChange={(v) => {
                  const n = [...rightInsights];
                  n[ri] = { ...rc, paragraph: v };
                  patch({ rightInsightCards: n });
                }}
              />
              <CardStyleControl
                value={rc}
                advancedMode={advancedMode}
                title="Insight Box Border & Text Styling"
                onChange={(nextRc) => {
                  const n = [...rightInsights];
                  n[ri] = nextRc;
                  patch({ rightInsightCards: n });
                }}
              />
            </div>
          ))}
          {sp && (
            <div className="space-y-3">
              <TextInput
                value={str(sp.title)}
                onChange={(v) =>
                  patch({ shortagePanel: { ...sp, title: v } })
                }
              />
              <TextArea
                rows={2}
                value={str(sp.intro)}
                onChange={(v) =>
                  patch({ shortagePanel: { ...sp, intro: v } })
                }
              />
              <CardStyleControl
                value={sp}
                advancedMode={advancedMode}
                title="Shortage Panel Border & Text Styling"
                onChange={(nextSp) => patch({ shortagePanel: nextSp })}
              />
              <div className="flex items-center justify-between">
                <FLabel>State Shortage Cards ({arr<JsonObj>(sp.states).length})</FLabel>
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      shortagePanel: {
                        ...sp,
                        states: [
                          ...arr<JsonObj>(sp.states),
                          { name: "New State", items: [] },
                        ],
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add State Box
                </button>
              </div>
              {arr<JsonObj>(sp.states).map((st, si) => (
                <div
                  key={si}
                  className="p-3 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <TextInput
                      value={str(st.name)}
                      onChange={(v) => {
                        const ns = [...arr<JsonObj>(sp.states)];
                        ns[si] = { ...st, name: v };
                        patch({ shortagePanel: { ...sp, states: ns } });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        patch({
                          shortagePanel: {
                            ...sp,
                            states: arr<JsonObj>(sp.states).filter(
                              (_, i) => i !== si
                            ),
                          },
                        })
                      }
                      className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <StringArrayField
                    label={`${str(st.name)} Occupations`}
                    items={arr<string>(st.items)}
                    onChange={(ni) => {
                      const ns = [...arr<JsonObj>(sp.states)];
                      ns[si] = { ...st, items: ni };
                      patch({ shortagePanel: { ...sp, states: ns } });
                    }}
                    addLabel="Add Occupation"
                    multiline={false}
                  />
                  <CardStyleControl
                    value={st}
                    advancedMode={advancedMode}
                    title="State Box Border & Text Styling"
                    onChange={(nextSt) => {
                      const ns = [...arr<JsonObj>(sp.states)];
                      ns[si] = nextSt;
                      patch({ shortagePanel: { ...sp, states: ns } });
                    }}
                  />
                </div>
              ))}
            </div>
          )}
          {rs && (
            <div className="space-y-3">
              <div>
                <FLabel>Right Section Heading</FLabel>
                <TextInput
                  value={str(rs.heading)}
                  onChange={(v) =>
                    patch({ rightSection: { ...rs, heading: v } })
                  }
                />
              </div>
              <div>
                <FLabel>Intro Above Bullets</FLabel>
                <TextArea
                  rows={2}
                  value={str(rs.listIntro)}
                  onChange={(v) =>
                    patch({ rightSection: { ...rs, listIntro: v } })
                  }
                />
              </div>
              <StringArrayField
                label="Training Preference Bullets"
                items={arr<string>(rs.bullets)}
                onChange={(nb) =>
                  patch({ rightSection: { ...rs, bullets: nb } })
                }
                addLabel="Add Bullet"
              />
              {rs.insightCard !== undefined && (
                <div className="p-3 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2">
                  <FLabel>Embedded Industry Insight</FLabel>
                  <TextInput
                    value={str((rs.insightCard as JsonObj).title)}
                    onChange={(v) =>
                      patch({
                        rightSection: {
                          ...rs,
                          insightCard: {
                            ...(rs.insightCard as JsonObj),
                            title: v,
                          },
                        },
                      })
                    }
                  />
                  <TextArea
                    rows={3}
                    value={str((rs.insightCard as JsonObj).paragraph)}
                    onChange={(v) =>
                      patch({
                        rightSection: {
                          ...rs,
                          insightCard: {
                            ...(rs.insightCard as JsonObj),
                            paragraph: v,
                          },
                        },
                      })
                    }
                  />
                  <CardStyleControl
                    value={rs.insightCard as JsonObj}
                    advancedMode={advancedMode}
                    title="Embedded Insight Styling"
                    onChange={(nextIc) =>
                      patch({
                        rightSection: { ...rs, insightCard: nextIc },
                      })
                    }
                  />
                </div>
              )}
              <div>
                <FLabel>Closing Paragraph</FLabel>
                <TextArea
                  rows={4}
                  value={str(rs.closingParagraph)}
                  onChange={(v) =>
                    patch({ rightSection: { ...rs, closingParagraph: v } })
                  }
                />
              </div>
            </div>
          )}
        </div>
      );
    }
  }

  /* ── WORKFORCE STRATEGIES ── */
  if (tpl === "workforce_strategies") {
    if (sectionId === "nav_ctas") {
      return (
        <div className="space-y-4">
          <NavButtonPairFields
            label="Back Button"
            value={(content.prevCta || {}) as JsonObj}
            pages={pages}
            advancedMode={advancedMode}
            onChange={(v) => patch({ prevCta: v })}
          />
          <NavButtonPairFields
            label="Next Button"
            value={(content.nextCta || {}) as JsonObj}
            pages={pages}
            advancedMode={advancedMode}
            onChange={(v) => patch({ nextCta: v })}
          />
        </div>
      );
    }
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <TextInput
            value={str(content.eyebrow)}
            onChange={(v) => patch({ eyebrow: v })}
            placeholder="Eyebrow"
          />
          <TextInput
            value={str(content.titleLine1)}
            onChange={(v) => patch({ titleLine1: v })}
            placeholder="Title Line 1"
          />
          <TextInput
            value={str(content.titleLine2)}
            onChange={(v) => patch({ titleLine2: v })}
            placeholder="Title Line 2"
          />
          <FriendlyImagePicker
            label="Hero Graphic"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
          <TextArea
            rows={3}
            value={str(content.intro)}
            onChange={(v) => patch({ intro: v })}
          />
        </div>
      );
    }
    if (sectionId === "strategies") {
      return (
        <StrategiesListFields
          strategies={arr<JsonObj>(content.strategies)}
          advancedMode={advancedMode}
          onChange={(nextS) => patch({ strategies: nextS })}
        />
      );
    }
  }

  /* ── UPDATE ON 2025 STRATEGIES ── */
  if (tpl === "update_2025_strategies") {
    if (sectionId === "nav_ctas") {
      return (
        <div className="space-y-4">
          <NavButtonPairFields
            label="Back Button"
            value={(content.prevCta || {}) as JsonObj}
            pages={pages}
            advancedMode={advancedMode}
            onChange={(v) => patch({ prevCta: v })}
          />
          <NavButtonPairFields
            label="Next Button"
            value={(content.nextCta || {}) as JsonObj}
            pages={pages}
            advancedMode={advancedMode}
            onChange={(v) => patch({ nextCta: v })}
          />
        </div>
      );
    }
    if (sectionId === "hero") {
      const challengeCards = arr<JsonObj>(content.challengeCards);
      return (
        <div className="space-y-4">
          <TextInput
            value={str(content.title)}
            onChange={(v) => patch({ title: v })}
          />
          <TextArea
            rows={2}
            value={str(content.intro)}
            onChange={(v) => patch({ intro: v })}
          />
          <div className="flex items-center justify-between">
            <FLabel>Challenge Cards ({challengeCards.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  challengeCards: [
                    ...challengeCards,
                    {
                      title: "New Challenge",
                      icon: "/images/reports/strategies/challenge-1.svg",
                      text: "",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Challenge
            </button>
          </div>
          {challengeCards.map((c, ci) => {
            const updateC = (nc: JsonObj) => {
              const n = [...challengeCards];
              n[ci] = nc;
              patch({ challengeCards: n });
            };
            return (
              <div
                key={ci}
                className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <FLabel>Challenge Card #{ci + 1}</FLabel>
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        challengeCards: challengeCards.filter((_, i) => i !== ci),
                      })
                    }
                    className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <TextInput
                  value={str(c.title)}
                  onChange={(v) => updateC({ ...c, title: v })}
                />
                <FriendlyImagePicker
                  label="Challenge Icon"
                  value={str(c.icon)}
                  advancedMode={advancedMode}
                  onChange={(url) => updateC({ ...c, icon: url })}
                />
                <TextArea
                  rows={2}
                  value={str(c.text)}
                  onChange={(v) => updateC({ ...c, text: v })}
                />
                <CardStyleControl
                  value={c}
                  advancedMode={advancedMode}
                  title="Challenge Card Styling"
                  onChange={updateC}
                />
              </div>
            );
          })}
          <div>
            <FLabel>Closing Sentence Below Challenges</FLabel>
            <TextArea
              rows={3}
              value={str(content.closingIntro)}
              onChange={(v) => patch({ closingIntro: v })}
            />
          </div>
        </div>
      );
    }
    if (sectionId === "projects") {
      const projects = arr<JsonObj>(content.projects);
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <FLabel>
              {prevYear} Projects ({projects.length})
            </FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  projects: [
                    ...projects,
                    {
                      badge: `PROJECT ${projects.length + 1}`,
                      borderColor: projects.length % 2 === 0 ? "#9CAA54" : "#046D2A",
                      title: `New ${prevYear} Project`,
                      introParagraphs: [""],
                      ministerialPriority: "",
                      strategicPlan: "",
                      driversIntro: "",
                      driversBullets: [],
                      nextSteps: "",
                      ctaLabel: "Explore",
                      ctaPageType: "industry_overview",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Project
            </button>
          </div>
          {projects.map((p, pi) => {
            const updateP = (np: JsonObj) => {
              const n = [...projects];
              n[pi] = np;
              patch({ projects: n });
            };
            return (
              <div
                key={pi}
                className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <TextInput
                    value={str(p.badge)}
                    onChange={(v) => updateP({ ...p, badge: v })}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch({ projects: projects.filter((_, i) => i !== pi) })
                    }
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <FriendlyColorPresetPicker
                  label="Top Accent Colour"
                  value={str(p.borderColor, pi === 0 ? "#9CAA54" : "#046D2A")}
                  advancedMode={advancedMode}
                  onChange={(hex) => updateP({ ...p, borderColor: hex })}
                />
                <TextInput
                  value={str(p.title)}
                  onChange={(v) => updateP({ ...p, title: v })}
                />
                <StringArrayField
                  label="Overview Paragraphs"
                  items={arr<string>(p.introParagraphs)}
                  onChange={(np) => updateP({ ...p, introParagraphs: np })}
                  addLabel="Add Paragraph"
                />
                <div>
                  <FLabel>Ministerial Priority {reportYear}</FLabel>
                  <TextArea
                    rows={2}
                    value={str(p.ministerialPriority)}
                    onChange={(v) => updateP({ ...p, ministerialPriority: v })}
                  />
                </div>
                <div>
                  <FLabel>Public Skills Australia Strategic Plan</FLabel>
                  <TextArea
                    rows={2}
                    value={str(p.strategicPlan)}
                    onChange={(v) => updateP({ ...p, strategicPlan: v })}
                  />
                </div>
                <div>
                  <FLabel>Drivers Intro</FLabel>
                  <TextInput
                    value={str(p.driversIntro)}
                    onChange={(v) => updateP({ ...p, driversIntro: v })}
                  />
                </div>
                <StringArrayField
                  label="Drivers Bullets"
                  items={arr<string>(p.driversBullets)}
                  onChange={(nb) => updateP({ ...p, driversBullets: nb })}
                  addLabel="Add Driver"
                  multiline={false}
                />
                <div>
                  <FLabel>Next Steps</FLabel>
                  <TextArea
                    rows={3}
                    value={str(p.nextSteps)}
                    onChange={(v) => updateP({ ...p, nextSteps: v })}
                  />
                </div>
                <div>
                  <FLabel>Project Button Label</FLabel>
                  <TextInput
                    value={str(p.ctaLabel)}
                    onChange={(v) => updateP({ ...p, ctaLabel: v })}
                  />
                </div>
                <FriendlyPageLinkSelect
                  label="Project Button Opens"
                  value={str(p.ctaPageType)}
                  pages={pages}
                  advancedMode={advancedMode}
                  onChange={(pt) => updateP({ ...p, ctaPageType: pt })}
                />
                <CardStyleControl
                  value={p}
                  advancedMode={advancedMode}
                  title="Project Card Border & Text Styling"
                  onChange={updateP}
                />
              </div>
            );
          })}
        </div>
      );
    }
  }

  /* ── EXISTING STRATEGIES ── */
  if (tpl === "existing_strategies") {
    if (sectionId === "nav_ctas") {
      return (
        <div className="space-y-4">
          <NavButtonPairFields
            label="Back Button"
            value={(content.prevCta || {}) as JsonObj}
            pages={pages}
            advancedMode={advancedMode}
            onChange={(v) => patch({ prevCta: v })}
          />
          <NavButtonPairFields
            label="Next Button"
            value={(content.nextCta || {}) as JsonObj}
            pages={pages}
            advancedMode={advancedMode}
            onChange={(v) => patch({ nextCta: v })}
          />
        </div>
      );
    }
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <TextInput
            value={str(content.title)}
            onChange={(v) => patch({ title: v })}
          />
          <FriendlyImagePicker
            label="Hero Graphic"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
          <TextArea
            rows={3}
            value={str(content.intro)}
            onChange={(v) => patch({ intro: v })}
          />
        </div>
      );
    }
    if (sectionId === "strategies") {
      const items = arr<JsonObj>(content.strategies);
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <FLabel>Strategies ({items.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  strategies: [
                    ...items,
                    {
                      id: items.length + 1,
                      code: `${String(items.length + 1).padStart(2, "0")}-NATIONAL`,
                      title: "New Existing Strategy",
                      subtitle: "",
                      description: "",
                      impactItems: [
                        { title: "Consultation and engagement", description: "" },
                        { title: "2025 Workforce Strategies", description: "" },
                        { title: "2026 Workforce Strategies", description: "" },
                      ],
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Strategy
            </button>
          </div>
          {items.map((it, ii) => {
            const updateIt = (nit: JsonObj) => {
              const n = [...items];
              n[ii] = nit;
              patch({ strategies: n });
            };
            return (
              <div
                key={ii}
                className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <TextInput
                    value={str(it.code)}
                    onChange={(v) => updateIt({ ...it, code: v })}
                    placeholder="01-NATIONAL SURVEY"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        strategies: items.filter((_, x) => x !== ii),
                      })
                    }
                    className="p-1.5 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <TextInput
                  value={str(it.title)}
                  onChange={(v) => updateIt({ ...it, title: v })}
                />
                <TextInput
                  value={str(it.subtitle)}
                  onChange={(v) => updateIt({ ...it, subtitle: v })}
                  placeholder="Organisation · Year"
                />
                <TextArea
                  rows={3}
                  value={str(it.description)}
                  onChange={(v) => updateIt({ ...it, description: v })}
                />
                <div className="flex items-center justify-between pt-1">
                  <FLabel>Impact Items ({arr<JsonObj>(it.impactItems).length})</FLabel>
                  <button
                    type="button"
                    onClick={() =>
                      updateIt({
                        ...it,
                        impactItems: [
                          ...arr<JsonObj>(it.impactItems),
                          { title: "New Impact Area", description: "" },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-[#B2DB79] text-[#416102] text-[11px] font-bold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add Impact
                  </button>
                </div>
                {arr<JsonObj>(it.impactItems).map((imp, imi) => (
                  <div
                    key={imi}
                    className="p-2.5 rounded-lg bg-white border border-[#E5E8DA] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <TextInput
                        value={str(imp.title)}
                        onChange={(v) => {
                          const ni = [...arr<JsonObj>(it.impactItems)];
                          ni[imi] = { ...imp, title: v };
                          updateIt({ ...it, impactItems: ni });
                        }}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateIt({
                            ...it,
                            impactItems: arr<JsonObj>(it.impactItems).filter(
                              (_, x) => x !== imi
                            ),
                          })
                        }
                        className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <TextArea
                      rows={2}
                      value={str(imp.description)}
                      onChange={(v) => {
                        const ni = [...arr<JsonObj>(it.impactItems)];
                        ni[imi] = { ...imp, description: v };
                        updateIt({ ...it, impactItems: ni });
                      }}
                    />
                    <CardStyleControl
                      value={imp}
                      advancedMode={advancedMode}
                      title="Impact Card Styling"
                      onChange={(nextImp) => {
                        const ni = [...arr<JsonObj>(it.impactItems)];
                        ni[imi] = nextImp;
                        updateIt({ ...it, impactItems: ni });
                      }}
                    />
                  </div>
                ))}
                <CardStyleControl
                  value={it}
                  advancedMode={advancedMode}
                  title="Strategy Item Styling"
                  onChange={updateIt}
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
    if (sectionId === "nav_ctas") {
      return (
        <div className="space-y-4">
          <NavButtonPairFields
            label="Back Button"
            value={(content.prevCta || {}) as JsonObj}
            pages={pages}
            advancedMode={advancedMode}
            onChange={(v) => patch({ prevCta: v })}
          />
          <NavButtonPairFields
            label="Next Button"
            value={(content.nextCta || {}) as JsonObj}
            pages={pages}
            advancedMode={advancedMode}
            onChange={(v) => patch({ nextCta: v })}
          />
        </div>
      );
    }
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <TextInput
            value={str(content.title)}
            onChange={(v) => patch({ title: v })}
          />
          <FriendlyImagePicker
            label="Hero Graphic"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
          <TextArea
            rows={3}
            value={str(content.intro)}
            onChange={(v) => patch({ intro: v })}
          />
        </div>
      );
    }
    if (sectionId === "initiatives") {
      const items = arr<JsonObj>(content.initiatives);
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <FLabel>Initiatives ({items.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  initiatives: [
                    ...items,
                    {
                      id: Date.now(),
                      number: String(items.length + 1).padStart(2, "0"),
                      title: "New Federal Initiative",
                      subtitle: "",
                      description: "",
                      impactDescription: "",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Initiative
            </button>
          </div>
          {items.map((it, ii) => {
            const updateIt = (nit: JsonObj) => {
              const n = [...items];
              n[ii] = nit;
              patch({ initiatives: n });
            };
            return (
              <div
                key={ii}
                className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <TextInput
                    value={str(it.number)}
                    onChange={(v) => updateIt({ ...it, number: v })}
                    placeholder="01"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        initiatives: items.filter((_, x) => x !== ii),
                      })
                    }
                    className="p-1.5 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <TextInput
                  value={str(it.title)}
                  onChange={(v) => updateIt({ ...it, title: v })}
                  placeholder="Title"
                />
                <TextInput
                  value={str(it.subtitle)}
                  onChange={(v) => updateIt({ ...it, subtitle: v })}
                  placeholder="Organisation / Year"
                />
                <TextArea
                  rows={3}
                  value={str(it.description)}
                  onChange={(v) => updateIt({ ...it, description: v })}
                  placeholder="Description"
                />
                <TextArea
                  rows={2}
                  value={str(it.impactDescription)}
                  onChange={(v) => updateIt({ ...it, impactDescription: v })}
                  placeholder="How this informs PSA's work"
                />
                <CardStyleControl
                  value={it}
                  advancedMode={advancedMode}
                  title="Initiative Item Styling"
                  onChange={updateIt}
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
    if (sectionId === "nav_ctas") {
      return (
        <NavButtonPairFields
          label="Top Back Button"
          value={(content.prevCta || {}) as JsonObj}
          pages={pages}
          advancedMode={advancedMode}
          onChange={(v) => patch({ prevCta: v })}
        />
      );
    }
    if (sectionId === "hero") {
      return (
        <div className="space-y-4">
          <SimpleRichTextTip />
          <TextInput
            value={str(content.eyebrow)}
            onChange={(v) => patch({ eyebrow: v })}
            placeholder="LOOKING FORWARD"
          />
          <TextInput
            value={str(content.title)}
            onChange={(v) => patch({ title: v })}
          />
          <FriendlyImagePicker
            label="Hero Graphic"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
          <StringArrayField
            label="Intro Paragraphs"
            items={arr<string>(content.introParagraphs)}
            onChange={(np) => patch({ introParagraphs: np })}
            addLabel="Add Paragraph"
          />
        </div>
      );
    }
    if (sectionId === "cards") {
      const cards = arr<JsonObj>(content.cards);
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <FLabel>Line of Inquiry Cards ({cards.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  cards: [
                    ...cards,
                    {
                      eyebrow: `LINE OF INQUIRY ${cards.length + 1}`,
                      icon: "/images/reports/looking-forward/inquiry-1.svg",
                      borderColor: cards.length < 2 ? "#9CAA54" : "#046D2A",
                      title: "New Line of Inquiry",
                      description: "",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Card
            </button>
          </div>
          {cards.map((c, ci) => {
            const updateC = (nc: JsonObj) => {
              const n = [...cards];
              n[ci] = nc;
              patch({ cards: n });
            };
            return (
              <div
                key={ci}
                className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <TextInput
                    value={str(c.eyebrow)}
                    onChange={(v) => updateC({ ...c, eyebrow: v })}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch({ cards: cards.filter((_, i) => i !== ci) })
                    }
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <FriendlyImagePicker
                  label="Card Icon"
                  value={str(c.icon)}
                  advancedMode={advancedMode}
                  onChange={(url) => updateC({ ...c, icon: url })}
                />
                <FriendlyColorPresetPicker
                  label="Top Accent Colour"
                  value={str(c.borderColor, ci < 2 ? "#9CAA54" : "#046D2A")}
                  advancedMode={advancedMode}
                  onChange={(hex) => updateC({ ...c, borderColor: hex })}
                />
                <TextArea
                  rows={2}
                  value={str(c.title)}
                  onChange={(v) => updateC({ ...c, title: v })}
                />
                {c.description !== undefined && (
                  <TextArea
                    rows={3}
                    value={str(c.description)}
                    onChange={(v) => updateC({ ...c, description: v })}
                  />
                )}
                <CardStyleControl
                  value={c}
                  advancedMode={advancedMode}
                  title="Card Border & Text Styling"
                  onChange={updateC}
                />
              </div>
            );
          })}
        </div>
      );
    }
    if (sectionId === "summary_box") {
      return (
        <div className="space-y-3">
          <SimpleRichTextTip />
          <div>
            <FLabel>Highlighted Closing Box Text</FLabel>
            <TextArea
              rows={3}
              value={str(content.summaryBoxText)}
              onChange={(v) => patch({ summaryBoxText: v })}
            />
          </div>
          <p className="text-xs text-[#535862]">
            The Contact URL and report PDF download link below this box are
            managed under <strong>Report Settings &amp; PDFs</strong>.
          </p>
        </div>
      );
    }
  }

  /* ── DOWNLOADS ── */
  if (tpl === "downloads") {
    if (sectionId === "nav_ctas") {
      return (
        <NavButtonPairFields
          label="Top Back Button"
          value={(content.prevCta || {}) as JsonObj}
          pages={pages}
          advancedMode={advancedMode}
          onChange={(v) => patch({ prevCta: v })}
        />
      );
    }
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
          <FriendlyImagePicker
            label="Downloads Hero Graphic"
            value={str(content.heroImage)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ heroImage: url })}
          />
        </div>
      );
    }
    if (sectionId === "full_report") {
      const full = (content.fullReport || {}) as JsonObj;
      return (
        <div className="space-y-3">
          <TextInput
            value={str(full.badge)}
            onChange={(v) => patch({ fullReport: { ...full, badge: v } })}
            placeholder="FULL REPORT"
          />
          <FriendlyImagePicker
            label="Full Report Icon"
            value={str(full.icon)}
            advancedMode={advancedMode}
            onChange={(url) => patch({ fullReport: { ...full, icon: url } })}
          />
          <TextInput
            value={str(full.title)}
            onChange={(v) => patch({ fullReport: { ...full, title: v } })}
          />
          <TextArea
            rows={3}
            value={str(full.description)}
            onChange={(v) =>
              patch({ fullReport: { ...full, description: v } })
            }
          />
          <TextInput
            value={str(full.buttonLabel)}
            onChange={(v) =>
              patch({ fullReport: { ...full, buttonLabel: v } })
            }
          />
          <FriendlyPdfPicker
            label="Full Report PDF File / Link"
            value={str(full.url)}
            onChange={(v) => patch({ fullReport: { ...full, url: v } })}
            placeholder="Upload or paste Full Report PDF URL..."
          />
        </div>
      );
    }
    if (sectionId === "previous_reports") {
      const prev = arr<JsonObj>(content.previousReports);
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Card Header</FLabel>
            <TextInput
              value={str(content.previousHeading)}
              onChange={(v) => patch({ previousHeading: v })}
            />
          </div>
          <div className="flex items-center justify-between">
            <FLabel>Previous Report Links ({prev.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                patch({
                  previousReports: [
                    ...prev,
                    { year: "2025", title: "New Report PDF", url: "#" },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Report Link
            </button>
          </div>
          {prev.map((pr, pi) => (
            <div
              key={pi}
              className="p-3 rounded-xl border border-[#E5E8DA] bg-[#FAFAF0] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <TextInput
                  value={str(pr.year)}
                  onChange={(v) => {
                    const n = [...prev];
                    n[pi] = { ...pr, year: v };
                    patch({ previousReports: n });
                  }}
                  placeholder="Year"
                />
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      previousReports: prev.filter((_, i) => i !== pi),
                    })
                  }
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <TextInput
                value={str(pr.title)}
                onChange={(v) => {
                  const n = [...prev];
                  n[pi] = { ...pr, title: v };
                  patch({ previousReports: n });
                }}
                placeholder="Report Title"
              />
              <FriendlyPdfPicker
                label="Report PDF File / Link"
                value={str(pr.url)}
                onChange={(v) => {
                  const n = [...prev];
                  n[pi] = { ...pr, url: v };
                  patch({ previousReports: n });
                }}
                placeholder="Upload or paste PDF URL..."
              />
              <CardStyleControl
                value={pr}
                advancedMode={advancedMode}
                title="Link Card Styling"
                onChange={(nextPr) => {
                  const n = [...prev];
                  n[pi] = nextPr;
                  patch({ previousReports: n });
                }}
              />
            </div>
          ))}
        </div>
      );
    }
  }

  /* ── Custom Visual Page Template ── */
  if (tpl === "custom_page" && sectionId === "hero") {
    return (
      <div className="space-y-3">
        <SimpleRichTextTip />
        <div>
          <FLabel>Eyebrow Label (optional)</FLabel>
          <TextInput
            value={str(content.eyebrow)}
            onChange={(v) => patch({ eyebrow: v })}
            placeholder="e.g. SPECIAL FOCUS"
          />
        </div>
        <div>
          <FLabel>Page Heading</FLabel>
          <TextInput
            value={str(content.title, page.title)}
            onChange={(v) => patch({ title: v })}
            placeholder="Page Title"
          />
        </div>
        <div>
          <FLabel>Introduction Text</FLabel>
          <RichTextArea
            rows={4}
            value={str(content.intro)}
            onChange={(v) => patch({ intro: v })}
            placeholder="Write an opening summary for this page..."
          />
        </div>
      </div>
    );
  }

  return (
    <p className="text-xs text-[#535862]">
      Select any highlighted block in the preview to edit its content.
    </p>
  );
}

/* ── Main Interactive Visual Preview + Click-to-Edit Studio ── */
export default function LgVisualPageEditor({
  report,
  pages,
  page,
  siteSettings,
  saving,
  isDirty,
  readOnly = false,
  sidebarCollapsed,
  onToggleSidebar,
  onChangePage,
  onSavePage,
  onDeletePage,
  onSelectPageByType,
  onPageRestored,
}: {
  report: CmsReport;
  pages: CmsChapterPage[];
  page: CmsChapterPage;
  siteSettings: CmsSiteSettings | null;
  saving: boolean;
  isDirty: boolean;
  readOnly?: boolean;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onChangePage: (patch: Partial<CmsChapterPage>) => void;
  onSavePage: () => void;
  onDeletePage: () => void;
  onSelectPageByType: (pageType: string) => void;
  onPageRestored?: (restored: CmsChapterPage) => void;
}) {
  type PageSnapshot = {
    title: string;
    content: Record<string, unknown>;
    footnotes: CmsFootnote[];
  };

  const [viewMode, setViewMode] = useState<ViewMode>("visual");
  const [editorTab, setEditorTab] = useState<"content" | "style">("content");
  const [advancedMode, setAdvancedMode] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [addSectionOpen, setAddSectionOpen] = useState(false);
  const [addSectionContext, setAddSectionContext] = useState<{
    anchorId: string;
    placement: "before" | "after";
    insertBeforeSectionId?: string;
  } | null>(null);
  const [elementFocusRequest, setElementFocusRequest] = useState<{
    sectionId: string;
    colIndex: number;
    nonce: number;
  } | null>(null);
  const stateCanvasContextRef = useRef<{
    subTab: "national" | "state" | "compare";
    stateCode?: string;
  }>({ subTab: "national" });
  const [stateFocusTarget, setStateFocusTarget] =
    useState<StateEditorFocusTarget | null>(null);
  const [savePageTplOpen, setSavePageTplOpen] = useState(false);
  const [pageTplName, setPageTplName] = useState("");
  const [pageTplDesc, setPageTplDesc] = useState("");
  const [pageTplCat, setPageTplCat] = useState("General");
  const [savingPageTpl, setSavingPageTpl] = useState(false);
  const [pageTplStatus, setPageTplStatus] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [previewViewport, setPreviewViewport] = useState<
    "desktop" | "tablet" | "mobile"
  >("desktop");
  const [showRawJson, setShowRawJson] = useState(false);
  const [rawText, setRawText] = useState(() =>
    JSON.stringify(page.content || {}, null, 2)
  );
  const [rawError, setRawError] = useState<string | null>(null);

  // Undo / Redo state
  const [past, setPast] = useState<PageSnapshot[]>([]);
  const [future, setFuture] = useState<PageSnapshot[]>([]);
  const lastHistoryPushRef = useRef<number>(0);

  // Local draft recovery state
  const [recoverableDraft, setRecoverableDraft] = useState<{
    savedAt: number;
    snapshot: PageSnapshot;
  } | null>(null);

  // Revision History state
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [revisions, setRevisions] = useState<CmsChapterPageRevision[]>([]);
  const [restoreConfirmRev, setRestoreConfirmRev] =
    useState<CmsChapterPageRevision | null>(null);
  const [restoringRev, setRestoringRev] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const makeSnapshot = useCallback(
    (): PageSnapshot => ({
      title: page.title,
      content: JSON.parse(JSON.stringify(page.content || {})) as Record<
        string,
        unknown
      >,
      footnotes: JSON.parse(JSON.stringify(page.footnotes || [])) as CmsFootnote[],
    }),
    [page.title, page.content, page.footnotes]
  );

  // Reset history & check local autosave when switching chapter pages
  useEffect(() => {
    setPast([]);
    setFuture([]);
    setHistoryOpen(false);
    setRestoreConfirmRev(null);
    setRecoverableDraft(null);
    setShowRawJson(false);
    setRawText(JSON.stringify(page.content || {}, null, 2));

    if (readOnly || typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(`cms_draft_${page.id}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        savedAt?: number;
        title?: string;
        content?: Record<string, unknown>;
        footnotes?: CmsFootnote[];
      };
      const serverUpdatedMs = page.updatedAt
        ? new Date(page.updatedAt).getTime()
        : 0;
      if (
        parsed?.savedAt &&
        parsed.savedAt > serverUpdatedMs &&
        parsed.content &&
        (JSON.stringify(parsed.content) !== JSON.stringify(page.content || {}) ||
          (parsed.title || "") !== page.title)
      ) {
        setRecoverableDraft({
          savedAt: parsed.savedAt,
          snapshot: {
            title: parsed.title || page.title,
            content: parsed.content,
            footnotes: Array.isArray(parsed.footnotes)
              ? parsed.footnotes
              : page.footnotes || [],
          },
        });
      }
    } catch {
      // ignore corrupted local draft
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page.id]);

  // Debounced local autosave when dirty, clear when clean
  useEffect(() => {
    if (typeof window === "undefined" || readOnly) return;
    const key = `cms_draft_${page.id}`;
    if (!isDirty) {
      localStorage.removeItem(key);
      return;
    }
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          key,
          JSON.stringify({
            savedAt: Date.now(),
            title: page.title,
            content: page.content || {},
            footnotes: page.footnotes || [],
          })
        );
      } catch {
        // storage quota full; ignore silently
      }
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [page.id, page.title, page.content, page.footnotes, isDirty, readOnly]);

  const applyPageChange = useCallback(
    (patch: Partial<CmsChapterPage>) => {
      if (readOnly) return;
      const now = Date.now();
      if (now - lastHistoryPushRef.current > 600) {
        setPast((prev) => [...prev.slice(-29), makeSnapshot()]);
      }
      lastHistoryPushRef.current = now;
      setFuture([]);
      onChangePage(patch);
    },
    [readOnly, makeSnapshot, onChangePage]
  );

  const handleUndo = useCallback(() => {
    if (readOnly || past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((prev) => prev.slice(0, -1));
    setFuture((prev) => [makeSnapshot(), ...prev.slice(0, 29)]);
    onChangePage(previous);
  }, [readOnly, past, makeSnapshot, onChangePage]);

  const handleRedo = useCallback(() => {
    if (readOnly || future.length === 0) return;
    const [nextSnap, ...rest] = future;
    setFuture(rest);
    setPast((prev) => [...prev.slice(-29), makeSnapshot()]);
    onChangePage(nextSnap);
  }, [readOnly, future, makeSnapshot, onChangePage]);

  const openHistoryModal = async () => {
    setHistoryOpen(true);
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const list = await getChapterPageRevisions(page.id);
      setRevisions(list);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : "Failed to load revisions"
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
      if (typeof window !== "undefined") {
        localStorage.removeItem(`cms_draft_${page.id}`);
      }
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

  const lgTemplate = str(page.content?.lgTemplate);
  const isCustomModularPage =
    page.pageType === "custom_page" ||
    page.pageType.startsWith("custom_page_") ||
    str(page.content?.renderMode) === "modular_blocks" ||
    lgTemplate === "custom_page";
  const isNonLgModularPage =
    report.sector?.code !== "local-government" && isCustomModularPage;
  const effectiveTemplateKey = isCustomModularPage ? "custom_page" : lgTemplate;
  const builtInSections = useMemo(
    () =>
      getLgSectionsForPage(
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
      setElementFocusRequest({
        sectionId: secId,
        colIndex,
        nonce: Date.now(),
      });
    },
    [readOnly]
  );
  const handleFocusStateEditor = useCallback(
    (target: StateEditorFocusTarget) => {
      if (readOnly) return;
      setShowRawJson(false);
      setEditorTab("content");
      setActiveSectionId("states");
      setStateFocusTarget(target);
    },
    [readOnly]
  );
  const handleHideSectionFromCanvas = useCallback(
    (secId: string) => {
      if (readOnly) return;
      const isCustom = customSections.some((cs) => cs.id === secId);
      if (isCustom) {
        applyPageChange({
          content: {
            ...(page.content || {}),
            customSections: customSections.filter((cs) => cs.id !== secId),
          },
        });
      } else {
        const nextHidden = Array.from(new Set([...hiddenSections, secId]));
        applyPageChange({
          content: { ...(page.content || {}), hiddenSections: nextHidden },
        });
      }
      setActiveSectionId((prev) => (prev === secId ? null : prev));
    },
    [
      readOnly,
      customSections,
      hiddenSections,
      page.content,
      applyPageChange,
    ]
  );
  const sections = useMemo(() => {
    const out: Array<LgSectionDef & { isCustom?: boolean }> = [];
    const placedIds = new Set<string>();
    const pushCustom = (anchorId: string, placement: "before" | "after") => {
      customSections.forEach((cs) => {
        if (
          !placedIds.has(cs.id) &&
          cs.anchorSectionId === anchorId &&
          (cs.placement || "after") === placement
        ) {
          placedIds.add(cs.id);
          out.push({ id: cs.id, label: cs.label, isCustom: true });
        }
      });
    };

    customSections.forEach((cs) => {
      if (cs.anchorSectionId === "__top__") {
        placedIds.add(cs.id);
        out.push({ id: cs.id, label: cs.label, isCustom: true });
      }
    });

    builtInSections.forEach((sec) => {
      pushCustom(sec.id, "before");
      if (!hiddenSections.includes(sec.id)) {
        out.push(sec);
      }
      pushCustom(sec.id, "after");
    });

    customSections.forEach((cs) => {
      if (!placedIds.has(cs.id)) {
        placedIds.add(cs.id);
        out.push({ id: cs.id, label: cs.label, isCustom: true });
      }
    });
    return out;
  }, [builtInSections, customSections, hiddenSections]);

  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);

  // Keep activeSectionId valid when switching chapters
  const resolvedActiveSection = useMemo(() => {
    if (activeSectionId && sections.some((s) => s.id === activeSectionId)) {
      return activeSectionId;
    }
    return null;
  }, [activeSectionId, sections]);

  const handleSelectSection = (id: string) => {
    setShowRawJson(false);
    setActiveSectionId(id);
    if (id === "states") {
      setStateFocusTarget({
        ...stateCanvasContextRef.current,
        nonce: Date.now(),
      });
    }
    if (id === "footnotes" || id === "nav_ctas") {
      setEditorTab("content");
    }
    if (typeof document !== "undefined") {
      const target = document.querySelector(`[data-visual-section="${id}"]`);
      target?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const activeIdx = sections.findIndex((s) => s.id === resolvedActiveSection);

  // Global keyboard shortcuts (Ctrl/Cmd+S, Esc, Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z/Y)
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
  const activeDef = activeIdx >= 0 ? sections[activeIdx] : null;
  const activeCanStyle = Boolean(
    activeDef && activeDef.id !== "footnotes" && activeDef.id !== "nav_ctas"
  );
  const resolvedEditorTab = activeCanStyle ? editorTab : "content";
  const activeHasCustomStyle = useMemo(() => {
    if (!activeDef || !activeCanStyle) return false;
    const contentObj = (page.content || {}) as JsonObj;
    const stylesMap = (contentObj.sectionStyles || {}) as Record<
      string,
      JsonObj
    >;
    const secStyle = stylesMap[activeDef.id];
    if (secStyle && Object.keys(secStyle).length > 0) return true;
    const customSec = customSections.find((s) => s.id === activeDef.id);
    if (
      customSec &&
      (customSec.backgroundColor ||
        (customSec.style && Object.keys(customSec.style).length > 0))
    ) {
      return true;
    }
    if (
      activeDef.id === "states" &&
      (page.pageType === "state_territory" || lgTemplate === "state_territory") &&
      contentObj.mapColors &&
      Object.keys(contentObj.mapColors as JsonObj).length > 0
    ) {
      return true;
    }
    return false;
  }, [activeDef, activeCanStyle, customSections, lgTemplate, page.content, page.pageType]);

  const liveData: PublicReportPageResponse = useMemo(() => {
    const sector = report.sector || {
      id: report.sectorId,
      code: "local-government",
      slug: "local-government",
      name: "Local Government",
      badgeText: "Local Government",
      shortCode: "LG",
      primaryColor: "#046D2A",
      secondaryColor: "#9CAA54",
      accentColor: "#8AC900",
      surfaceTint: "#F0F5DF",
      borderTint: "#E5E8DA",
      headerBg: "#252D02",
      subtitle: "Councils and Regional Authorities across Australia",
      defaultCoverImage: "/images/reports/sector-card-local-government.png",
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
      pageBg: "#FAF8F4",
      cta: siteSettings?.ctaColours || FALLBACK_CTA_COLOURS,
    };
    return {
      siteSettings: siteSettings || {
        title: "Public Skills Australia — Workforce Insights Reports",
        description: "",
        logoLightUrl: SITE_SETTINGS.logoLightUrl,
        logoDarkUrl: SITE_SETTINGS.logoDarkUrl,
        introVideoUrl: "",
        psaBrandPalette: {},
        ctaColours: FALLBACK_CTA_COLOURS,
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
    [
      liveData.sector,
      liveData.resolvedTheme,
      page.paletteMode,
      page.subSectorCode,
    ]
  );

  const friendlyTemplateTitle =
    getTemplateDisplayName(
      page.pageType === "transition"
        ? "transition"
        : effectiveTemplateKey || page.pageType,
      report.year
    ) || page.title;

  const previewHref =
    page.pageType !== "transition"
      ? `/reports/cms/${report.slug}/${page.pageType}?preview=1`
      : `/reports/cms/${report.slug}?preview=1`;

  return (
    <CmsBlockThemeProvider palette={blockPalette}>
    <RichTextFootnotesContext.Provider value={page.footnotes || []}>
    <div className="space-y-3">
      {recoverableDraft && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
          <span>
            <strong>Unsaved browser draft recovered</strong> (saved{" "}
            {new Date(recoverableDraft.savedAt).toLocaleString()}). Restore local
            edits or discard?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                applyPageChange(recoverableDraft.snapshot);
                setRecoverableDraft(null);
              }}
              className="px-3 py-1 rounded-full bg-amber-900 text-white font-bold cursor-pointer"
            >
              Restore Draft
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  localStorage.removeItem(`cms_draft_${page.id}`);
                }
                setRecoverableDraft(null);
              }}
              className="px-3 py-1 rounded-full border border-amber-400 bg-white text-amber-900 font-bold cursor-pointer"
            >
              Discard
            </button>
          </div>
        </div>
      )}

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
              <PanelLeft className="w-4 h-4 text-[#598303]" />
              <span className="hidden sm:inline">
                {sidebarCollapsed ? "Show Chapters" : "Hide Chapters"}
              </span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase text-[#598303] truncate">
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
            {/* Undo / Redo */}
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

            {/* View Mode Switch (only shown in toolbar when switched to Form View) */}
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

            {/* More Tools Menu (History, All Fields View, Simple/Advanced, Raw JSON) */}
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
                title="More page tools"
              >
                <MoreHorizontal className="w-3.5 h-3.5 text-[#598303]" />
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
                    <History className="w-3.5 h-3.5 text-[#598303]" />
                    <span>Revision History</span>
                  </button>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        setPageTplName(page.title || "Reusable Chapter");
                        setPageTplDesc("");
                        setPageTplStatus(null);
                        setSavePageTplOpen(true);
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-[#F7F8F0] text-[#252D02] font-semibold cursor-pointer"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5 text-[#598303]" />
                      <span>Save Page as Template</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setShowRawJson(false);
                      if (viewMode === "visual") {
                        setViewMode("form");
                      } else {
                        setViewMode("visual");
                        setActiveSectionId(null);
                      }
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-[#F7F8F0] text-[#252D02] font-semibold cursor-pointer"
                  >
                    {viewMode === "visual" ? (
                      <>
                        <ListChecks className="w-3.5 h-3.5 text-[#598303]" />
                        <span>All Fields View</span>
                      </>
                    ) : (
                      <>
                        <MousePointerClick className="w-3.5 h-3.5 text-[#598303]" />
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
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#598303]" />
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
                      <FileText className="w-3.5 h-3.5 text-[#598303]" />
                      <span>
                        {showRawJson ? "Exit Raw JSON" : "Edit Raw JSON"}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <Link
              href={previewHref}
              target="_blank"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-xs font-bold text-[#252D02] no-underline"
            >
              <span>Full Preview</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            {!readOnly && (
              <button
                type="button"
                disabled={saving}
                onClick={onSavePage}
                title="Save Chapter (Ctrl+S)"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#046D2A] hover:bg-[#035822] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? "Saving..." : "Save Chapter"}</span>
              </button>
            )}
          </div>
        </div>

          {!readOnly && report.sector?.code !== "local-government" && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E5E8DA]">
              <span className="text-[11px] font-bold uppercase text-[#535862]">
                Theme Palette:
              </span>
              <select
                value={page.paletteMode || "SECTOR"}
                onChange={(e) =>
                  applyPageChange({
                    paletteMode: e.target.value as CmsChapterPage["paletteMode"],
                  })
                }
                className="px-2.5 py-1 rounded-lg border border-[#E5E8DA] bg-white text-xs font-semibold text-[#252D02]"
              >
                <option value="SECTOR">
                  Sector ({report.sector?.shortCode || report.sector?.name})
                </option>
                <option value="GLOBAL_PSA">Global PSA Green</option>
                {(report.sector?.subSectors?.length || 0) > 0 && (
                  <option value="SUB_SECTOR">Sub-Sector Palette</option>
                )}
              </select>
              {page.paletteMode === "SUB_SECTOR" &&
                (report.sector?.subSectors?.length || 0) > 0 && (
                  <select
                    value={page.subSectorCode || ""}
                    onChange={(e) =>
                      applyPageChange({ subSectorCode: e.target.value })
                    }
                    className="px-2.5 py-1 rounded-lg border border-[#E5E8DA] bg-white text-xs font-semibold text-[#252D02]"
                  >
                    <option value="">Select sub-sector...</option>
                    {(report.sector?.subSectors || []).map((sub) => (
                      <option key={sub.code} value={sub.code}>
                        {sub.name} ({sub.code})
                      </option>
                    ))}
                  </select>
                )}
            </div>
          )}

          {/* Editable Section Quick-Jump Pills + Add Section */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E5E8DA]">
          <span className="text-[11px] font-bold uppercase text-[#535862] mr-1">
            Editable Blocks:
          </span>
          {sections.map((sec) => {
            const active = resolvedActiveSection === sec.id && !showRawJson;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleSelectSection(sec.id)}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                  active
                    ? "bg-[#046D2A] text-white border-[#046D2A]"
                    : "bg-[#F7F8F0] hover:bg-[#F0F5DF] text-[#416102] border-[#E5E8DA] hover:border-[#8AC900]"
                }`}
              >
                {sec.isCustom && (
                  <span className="text-[10px] uppercase tracking-wider opacity-80">
                    +
                  </span>
                )}
                <span>{sec.label}</span>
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
                    if (nextHidden.length === 0) {
                      delete nextContent.hiddenSections;
                    } else {
                      nextContent.hiddenSections = nextHidden;
                    }
                    applyPageChange({ content: nextContent });
                    setActiveSectionId(hid);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border border-[#B2DB79] bg-white hover:bg-[#F0F5DF] text-[#416102] cursor-pointer"
                  title="Restore this section to the page"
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-[#FAFAF0] border border-[#E5E8DA]">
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
              {!readOnly && (
                <button
                  type="button"
                  onClick={onDeletePage}
                  className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                  title="Delete chapter page"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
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
            className="w-full p-3 rounded-xl border border-[#E5E8DA] font-mono text-xs bg-[#FAFAF0]"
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
              <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#046D2A] border-b border-[#E5E8DA] pb-2">
                {sec.label}
              </h3>
              <LgSectionForm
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
            className="flex-1 min-w-0 w-full rounded-2xl border border-[#D8D4CC] bg-[#FAF8F4] overflow-hidden shadow-sm"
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
                <span className="text-[11px] font-semibold text-[#B2DB79] hidden md:inline">
                  {report.year} · {friendlyTemplateTitle}
                </span>
              </div>
            </div>

            <div
              className={
                previewViewport === "tablet"
                  ? "max-w-[768px] mx-auto my-4 rounded-xl border border-[#D8D4CC] overflow-hidden shadow-md bg-[#FAF8F4]"
                  : previewViewport === "mobile"
                    ? "max-w-[390px] mx-auto my-4 rounded-xl border border-[#D8D4CC] overflow-hidden shadow-md bg-[#FAF8F4]"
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
                onStateCanvasContextChange={(ctx) => {
                  stateCanvasContextRef.current = ctx;
                }}
                onFocusStateEditor={readOnly ? undefined : handleFocusStateEditor}
              >
                {page.pageType === "transition" ? (
                  <LgTransitionVisualPreview
                    report={report}
                    page={page}
                    siteSettings={siteSettings}
                    onSelectPageByType={onSelectPageByType}
                  />
                ) : isNonLgModularPage ? (
                  <div className="p-4 sm:p-6">
                    <UniversalCustomPageView
                      data={liveData}
                      content={page.content || {}}
                      onNavigate={onSelectPageByType}
                    />
                  </div>
                ) : (
                  <div className="p-4 sm:p-6">
                    <LocalGovernmentCmsPageView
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

          {/* Click-to-Edit Backdrop (Visual Canvas Drawer Mode) */}
          {resolvedActiveSection && activeDef && (
            <div
              onClick={() => setActiveSectionId(null)}
              className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px]"
              aria-hidden="true"
            />
          )}

          {/* Slide-Over Block Editor Drawer */}
          {resolvedActiveSection && activeDef && (
            <div
              role="complementary"
              aria-label="Block Editor"
              data-admin-ui="true"
              className="fixed inset-y-0 right-0 z-50 w-full max-w-[460px] bg-white shadow-2xl border-l border-[#E5E8DA] flex flex-col"
            >
              <div className="px-5 py-4 border-b border-[#E5E8DA] flex items-center justify-between gap-2 bg-[#FAFAF0]">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#598303]">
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

              {/* 2-Tab Bar: Content | Style (Sticky above scrollable inspector body) */}
              {activeCanStyle && (
                <div className="px-5 py-2 border-b border-[#E5E8DA] bg-[#F7F8F0] grid grid-cols-2 gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditorTab("content")}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                      resolvedEditorTab === "content"
                        ? "bg-[#046D2A] text-white shadow-xs"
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
                        ? "bg-[#046D2A] text-white shadow-xs"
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
                            : "bg-[#598303]"
                        }`}
                      />
                    )}
                  </button>
                </div>
              )}

              <div className="flex-1 overflow-y-auto overflow-x-hidden p-5 space-y-4 min-w-0">
                <fieldset disabled={readOnly} className="space-y-4 min-w-0 w-full max-w-full">
                  <LgSectionForm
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
                    stateFocusTarget={
                      activeDef.id === "states" ? stateFocusTarget : null
                    }
                    onChangePage={applyPageChange}
                    onSectionRemoved={() => setActiveSectionId(null)}
                  />
                </fieldset>
              </div>

              <div className="px-5 py-3 border-t border-[#E5E8DA] bg-[#FAFAF0] flex items-center justify-between gap-2">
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
                <BookmarkPlus className="w-5 h-5 text-[#046D2A]" />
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
            <p className="text-xs text-[#535862]">
              Saves all sections, styles, custom blocks, and footnotes on{" "}
              <strong>{page.title}</strong> so you can import it via{" "}
              <strong>+ Add Page → Saved Page Templates</strong> on any report.
            </p>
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
                <TextInput
                  value={pageTplName}
                  onChange={setPageTplName}
                  placeholder="e.g. Regional Insight Layout"
                />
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
                <TextInput
                  value={pageTplDesc}
                  onChange={setPageTplDesc}
                  placeholder="Brief note for your team..."
                />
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
                className="px-5 py-2 rounded-full bg-[#046D2A] hover:bg-[#035822] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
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
                <History className="w-5 h-5 text-[#046D2A]" />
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
                  No previous revisions yet. Revisions are recorded automatically each
                  time you save changes.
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
            ? `This will replace the current chapter content with the snapshot saved on ${new Date(restoreConfirmRev.createdAt).toLocaleString()} (your current live version will also be backed up in history).`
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
