"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Plus,
  Search,
  Table2,
  Trash2,
  Upload,
} from "lucide-react";
import { FriendlyImagePicker } from "@/components/admin/LgVisualPickers";
import { LgElementsListEditor } from "@/components/admin/LgCustomSectionEditor";
import { CsvTableImportModal } from "@/components/admin/CsvTableImportModal";
import { LgStateTableSpreadsheetModal } from "@/components/admin/LgStateTableSpreadsheetModal";
import type { StateEditorFocusTarget } from "@/components/cms/VisualEditContext";
import { toCsvText, triggerCsvDownload } from "@/lib/csvHelpers";
import {
  getLgNationalKpiCards,
  getLgNationalMetrics,
  getLgStateOrder,
  getLgTabExtras,
  getLgTabHiddenBlocks,
  type LgNationalKpiCard,
} from "@/lib/lgStateTerritoryHelpers";
import type { LgSectionElement } from "@/lib/lgCustomBlocks";
import type { CmsChapterPage } from "@/lib/cmsApi";

type JsonObj = Record<string, unknown>;
type SubTab = "order" | "national" | "state" | "compare";

const RATINGS = ["-", "S", "R", "NS"] as const;
const BADGE_RATINGS = ["S", "R", "NS"] as const;

function cycleFullRating(cur: string): string {
  const up = cur.toUpperCase();
  const idx = RATINGS.indexOf(up as (typeof RATINGS)[number]);
  return RATINGS[(idx + 1) % RATINGS.length];
}

function cycleBadgeRating(cur: string): string {
  const up = cur.toUpperCase();
  const idx = BADGE_RATINGS.indexOf(up as (typeof BADGE_RATINGS)[number]);
  return BADGE_RATINGS[(idx + 1) % BADGE_RATINGS.length];
}

function ratingBadgeClass(val: string): string {
  switch (val.toUpperCase()) {
    case "S":
      return "bg-[#9A3412] text-white border-[#9A3412]";
    case "R":
      return "bg-[#EAB308] text-[#1B240E] border-[#CA8A04]";
    case "NS":
      return "bg-[#8AC900] text-[#1B240E] border-[#77A60D]";
    default:
      return "bg-[#F7F8F0] text-[#667085] border-[#E5E8DA] hover:bg-[#F0F5DF]";
  }
}

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function num(v: unknown, fallback = 0): number {
  return typeof v === "number" ? v : fallback;
}

function arr<T = JsonObj>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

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
      className="w-full px-3 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs sm:text-sm text-[#252D02] focus:outline-none focus:ring-2 focus:ring-[#8AC900]"
    />
  );
}

function TextArea({
  value,
  onChange,
  rows = 2,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <textarea
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs sm:text-sm text-[#252D02] focus:outline-none focus:ring-2 focus:ring-[#8AC900]"
    />
  );
}

function EditorAccordion({
  title,
  badge,
  open,
  onToggle,
  children,
}: {
  title: string;
  badge?: string | number;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[#E5E8DA] bg-white overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#F7F8F0] hover:bg-[#F0F5DF] text-left cursor-pointer transition-colors"
      >
        <span className="flex items-center gap-2 text-xs font-extrabold text-[#252D02]">
          {open ? (
            <ChevronDown className="w-4 h-4 text-[#598303] shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[#598303] shrink-0" />
          )}
          <span>{title}</span>
        </span>
        {badge !== undefined && (
          <span className="px-2 py-0.5 rounded-full bg-white border border-[#E5E8DA] text-[10px] font-bold text-[#535862] shrink-0">
            {badge}
          </span>
        )}
      </button>
      {open && <div className="p-3.5 space-y-3 border-t border-[#E5E8DA]">{children}</div>}
    </div>
  );
}

function TabVisibilityBar({
  blocks,
  hiddenBlocks,
  onToggle,
}: {
  blocks: Array<{ id: string; label: string }>;
  hiddenBlocks: string[];
  onToggle: (blockId: string) => void;
}) {
  return (
    <div className="p-3 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA] space-y-2">
      <span className="block text-[11px] font-bold uppercase text-[#535862]">
        Show / Hide Existing Sections in This Tab
      </span>
      <div className="flex flex-wrap gap-1.5">
        {blocks.map((b) => {
          const isHidden = hiddenBlocks.includes(b.id);
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onToggle(b.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-colors ${
                isHidden
                  ? "bg-white text-[#535862] border-red-200 hover:bg-red-50"
                  : "bg-[#F0F5DF] text-[#252D02] border-[#8AC900]"
              }`}
              title={isHidden ? `Click to show ${b.label}` : `Click to hide ${b.label}`}
            >
              {isHidden ? (
                <EyeOff className="w-3 h-3 text-red-500" />
              ) : (
                <Eye className="w-3 h-3 text-[#046D2A]" />
              )}
              <span>{b.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StringListField({
  label,
  items,
  addLabel,
  onChange,
}: {
  label: string;
  items: string[];
  addLabel: string;
  onChange: (next: string[]) => void;
}) {
  const move = (idx: number, dir: -1 | 1) => {
    const t = idx + dir;
    if (t < 0 || t >= items.length) return;
    const copy = [...items];
    const [mv] = copy.splice(idx, 1);
    copy.splice(t, 0, mv);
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
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
        >
          <Plus className="w-3 h-3" /> {addLabel}
        </button>
      </div>
      {items.map((it, idx) => (
        <div key={idx} className="flex items-center gap-1.5">
          <TextInput
            value={it}
            onChange={(v) => {
              const copy = [...items];
              copy[idx] = v;
              onChange(copy);
            }}
          />
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => move(idx, -1)}
            className="p-1.5 rounded border border-[#E5E8DA] bg-white text-[#252D02] disabled:opacity-30 cursor-pointer shrink-0"
          >
            <ArrowUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={idx === items.length - 1}
            onClick={() => move(idx, 1)}
            className="p-1.5 rounded border border-[#E5E8DA] bg-white text-[#252D02] disabled:opacity-30 cursor-pointer shrink-0"
          >
            <ArrowDown className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => onChange(items.filter((_, i) => i !== idx))}
            className="p-1.5 rounded border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function LgStateTerritoryEditor({
  content,
  pages,
  advancedMode,
  focusTarget,
  onChangeContent,
}: {
  content: JsonObj;
  pages: CmsChapterPage[];
  advancedMode: boolean;
  focusTarget?: StateEditorFocusTarget | null;
  onChangeContent: (nextContent: JsonObj) => void;
}) {
  const [subTab, setSubTab] = useState<SubTab>("state");
  const [openSection, setOpenSection] = useState<string>("overview");
  const [spreadsheetMode, setSpreadsheetMode] = useState<
    null | "national" | "osl" | "compare"
  >(null);
  const [newStateCode, setNewStateCode] = useState("");
  const [newStateName, setNewStateName] = useState("");
  const [natSearch, setNatSearch] = useState("");
  const [cmpSearch, setCmpSearch] = useState("");
  const [oslSearch, setOslSearch] = useState("");
  const [csvModalTarget, setCsvModalTarget] = useState<
    null | "national" | "osl" | "compare"
  >(null);

  useEffect(() => {
    if (!focusTarget) return;
    setSubTab(focusTarget.subTab);
    if (focusTarget.stateCode) {
      setActiveStateCode(focusTarget.stateCode);
    }
    if (focusTarget.section) {
      setOpenSection(focusTarget.section);
    } else {
      setOpenSection(
        focusTarget.subTab === "national"
          ? "kpis"
          : focusTarget.subTab === "compare"
            ? "charts"
            : "overview"
      );
    }
    if (focusTarget.openSpreadsheet) {
      setSpreadsheetMode(focusTarget.openSpreadsheet);
    }
  }, [focusTarget]);

  const toggleSection = (sec: string) => {
    setOpenSection((prev) => (prev === sec ? "" : sec));
  };

  const normalizeRating = (raw?: string): string => {
    const up = (raw || "").trim().toUpperCase();
    return up === "S" || up === "R" || up === "NS" ? up : "-";
  };

  const handleExportNationalCsv = () => {
    const header = ["Occupation", "AUS", ...stateOrder];
    const rows = nationalOccs.map((r) => [
      str(r.name),
      str(r.aus, "-"),
      ...stateOrder.map((c) => str(r[c.toLowerCase()], "-")),
    ]);
    triggerCsvDownload("lg-national-shortage-table.csv", toCsvText([header, ...rows]));
  };

  const handleExportOslCsv = () => {
    const oslRows = arr<JsonObj>(activeState.oslTable);
    const header = ["Occupation", "State Rating", "National Rating"];
    const rows = oslRows.map((r) => [
      str(r.occupation),
      str(r.stateShortage, "-"),
      str(r.nationalShortage, "-"),
    ]);
    triggerCsvDownload(
      `lg-${activeCode.toLowerCase()}-osl-table.csv`,
      toCsvText([header, ...rows])
    );
  };

  const handleExportCompareCsv = () => {
    const header = ["Occupation", "AUS", ...stateOrder];
    const rows = compareOccs.map((r) => [
      str(r.name),
      str(r.aus, "-"),
      ...stateOrder.map((c) => {
        const cell = r[c.toLowerCase()];
        if (cell && typeof cell === "object" && !Array.isArray(cell)) {
          const obj = cell as JsonObj;
          return `${str(obj.val, "-")}:${str(obj.type, "S")}`;
        }
        return str(cell, "-");
      }),
    ]);
    triggerCsvDownload("lg-compare-table.csv", toCsvText([header, ...rows]));
  };

  const stateOrder = getLgStateOrder(content);
  const [activeStateCode, setActiveStateCode] = useState(
    () => stateOrder[0] || "NSW"
  );

  const statesMap = (content.statesData || {}) as Record<string, JsonObj>;
  const councilSources = (content.councilSources || {}) as Record<string, JsonObj>;
  const metrics = getLgNationalMetrics(content);
  const kpiCards = getLgNationalKpiCards(content);
  const nationalOccs = arr<JsonObj>(content.nationalOccupations);
  const compareOccs = arr<JsonObj>(content.compareOccupations);

  const activeCode = stateOrder.includes(activeStateCode)
    ? activeStateCode
    : stateOrder[0] || "NSW";
  const activeState = (statesMap[activeCode] || { code: activeCode }) as JsonObj;
  const activeCouncil = (councilSources[activeCode] || {}) as JsonObj;

  const patch = (nextP: JsonObj) => onChangeContent({ ...content, ...nextP });

  const patchMetric = (key: string, val: unknown) => {
    const prevM =
      content.nationalMetrics && typeof content.nationalMetrics === "object"
        ? (content.nationalMetrics as JsonObj)
        : {};
    patch({ nationalMetrics: { ...prevM, [key]: val } });
  };

  const toggleTabHidden = (tabKey: string, blockId: string) => {
    const allMap =
      content.tabHiddenBlocks && typeof content.tabHiddenBlocks === "object"
        ? ({ ...(content.tabHiddenBlocks as Record<string, string[]>) } as Record<
            string,
            string[]
          >)
        : {};
    const cur = getLgTabHiddenBlocks(content, tabKey);
    const next = cur.includes(blockId)
      ? cur.filter((x) => x !== blockId)
      : [...cur, blockId];
    if (next.length === 0) delete allMap[tabKey];
    else allMap[tabKey] = next;
    const nextContent = { ...content };
    if (Object.keys(allMap).length === 0) delete nextContent.tabHiddenBlocks;
    else nextContent.tabHiddenBlocks = allMap;
    onChangeContent(nextContent);
  };

  const updateTabExtras = (tabKey: string, nextEls: LgSectionElement[]) => {
    const allMap =
      content.tabExtras && typeof content.tabExtras === "object"
        ? ({ ...(content.tabExtras as Record<string, LgSectionElement[]>) } as Record<
            string,
            LgSectionElement[]
          >)
        : {};
    if (nextEls.length === 0) delete allMap[tabKey];
    else allMap[tabKey] = nextEls;
    const nextContent = { ...content };
    if (Object.keys(allMap).length === 0) delete nextContent.tabExtras;
    else nextContent.tabExtras = allMap;
    onChangeContent(nextContent);
  };

  const moveStateOrder = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= stateOrder.length) return;
    const copy = [...stateOrder];
    const [mv] = copy.splice(idx, 1);
    copy.splice(target, 0, mv);
    patch({ stateOrder: copy });
  };

  const handleAddState = (codeInput: string, nameInput: string) => {
    const code = codeInput.trim().toUpperCase();
    if (!code) return;
    const nextOrder = stateOrder.includes(code)
      ? stateOrder
      : [...stateOrder, code];
    const nextStates = {
      ...statesMap,
      [code]: statesMap[code] || {
        code,
        name: nameInput.trim() || code,
        employees: "0",
        councils: 0,
        topShortages: [],
        oslTable: [],
        lgSpecificShortages: [],
      },
    };
    patch({ stateOrder: nextOrder, statesData: nextStates });
    setActiveStateCode(code);
    setNewStateCode("");
    setNewStateName("");
  };

  const handleRemoveState = (code: string) => {
    if (stateOrder.length <= 1) return;
    const nextOrder = stateOrder.filter((c) => c !== code);
    const nextStates = { ...statesMap };
    delete nextStates[code];
    patch({ stateOrder: nextOrder, statesData: nextStates });
    if (activeCode === code) {
      setActiveStateCode(nextOrder[0] || "NSW");
    }
  };

  return (
    <div className="space-y-4">
      {/* Sub-Tabs for State & Territory Workspace */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA]">
        {(
          [
            ["state", "State Tabs"],
            ["national", "National Tab"],
            ["compare", "Compare Tab"],
            ["order", "States & Order"],
          ] as const
        ).map(([k, lbl]) => {
          const active = subTab === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => {
                setSubTab(k);
                setOpenSection(
                  k === "national" ? "kpis" : k === "compare" ? "charts" : "overview"
                );
              }}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${
                active
                  ? "bg-[#046D2A] text-white"
                  : "bg-white text-[#535862] hover:bg-[#F0F5DF] hover:text-[#252D02]"
              }`}
            >
              {lbl}
            </button>
          );
        })}
      </div>

      {/* ── 1. STATES & ORDER TAB ── */}
      {subTab === "order" && (
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA] space-y-2.5">
            <FLabel>Selector Heading</FLabel>
            <TextInput
              value={metrics.selectorHeading}
              onChange={(v) => patchMetric("selectorHeading", v)}
            />
          </div>

          <div className="space-y-2">
            <FLabel>
              Jurisdiction Tab &amp; Table Column Order ({stateOrder.length})
            </FLabel>
            <p className="text-[11px] text-[#535862]">
              Reordering here updates the State Selector pills, National table
              columns, Compare table columns, and chart ordering.
            </p>
            <div className="space-y-1.5">
              {stateOrder.map((code, idx) => {
                const stName = str(statesMap[code]?.name, code);
                return (
                  <div
                    key={code}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-[#E5E8DA]"
                  >
                    <div className="min-w-0">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-[#F0F5DF] text-[#046D2A] text-[11px] font-extrabold mr-2">
                        {code}
                      </span>
                      <span className="text-xs font-bold text-[#252D02]">
                        {stName}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveStateOrder(idx, -1)}
                        className="p-1 rounded border border-[#E5E8DA] bg-white text-[#252D02] disabled:opacity-30 cursor-pointer"
                        title="Move earlier"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === stateOrder.length - 1}
                        onClick={() => moveStateOrder(idx, 1)}
                        className="p-1 rounded border border-[#E5E8DA] bg-white text-[#252D02] disabled:opacity-30 cursor-pointer"
                        title="Move later"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      {stateOrder.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveState(code)}
                          className="p-1 rounded border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                          title={`Remove ${code}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <FLabel>Add State or Territory</FLabel>
              {!stateOrder.includes("ACT") && (
                <button
                  type="button"
                  onClick={() =>
                    handleAddState("ACT", "Australian Capital Territory")
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-[11px] font-bold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Quick Add ACT
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <TextInput
                value={newStateCode}
                onChange={setNewStateCode}
                placeholder="Code (e.g. ACT)"
              />
              <div className="col-span-2">
                <TextInput
                  value={newStateName}
                  onChange={setNewStateName}
                  placeholder="Full Name (e.g. Australian Capital Territory)"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={!newStateCode.trim()}
              onClick={() => handleAddState(newStateCode, newStateName)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#046D2A] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Jurisdiction
            </button>
          </div>
        </div>
      )}

      {/* ── 2. NATIONAL TAB ── */}
      {subTab === "national" && (
        <div className="space-y-3">
          <EditorAccordion
            title="National KPI Cards"
            badge={kpiCards.length}
            open={openSection === "kpis"}
            onToggle={() => toggleSection("kpis")}
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <FLabel>National KPI Cards ({kpiCards.length})</FLabel>
              <button
                type="button"
                onClick={() =>
                  patch({
                    nationalKpiCards: [
                      ...kpiCards,
                      {
                        id: `kpi-${Date.now()}`,
                        value: "0",
                        suffix: "%",
                        label: "New national indicator",
                        sourceText: "Source:",
                        sourceLinkText: "",
                        sourceUrl: "",
                      } satisfies LgNationalKpiCard,
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add KPI Card
              </button>
            </div>
            {kpiCards.map((card, idx) => {
              const updateKpi = (patchCard: Partial<LgNationalKpiCard>) => {
                const next = [...kpiCards];
                next[idx] = { ...card, ...patchCard };
                patch({ nationalKpiCards: next });
              };
              return (
                <div
                  key={card.id || idx}
                  className="p-3 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-[#598303]">
                      KPI Card #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        patch({
                          nationalKpiCards: kpiCards.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1 rounded bg-white border border-red-200 text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <FLabel>Primary Number</FLabel>
                      <TextInput
                        value={card.value}
                        onChange={(v) => updateKpi({ value: v })}
                      />
                    </div>
                    <div>
                      <FLabel>Suffix</FLabel>
                      <TextInput
                        value={card.suffix || ""}
                        onChange={(v) => updateKpi({ suffix: v })}
                        placeholder="% Female"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <FLabel>Secondary Value (optional)</FLabel>
                      <TextInput
                        value={card.secondaryValue || ""}
                        onChange={(v) => updateKpi({ secondaryValue: v })}
                        placeholder="50.9"
                      />
                    </div>
                    <div>
                      <FLabel>Secondary Suffix</FLabel>
                      <TextInput
                        value={card.secondarySuffix || ""}
                        onChange={(v) => updateKpi({ secondarySuffix: v })}
                        placeholder="% Male"
                      />
                    </div>
                  </div>
                  <div>
                    <FLabel>Description Label</FLabel>
                    <TextInput
                      value={card.label}
                      onChange={(v) => updateKpi({ label: v })}
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <FLabel>Footnote #</FLabel>
                      <TextInput
                        value={card.footnoteNum || ""}
                        onChange={(v) => updateKpi({ footnoteNum: v })}
                        placeholder="25"
                      />
                    </div>
                    <div className="col-span-3">
                      <FLabel>Source Link Text</FLabel>
                      <TextInput
                        value={card.sourceLinkText || ""}
                        onChange={(v) => updateKpi({ sourceLinkText: v })}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <FLabel>Source Prefix</FLabel>
                      <TextInput
                        value={card.sourceText || ""}
                        onChange={(v) => updateKpi({ sourceText: v })}
                        placeholder="ABS,"
                      />
                    </div>
                    <div>
                      <FLabel>Source URL</FLabel>
                      <TextInput
                        value={card.sourceUrl || ""}
                        onChange={(v) => updateKpi({ sourceUrl: v })}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
            </div>
          </EditorAccordion>

          <EditorAccordion
            title="Map & Table Copy"
            open={openSection === "map"}
            onToggle={() => toggleSection("map")}
          >
            <div className="space-y-2.5">
            <div>
              <FLabel>National Map Card Heading</FLabel>
              <TextInput
                value={metrics.nationalMapTitle}
                onChange={(v) => patchMetric("nationalMapTitle", v)}
              />
            </div>
            <div>
              <FLabel>Map Footer Source Note</FLabel>
              <TextArea
                rows={2}
                value={metrics.nationalMapNote}
                onChange={(v) => patchMetric("nationalMapNote", v)}
              />
            </div>
            <div>
              <FLabel>State Employees Card Source Citation</FLabel>
              <TextInput
                value={metrics.stateEmployeesSource}
                onChange={(v) => patchMetric("stateEmployeesSource", v)}
              />
            </div>
            <div>
              <FLabel>Shortage Matrix Heading</FLabel>
              <TextInput
                value={metrics.nationalTableTitle}
                onChange={(v) => patchMetric("nationalTableTitle", v)}
              />
            </div>
            <div>
              <FLabel>Shortage Matrix Intro</FLabel>
              <TextArea
                rows={2}
                value={metrics.nationalTableDescription}
                onChange={(v) => patchMetric("nationalTableDescription", v)}
              />
            </div>
            <div>
              <FLabel>Shortage Matrix Footer Note</FLabel>
              <TextInput
                value={metrics.nationalTableSource}
                onChange={(v) => patchMetric("nationalTableSource", v)}
              />
            </div>
            </div>
          </EditorAccordion>

          <EditorAccordion
            title="National Shortage Table"
            badge={`${nationalOccs.length} rows`}
            open={openSection === "table"}
            onToggle={() => toggleSection("table")}
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSpreadsheetMode("national")}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#046D2A] hover:bg-[#035822] text-white text-[11px] font-bold cursor-pointer"
                >
                  <Table2 className="w-3.5 h-3.5" /> Edit Full-Screen
                </button>
                <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleExportNationalCsv}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-[#252D02] text-[11px] font-bold cursor-pointer"
                >
                  <Download className="w-3 h-3" /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => setCsvModalTarget("national")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#B2DB79] bg-white hover:bg-[#F0F5DF] text-[#046D2A] text-[11px] font-bold cursor-pointer"
                >
                  <Upload className="w-3 h-3" /> Import CSV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const row: JsonObj = {
                      name: "New Occupation",
                      lgSpecific: "",
                      aus: "-",
                    };
                    stateOrder.forEach((c) => {
                      row[c.toLowerCase()] = "-";
                    });
                    patch({ nationalOccupations: [row, ...nationalOccs] });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Row
                </button>
              </div>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#535862] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={natSearch}
                onChange={(e) => setNatSearch(e.target.value)}
                placeholder="Filter occupation rows..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs text-[#252D02]"
              />
            </div>
            <p className="text-[11px] text-[#535862]">
              Click any rating badge to cycle <strong>- / S / R / NS</strong>.
            </p>
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {nationalOccs
                .map((row, idx) => ({ row, idx }))
                .filter(({ row }) =>
                  str(row.name).toLowerCase().includes(natSearch.toLowerCase())
                )
                .map(({ row, idx }) => {
                  const updateRow = (nextR: JsonObj) => {
                    const copy = [...nationalOccs];
                    copy[idx] = nextR;
                    patch({ nationalOccupations: copy });
                  };
                  return (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-white border border-[#E5E8DA] space-y-2"
                    >
                      <div className="flex items-center gap-1.5">
                        <TextInput
                          value={str(row.name)}
                          onChange={(v) => updateRow({ ...row, name: v })}
                          placeholder="Occupation Name"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            patch({
                              nationalOccupations: nationalOccs.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="p-1.5 rounded bg-white border border-red-200 text-red-600 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <TextInput
                        value={str(row.lgSpecific)}
                        onChange={(v) => updateRow({ ...row, lgSpecific: v })}
                        placeholder="Optional LG-specific note (e.g. LG-specific in WA)"
                      />
                      <div className="grid grid-cols-4 gap-2 items-end">
                        {["aus", ...stateOrder.map((c) => c.toLowerCase())].map(
                          (colKey) => {
                            const val = str(row[colKey], "-");
                            return (
                              <div key={colKey} className="space-y-1">
                                <span className="block text-[10px] font-bold uppercase text-[#535862] leading-none whitespace-nowrap">
                                  {colKey}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateRow({
                                      ...row,
                                      [colKey]: cycleFullRating(val),
                                    })
                                  }
                                  className={`w-full h-7 px-1.5 rounded border text-xs font-extrabold cursor-pointer transition-colors ${ratingBadgeClass(
                                    val
                                  )}`}
                                  title={`${colKey.toUpperCase()}: click to cycle rating`}
                                >
                                  {val}
                                </button>
                              </div>
                            );
                          }
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
            </div>
          </EditorAccordion>

          <EditorAccordion
            title="Visibility & Extra Elements"
            badge={getLgTabExtras(content, "NATIONAL").length || undefined}
            open={openSection === "extras"}
            onToggle={() => toggleSection("extras")}
          >
            <TabVisibilityBar
              blocks={[
                { id: "kpi_cards", label: "3 National KPI Cards" },
                { id: "map_card", label: "National Map Card" },
                { id: "shortage_table", label: "National Shortage Table" },
              ]}
              hiddenBlocks={getLgTabHiddenBlocks(content, "NATIONAL")}
              onToggle={(id) => toggleTabHidden("NATIONAL", id)}
            />
            <LgElementsListEditor
              elements={getLgTabExtras(content, "NATIONAL")}
              pages={pages}
              advancedMode={advancedMode}
              emptyMessage="Add extra headings, charts, stat cards, or notes below the National dashboard."
              onChange={(nextEls) => updateTabExtras("NATIONAL", nextEls)}
            />
          </EditorAccordion>
        </div>
      )}

      {/* ── 3. STATE TABS ── */}
      {subTab === "state" && (
        <div className="space-y-3">
          <div>
            <FLabel>Select State or Territory Tab to Edit</FLabel>
            <div className="flex flex-wrap gap-1.5">
              {stateOrder.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setActiveStateCode(code)}
                  className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                    activeCode === code
                      ? "bg-[#8AC900] text-[#252D02] border-[#8AC900]"
                      : "bg-white text-[#416102] border-[#E5E8DA] hover:border-[#8AC900]"
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          <EditorAccordion
            title={`${activeCode} Overview, Map & KPIs`}
            open={openSection === "overview"}
            onToggle={() => toggleSection("overview")}
          >
            <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <FLabel>Jurisdiction Name</FLabel>
                <TextInput
                  value={str(activeState.name)}
                  onChange={(v) =>
                    patch({
                      statesData: {
                        ...statesMap,
                        [activeCode]: { ...activeState, code: activeCode, name: v },
                      },
                    })
                  }
                />
              </div>
              <div>
                <FLabel>Header Badge Label</FLabel>
                <TextInput
                  value={metrics.stateBadgeLabel}
                  onChange={(v) => patchMetric("stateBadgeLabel", v)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <FLabel>Employees</FLabel>
                <TextInput
                  value={String(activeState.employees ?? "")}
                  onChange={(v) =>
                    patch({
                      statesData: {
                        ...statesMap,
                        [activeCode]: {
                          ...activeState,
                          code: activeCode,
                          employees: v,
                        },
                      },
                    })
                  }
                />
              </div>
              <div>
                <FLabel>Councils Count</FLabel>
                <TextInput
                  value={String(activeState.councils ?? "")}
                  onChange={(v) =>
                    patch({
                      statesData: {
                        ...statesMap,
                        [activeCode]: {
                          ...activeState,
                          code: activeCode,
                          councils: Number(v) || 0,
                        },
                      },
                    })
                  }
                />
              </div>
            </div>

            <FriendlyImagePicker
              label="Inset Country Locator Map Image (optional)"
              value={str(
                activeState.countryMapImage,
                `/images/reports/state-territory/${activeCode.toLowerCase()}-country.png`
              )}
              advancedMode={advancedMode}
              onChange={(url) =>
                patch({
                  statesData: {
                    ...statesMap,
                    [activeCode]: {
                      ...activeState,
                      code: activeCode,
                      countryMapImage: url,
                    },
                  },
                })
              }
            />

            <div>
              <FLabel>Zoomed Map Caption</FLabel>
              <TextInput
                value={metrics.zoomedMapNote}
                onChange={(v) => patchMetric("zoomedMapNote", v)}
              />
            </div>

            {/* Council Source */}
            <div className="p-2.5 rounded-lg bg-white border border-[#E5E8DA] space-y-2">
              <FLabel>{activeCode} Councils Source Citation</FLabel>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <FLabel>Footnote #</FLabel>
                  <TextInput
                    value={String(activeCouncil.footnote ?? "")}
                    onChange={(v) =>
                      patch({
                        councilSources: {
                          ...councilSources,
                          [activeCode]: {
                            ...activeCouncil,
                            footnote: Number(v) || v,
                          },
                        },
                      })
                    }
                  />
                </div>
                <div className="col-span-3">
                  <FLabel>Link Title Inside Citation</FLabel>
                  <TextInput
                    value={str(activeCouncil.title)}
                    onChange={(v) =>
                      patch({
                        councilSources: {
                          ...councilSources,
                          [activeCode]: { ...activeCouncil, title: v },
                        },
                      })
                    }
                  />
                </div>
              </div>
              <TextArea
                rows={2}
                value={str(activeCouncil.citation)}
                onChange={(v) =>
                  patch({
                    councilSources: {
                      ...councilSources,
                      [activeCode]: { ...activeCouncil, citation: v },
                    },
                  })
                }
                placeholder="Full citation sentence"
              />
              <TextInput
                value={str(activeCouncil.href)}
                onChange={(v) =>
                  patch({
                    councilSources: {
                      ...councilSources,
                      [activeCode]: { ...activeCouncil, href: v },
                    },
                  })
                }
                placeholder="https://..."
              />
            </div>
            </div>
          </EditorAccordion>

          <EditorAccordion
            title="Top Shortages & LG-Specific Lists"
            badge={
              arr<string>(activeState.topShortages).length +
              arr<string>(activeState.lgSpecificShortages).length
            }
            open={openSection === "shortages"}
            onToggle={() => toggleSection("shortages")}
          >
            <div className="space-y-3">
              {/* Section 1 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <FLabel>Section 1 Heading</FLabel>
                <TextInput
                  value={metrics.section1Title}
                  onChange={(v) => patchMetric("section1Title", v)}
                />
              </div>
              <div>
                <FLabel>Section 1 Box Title</FLabel>
                <TextInput
                  value={metrics.section1BoxTitle}
                  onChange={(v) => patchMetric("section1BoxTitle", v)}
                />
              </div>
            </div>
            <StringListField
              label={`${activeCode} Top Occupational Shortages`}
              items={arr<string>(activeState.topShortages)}
              addLabel="Add Occupation"
              onChange={(nextList) =>
                patch({
                  statesData: {
                    ...statesMap,
                    [activeCode]: {
                      ...activeState,
                      code: activeCode,
                      topShortages: nextList,
                    },
                  },
                })
              }
            />

              {/* Section 3 (LG Specific Shortages) */}
              <div className="pt-2 border-t border-[#E5E8DA] space-y-2">
                <FLabel>Section 3 Heading</FLabel>
                <TextInput
                  value={metrics.section3Title}
                  onChange={(v) => patchMetric("section3Title", v)}
                />
                <StringListField
                  label={`${activeCode} LG Specific Shortages`}
                  items={arr<string>(activeState.lgSpecificShortages)}
                  addLabel="Add Shortage"
                  onChange={(nextList) =>
                    patch({
                      statesData: {
                        ...statesMap,
                        [activeCode]: {
                          ...activeState,
                          code: activeCode,
                          lgSpecificShortages: nextList,
                        },
                      },
                    })
                  }
                />
              </div>
            </div>
          </EditorAccordion>

          <EditorAccordion
            title={`${activeCode} OSL Validation Table`}
            badge={`${arr<JsonObj>(activeState.oslTable).length} rows`}
            open={openSection === "table"}
            onToggle={() => toggleSection("table")}
          >
            {/* Section 2: OSL Validation Table */}
            <div className="space-y-2">
              <FLabel>Section 2 Heading</FLabel>
              <TextInput
                value={metrics.section2Title}
                onChange={(v) => patchMetric("section2Title", v)}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSpreadsheetMode("osl")}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#046D2A] hover:bg-[#035822] text-white text-[11px] font-bold cursor-pointer"
                >
                  <Table2 className="w-3.5 h-3.5" /> Edit Full-Screen
                </button>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleExportOslCsv}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-[#252D02] text-[11px] font-bold cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => setCsvModalTarget("osl")}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#B2DB79] bg-white hover:bg-[#F0F5DF] text-[#046D2A] text-[11px] font-bold cursor-pointer"
                  >
                    <Upload className="w-3 h-3" /> Import CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const prevOsl = arr<JsonObj>(activeState.oslTable);
                      patch({
                        statesData: {
                          ...statesMap,
                          [activeCode]: {
                            ...activeState,
                            code: activeCode,
                            oslTable: [
                              ...prevOsl,
                              {
                                occupation: "New Occupation",
                                stateShortage: "S",
                                nationalShortage: "NS",
                              },
                            ],
                          },
                        },
                      });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add OSL Row
                  </button>
                </div>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#535862] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={oslSearch}
                  onChange={(e) => setOslSearch(e.target.value)}
                  placeholder={`Filter ${activeCode} OSL rows...`}
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs text-[#252D02]"
                />
              </div>
              <p className="text-[11px] text-[#535862]">
                Click any rating badge to cycle <strong>- / S / R / NS</strong>.
              </p>
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {arr<JsonObj>(activeState.oslTable)
                  .map((row, idx) => ({ row, idx }))
                  .filter(({ row }) =>
                    str(row.occupation)
                      .toLowerCase()
                      .includes(oslSearch.toLowerCase())
                  )
                  .map(({ row, idx }) => {
                    const oslList = arr<JsonObj>(activeState.oslTable);
                    const updateOsl = (nextRow: JsonObj) => {
                      const copy = [...oslList];
                      copy[idx] = nextRow;
                      patch({
                        statesData: {
                          ...statesMap,
                          [activeCode]: {
                            ...activeState,
                            code: activeCode,
                            oslTable: copy,
                          },
                        },
                      });
                    };
                    const stVal = str(row.stateShortage, "-");
                    const natVal = str(row.nationalShortage, "-");
                    return (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-white border border-[#E5E8DA] space-y-2"
                      >
                        <div className="flex items-center gap-1.5">
                          <TextInput
                            value={str(row.occupation)}
                            onChange={(v) =>
                              updateOsl({ ...row, occupation: v })
                            }
                            placeholder="Occupation"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              patch({
                                statesData: {
                                  ...statesMap,
                                  [activeCode]: {
                                    ...activeState,
                                    code: activeCode,
                                    oslTable: oslList.filter((_, i) => i !== idx),
                                  },
                                },
                              })
                            }
                            className="p-1.5 rounded bg-white border border-red-200 text-red-600 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2 items-end">
                          <div className="space-y-1">
                            <span className="block text-[10px] font-bold uppercase text-[#535862] leading-none whitespace-nowrap">
                              {activeCode} Rating
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateOsl({
                                  ...row,
                                  stateShortage: cycleFullRating(stVal),
                                })
                              }
                              className={`w-full h-7 px-2 rounded border text-xs font-extrabold cursor-pointer transition-colors ${ratingBadgeClass(
                                stVal
                              )}`}
                              title={`${activeCode}: click to cycle rating`}
                            >
                              {stVal}
                            </button>
                          </div>
                          <div className="space-y-1">
                            <span className="block text-[10px] font-bold uppercase text-[#535862] leading-none whitespace-nowrap">
                              National Rating
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateOsl({
                                  ...row,
                                  nationalShortage: cycleFullRating(natVal),
                                })
                              }
                              className={`w-full h-7 px-2 rounded border text-xs font-extrabold cursor-pointer transition-colors ${ratingBadgeClass(
                                natVal
                              )}`}
                              title="National: click to cycle rating"
                            >
                              {natVal}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </EditorAccordion>

          <EditorAccordion
            title={`${activeCode} Visibility & Extra Elements`}
            badge={getLgTabExtras(content, activeCode).length || undefined}
            open={openSection === "extras"}
            onToggle={() => toggleSection("extras")}
          >
            <TabVisibilityBar
              blocks={[
                { id: "map_card", label: "Zoomed Map Card" },
                { id: "state_kpis", label: "Employees & Councils" },
                { id: "skills_audit", label: "1. Skills Audit" },
                { id: "osl_table", label: "2. OSL Table" },
                { id: "lg_specific", label: "3. LG Specific" },
              ]}
              hiddenBlocks={getLgTabHiddenBlocks(content, activeCode)}
              onToggle={(id) => toggleTabHidden(activeCode, id)}
            />
            <LgElementsListEditor
              elements={getLgTabExtras(content, activeCode)}
              pages={pages}
              advancedMode={advancedMode}
              emptyMessage={`Add extra headings, charts, stat boxes, cards, or notes on the ${activeCode} tab.`}
              onChange={(nextEls) => updateTabExtras(activeCode, nextEls)}
            />
          </EditorAccordion>
        </div>
      )}

      {/* ── 4. COMPARE TAB ── */}
      {subTab === "compare" && (
        <div className="space-y-3">
          <EditorAccordion
            title="National Sidebar Card & Metrics"
            open={openSection === "overview"}
            onToggle={() => toggleSection("overview")}
          >
            <div className="space-y-2.5">
              <FLabel>Compare National Sidebar Card Metrics</FLabel>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <FLabel>National Employees</FLabel>
                <TextInput
                  value={metrics.compareNationalEmployees}
                  onChange={(v) => patchMetric("compareNationalEmployees", v)}
                />
              </div>
              <div>
                <FLabel>Employees Subtitle</FLabel>
                <TextInput
                  value={metrics.compareEmployeesLabel}
                  onChange={(v) => patchMetric("compareEmployeesLabel", v)}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <FLabel>Female %</FLabel>
                <TextInput
                  value={metrics.compareFemalePct}
                  onChange={(v) => patchMetric("compareFemalePct", v)}
                />
              </div>
              <div>
                <FLabel>Male %</FLabel>
                <TextInput
                  value={metrics.compareMalePct}
                  onChange={(v) => patchMetric("compareMalePct", v)}
                />
              </div>
              <div>
                <FLabel>First Nations %</FLabel>
                <TextInput
                  value={metrics.compareFirstNationsPct}
                  onChange={(v) => patchMetric("compareFirstNationsPct", v)}
                />
              </div>
            </div>
            <div>
              <FLabel>First Nations Badge Label</FLabel>
              <TextInput
                value={metrics.compareFirstNationsSuffix}
                onChange={(v) => patchMetric("compareFirstNationsSuffix", v)}
              />
            </div>
            <FriendlyImagePicker
              label="National Sidebar Icon"
              value={metrics.compareSidebarIcon}
              advancedMode={advancedMode}
              onChange={(url) => patchMetric("compareSidebarIcon", url)}
            />
            </div>
          </EditorAccordion>

          <EditorAccordion
            title="Employees & Councils Bar Charts"
            open={openSection === "charts"}
            onToggle={() => toggleSection("charts")}
          >
            <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <FLabel>Employees Chart Title</FLabel>
                <TextInput
                  value={metrics.employeesChartTitle}
                  onChange={(v) => patchMetric("employeesChartTitle", v)}
                />
              </div>
              <div>
                <FLabel>Employees Chart Order</FLabel>
                <select
                  value={metrics.employeesChartSort}
                  onChange={(e) =>
                    patchMetric("employeesChartSort", e.target.value)
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs text-[#252D02]"
                >
                  <option value="value">Highest to Lowest Value</option>
                  <option value="order">Match State Order</option>
                </select>
              </div>
            </div>
            <div>
              <FLabel>Employees Chart Source</FLabel>
              <TextInput
                value={metrics.employeesChartSource}
                onChange={(v) => patchMetric("employeesChartSource", v)}
              />
            </div>
            <div>
              <FLabel>Employees Chart Caption</FLabel>
              <TextInput
                value={metrics.employeesChartCaption}
                onChange={(v) => patchMetric("employeesChartCaption", v)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#E5E8DA]">
              <div>
                <FLabel>Councils Chart Title</FLabel>
                <TextInput
                  value={metrics.councilsChartTitle}
                  onChange={(v) => patchMetric("councilsChartTitle", v)}
                />
              </div>
              <div>
                <FLabel>Councils Chart Order</FLabel>
                <select
                  value={metrics.councilsChartSort}
                  onChange={(e) =>
                    patchMetric("councilsChartSort", e.target.value)
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs text-[#252D02]"
                >
                  <option value="value">Highest to Lowest Value</option>
                  <option value="order">Match State Order</option>
                </select>
              </div>
            </div>
            <div>
              <FLabel>Councils Chart Source</FLabel>
              <TextInput
                value={metrics.councilsChartSource}
                onChange={(v) => patchMetric("councilsChartSource", v)}
              />
            </div>
            <div>
              <FLabel>Councils Chart Caption</FLabel>
              <TextInput
                value={metrics.councilsChartCaption}
                onChange={(v) => patchMetric("councilsChartCaption", v)}
              />
            </div>
            </div>
          </EditorAccordion>

          <EditorAccordion
            title="Compare All States Table"
            badge={`${compareOccs.length} rows`}
            open={openSection === "table"}
            onToggle={() => toggleSection("table")}
          >
            {/* Compare Table Copy & Rows */}
            <div className="space-y-2.5">
              <div>
                <FLabel>Compare Table Heading</FLabel>
                <TextInput
                  value={metrics.compareTableTitle}
                  onChange={(v) => patchMetric("compareTableTitle", v)}
                />
              </div>
              <StringListField
                label="Compare Table Intro Paragraphs"
                items={metrics.compareTableParagraphs}
                addLabel="Add Paragraph"
                onChange={(nextP) => patchMetric("compareTableParagraphs", nextP)}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSpreadsheetMode("compare")}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#046D2A] hover:bg-[#035822] text-white text-[11px] font-bold cursor-pointer"
                >
                  <Table2 className="w-3.5 h-3.5" /> Edit Full-Screen
                </button>
                <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleExportCompareCsv}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-[#252D02] text-[11px] font-bold cursor-pointer"
                >
                  <Download className="w-3 h-3" /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => setCsvModalTarget("compare")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#B2DB79] bg-white hover:bg-[#F0F5DF] text-[#046D2A] text-[11px] font-bold cursor-pointer"
                >
                  <Upload className="w-3 h-3" /> Import CSV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const row: JsonObj = { name: "New Occupation", aus: "-" };
                    stateOrder.forEach((c) => {
                      row[c.toLowerCase()] = "-";
                    });
                    patch({ compareOccupations: [row, ...compareOccs] });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Row
                </button>
              </div>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#535862] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={cmpSearch}
                onChange={(e) => setCmpSearch(e.target.value)}
                placeholder="Filter compare table rows..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs text-[#252D02]"
              />
            </div>
            <p className="text-[11px] text-[#535862]">
              Type a rank # in any state to toggle its{" "}
              <strong>S / R / NS</strong> badge (click badge to cycle).
            </p>
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {compareOccs
                .map((row, idx) => ({ row, idx }))
                .filter(({ row }) =>
                  str(row.name).toLowerCase().includes(cmpSearch.toLowerCase())
                )
                .map(({ row, idx }) => {
                  const updateRow = (nextR: JsonObj) => {
                    const copy = [...compareOccs];
                    copy[idx] = nextR;
                    patch({ compareOccupations: copy });
                  };
                  return (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-white border border-[#E5E8DA] space-y-2"
                    >
                      <div className="flex items-center gap-1.5">
                        <TextInput
                          value={str(row.name)}
                          onChange={(v) => updateRow({ ...row, name: v })}
                          placeholder="Occupation Name"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            patch({
                              compareOccupations: compareOccs.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="p-1.5 rounded bg-white border border-red-200 text-red-600 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-2 items-end">
                        <div className="space-y-1">
                          <span className="block text-[10px] font-bold uppercase text-[#535862] leading-none whitespace-nowrap">
                            AUS
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateRow({
                                ...row,
                                aus: cycleFullRating(str(row.aus, "-")),
                              })
                            }
                            className={`w-full h-7 px-1.5 rounded border text-xs font-extrabold cursor-pointer transition-colors ${ratingBadgeClass(
                              str(row.aus, "-")
                            )}`}
                            title="Click to cycle AUS rating"
                          >
                            {str(row.aus, "-")}
                          </button>
                        </div>
                        {stateOrder.map((code) => {
                          const colKey = code.toLowerCase();
                          const rawCell = row[colKey];
                          const isObj =
                            rawCell &&
                            typeof rawCell === "object" &&
                            !Array.isArray(rawCell);
                          const rawVal = isObj
                            ? str((rawCell as JsonObj).val, "")
                            : str(rawCell, "");
                          const displayRank = rawVal === "-" ? "" : rawVal;
                          const cellType = isObj
                            ? str((rawCell as JsonObj).type, "S")
                            : "S";
                          return (
                            <div key={colKey} className="space-y-1 min-w-0">
                              <span className="block text-[10px] font-bold uppercase text-[#535862] leading-none whitespace-nowrap">
                                {code}
                              </span>
                              <div className="flex items-center gap-1 h-7">
                                <input
                                  type="text"
                                  value={displayRank}
                                  placeholder="-"
                                  onChange={(e) => {
                                    const v = e.target.value.trim();
                                    if (!v || v === "-") {
                                      updateRow({ ...row, [colKey]: "-" });
                                    } else {
                                      updateRow({
                                        ...row,
                                        [colKey]: { val: v, type: cellType },
                                      });
                                    }
                                  }}
                                  className="flex-1 min-w-0 w-full h-7 px-1 rounded border border-[#E5E8DA] bg-white text-xs text-center font-bold text-[#252D02] focus:outline-none focus:ring-2 focus:ring-[#8AC900]"
                                />
                                {displayRank !== "" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateRow({
                                        ...row,
                                        [colKey]: {
                                          val: displayRank,
                                          type: cycleBadgeRating(cellType),
                                        },
                                      })
                                    }
                                    className={`w-7 h-7 shrink-0 rounded border text-[10px] font-extrabold cursor-pointer transition-colors ${ratingBadgeClass(
                                      cellType
                                    )}`}
                                    title="Click to cycle S / R / NS badge"
                                  >
                                    {cellType}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>
            </div>
          </EditorAccordion>

          <EditorAccordion
            title="Compare Visibility & Extra Elements"
            badge={getLgTabExtras(content, "COMPARE").length || undefined}
            open={openSection === "extras"}
            onToggle={() => toggleSection("extras")}
          >
            <TabVisibilityBar
              blocks={[
                { id: "national_sidebar", label: "National Sidebar Card" },
                { id: "employees_chart", label: "Employees Bar Chart" },
                { id: "councils_chart", label: "Councils Bar Chart" },
                { id: "compare_table", label: "Compare Rankings Table" },
              ]}
              hiddenBlocks={getLgTabHiddenBlocks(content, "COMPARE")}
              onToggle={(id) => toggleTabHidden("COMPARE", id)}
            />
            <LgElementsListEditor
              elements={getLgTabExtras(content, "COMPARE")}
              pages={pages}
              advancedMode={advancedMode}
              emptyMessage="Add extra headings, charts, stat cards, or notes at the bottom of Compare All States."
              onChange={(nextEls) => updateTabExtras("COMPARE", nextEls)}
            />
          </EditorAccordion>
        </div>
      )}

      <LgStateTableSpreadsheetModal
        mode={spreadsheetMode}
        stateOrder={stateOrder}
        activeStateCode={activeCode}
        nationalRows={nationalOccs}
        oslRows={arr<JsonObj>(activeState.oslTable)}
        compareRows={compareOccs}
        onChangeNational={(rows) => patch({ nationalOccupations: rows })}
        onChangeOsl={(rows) =>
          patch({
            statesData: {
              ...statesMap,
              [activeCode]: {
                ...activeState,
                code: activeCode,
                oslTable: rows,
              },
            },
          })
        }
        onChangeCompare={(rows) => patch({ compareOccupations: rows })}
        onExportCsv={() => {
          if (spreadsheetMode === "national") handleExportNationalCsv();
          else if (spreadsheetMode === "osl") handleExportOslCsv();
          else if (spreadsheetMode === "compare") handleExportCompareCsv();
        }}
        onOpenImportCsv={() => {
          if (spreadsheetMode) setCsvModalTarget(spreadsheetMode);
        }}
        onClose={() => setSpreadsheetMode(null)}
      />

      <CsvTableImportModal
        open={csvModalTarget !== null}
        title={
          csvModalTarget === "national"
            ? "Import National Shortage Table CSV"
            : csvModalTarget === "osl"
              ? `Import ${activeCode} OSL Validation CSV`
              : "Import Compare States Table CSV"
        }
        description="Replaces the current table rows with the imported CSV rows."
        expectedColumnsHint={
          csvModalTarget === "osl"
            ? "Occupation, State Rating (- / S / R / NS), National Rating (- / S / R / NS)"
            : csvModalTarget === "compare"
              ? `Occupation, AUS, ${stateOrder.join(", ")} (cells accept - or rank:badge e.g. 1:S)`
              : `Occupation, AUS, ${stateOrder.join(", ")} (ratings: -, S, R, NS)`
        }
        sampleCsv={
          csvModalTarget === "osl"
            ? "Occupation,State Rating,National Rating\nBuilding Surveyor,S,S\nCivil Engineer,R,S"
            : csvModalTarget === "compare"
              ? `Occupation,AUS,${stateOrder.join(",")}\nCivil Engineer,S,${stateOrder.map((_, idx) => (idx === 0 ? "1:S" : "-")).join(",")}`
              : `Occupation,AUS,${stateOrder.join(",")}\nCivil Engineer,S,${stateOrder.map(() => "S").join(",")}`
        }
        onClose={() => setCsvModalTarget(null)}
        onImportRows={(rows) => {
          if (csvModalTarget === "national") {
            const nextRows = rows
              .filter((r) => (r[0] || "").trim().length > 0)
              .map((r) => {
                const obj: JsonObj = {
                  name: r[0].trim(),
                  lgSpecific: "",
                  aus: normalizeRating(r[1]),
                };
                stateOrder.forEach((c, idx) => {
                  obj[c.toLowerCase()] = normalizeRating(r[idx + 2]);
                });
                return obj;
              });
            patch({ nationalOccupations: nextRows });
          } else if (csvModalTarget === "osl") {
            const nextOsl = rows
              .filter((r) => (r[0] || "").trim().length > 0)
              .map((r) => ({
                occupation: r[0].trim(),
                stateShortage: normalizeRating(r[1]),
                nationalShortage: normalizeRating(r[2]),
              }));
            patch({
              statesData: {
                ...statesMap,
                [activeCode]: {
                  ...activeState,
                  code: activeCode,
                  oslTable: nextOsl,
                },
              },
            });
          } else if (csvModalTarget === "compare") {
            const nextCompare = rows
              .filter((r) => (r[0] || "").trim().length > 0)
              .map((r) => {
                const obj: JsonObj = {
                  name: r[0].trim(),
                  aus: normalizeRating(r[1]),
                };
                stateOrder.forEach((c, idx) => {
                  const raw = (r[idx + 2] || "").trim();
                  if (!raw || raw === "-") {
                    obj[c.toLowerCase()] = "-";
                  } else if (raw.includes(":")) {
                    const [valPart, typePart] = raw.split(":");
                    const normType = normalizeRating(typePart);
                    obj[c.toLowerCase()] = {
                      val: valPart.trim() || "1",
                      type: normType === "-" ? "S" : normType,
                    };
                  } else {
                    const up = raw.toUpperCase();
                    if (up === "S" || up === "R" || up === "NS") {
                      obj[c.toLowerCase()] = { val: "1", type: up };
                    } else {
                      obj[c.toLowerCase()] = { val: raw, type: "S" };
                    }
                  }
                });
                return obj;
              });
            patch({ compareOccupations: nextCompare });
          }
        }}
      />
    </div>
  );
}
