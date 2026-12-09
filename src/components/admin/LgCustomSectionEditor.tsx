"use client";

import React, { useEffect, useState } from "react";
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  BarChart3,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Heading2,
  Image as ImageIcon,
  LayoutGrid,
  List,
  MessageSquareQuote,
  Minus,
  MousePointerClick,
  PieChart,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import {
  BODY_SIZE_OPTIONS,
  FriendlyAppearancePanel,
  FriendlyFontSizePicker,
  FriendlyImagePicker,
  FriendlyPageLinkSelect,
  FriendlyThemeColorPicker,
  HEADING_SIZE_OPTIONS,
  SimpleRichTextTip,
} from "@/components/admin/LgVisualPickers";
import { LgHeroButtonsField } from "@/components/admin/LgHeroButtonsField";
import { RichTextArea } from "@/components/admin/AdminUiHelpers";
import {
  createDefaultElement,
  createPresetSection,
  getSectionColumns,
  resizeSectionColumns,
  type LgChartStatItem,
  type LgChartType,
  type LgCustomCardItem,
  type LgCustomSection,
  type LgSectionColumnLayout,
  type LgSectionElement,
  type LgSectionElementType,
  type LgSectionPreset,
  type LgStatCardItem,
} from "@/lib/lgCustomBlocks";
import type { LgStyleProps } from "@/lib/lgStyleHelpers";
import type { CmsChapterPage } from "@/lib/cmsApi";

export interface LgAnchorOption {
  id: string;
  label: string;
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
  type = "text",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: "text" | "number";
}) {
  return (
    <input
      type={type}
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
    <textarea
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] bg-white text-sm text-[#252D02] focus:outline-none focus:ring-2 focus:ring-[#8AC900]"
    />
  );
}

const ELEMENT_PALETTE_ITEMS: Array<{
  type: LgSectionElementType;
  label: string;
  desc: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { type: "heading", label: "Heading", desc: "Eyebrow + section title", Icon: Heading2 },
  { type: "paragraph", label: "Paragraph", desc: "Formatted body text", Icon: AlignLeft },
  { type: "list", label: "Bullet List", desc: "Key points with bullets", Icon: List },
  { type: "stats", label: "KPI Stat Boxes", desc: "2-4 big metric cards", Icon: TrendingUp },
  { type: "chart", label: "Interactive Chart", desc: "Bar, line, or donut", Icon: BarChart3 },
  { type: "cards", label: "Cards Grid", desc: "Content cards + links", Icon: LayoutGrid },
  { type: "buttons", label: "Action Buttons", desc: "CTA links or downloads", Icon: MousePointerClick },
  { type: "image", label: "Image / Graphic", desc: "Upload or pick media", Icon: ImageIcon },
  { type: "callout", label: "Callout Box", desc: "Highlighted note card", Icon: MessageSquareQuote },
  { type: "divider", label: "Divider Line", desc: "Subtle horizontal rule", Icon: Minus },
];

const CHART_TYPE_OPTIONS: Array<{
  value: LgChartType;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: "bar", label: "Vertical Bar", Icon: BarChart3 },
  { value: "horizontal_bar", label: "Horizontal Bar", Icon: BarChart3 },
  { value: "line", label: "Line Trend", Icon: TrendingUp },
  { value: "donut", label: "Donut Share", Icon: PieChart },
];

function getElementSummary(el: LgSectionElement): string {
  switch (el.type) {
    case "heading":
      return el.text ? `Heading: ${el.text}` : "Heading";
    case "paragraph":
      return el.text ? `Paragraph: ${el.text.slice(0, 36)}...` : "Paragraph";
    case "list":
      return `Bullet List (${el.items.length} items)`;
    case "stats":
      return `KPI Stat Boxes (${el.items.length})`;
    case "chart":
      return `Chart (${el.chartType}): ${el.title || "Untitled"}`;
    case "cards":
      return `Cards Grid (${el.items.length} cards)`;
    case "buttons":
      return `Buttons (${el.buttons.length})`;
    case "image":
      return el.alt || el.caption || "Image";
    case "callout":
      return el.title ? `Callout: ${el.title}` : "Callout Box";
    case "divider":
      return "Divider Line";
  }
}

export function LgElementPalettePicker({
  onPick,
  onClose,
}: {
  onPick: (type: LgSectionElementType) => void;
  onClose?: () => void;
}) {
  return (
    <div className="p-3 rounded-xl border border-[#B2DB79] bg-[#F7F8F0] space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#416102]">
          Choose an Element to Add
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full bg-white border border-[#E5E8DA] text-[#535862] hover:text-[#252D02] cursor-pointer"
            title="Close palette"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {ELEMENT_PALETTE_ITEMS.map(({ type, label, desc, Icon }) => (
          <button
            key={type}
            type="button"
            onClick={() => onPick(type)}
            className="flex items-start gap-2.5 p-2.5 rounded-xl border border-[#E5E8DA] bg-white hover:bg-[#F0F5DF] hover:border-[#8AC900] text-left cursor-pointer transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-[#F0F5DF] text-[#046D2A] flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-bold text-[#252D02]">
                {label}
              </span>
              <span className="block text-[11px] text-[#535862] leading-tight">
                {desc}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function SingleElementEditor({
  element,
  pages,
  advancedMode,
  onChange,
}: {
  element: LgSectionElement;
  pages: CmsChapterPage[];
  advancedMode: boolean;
  onChange: (next: LgSectionElement) => void;
}) {
  switch (element.type) {
    case "heading":
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <FLabel>Eyebrow Label (optional)</FLabel>
              <TextInput
                value={element.eyebrow || ""}
                onChange={(v) => onChange({ ...element, eyebrow: v })}
                placeholder="KEY INSIGHT"
              />
            </div>
            <div>
              <FLabel>Heading Size Level</FLabel>
              <select
                value={element.level || "h2"}
                onChange={(e) =>
                  onChange({
                    ...element,
                    level: e.target.value as "h2" | "h3" | "h4",
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm bg-white text-[#252D02]"
              >
                <option value="h2">Large Section Heading (H2)</option>
                <option value="h3">Medium Subheading (H3)</option>
                <option value="h4">Small Subheading (H4)</option>
              </select>
            </div>
          </div>
          {element.eyebrow && (
            <FriendlyThemeColorPicker
              label="Eyebrow Colour"
              value={element.eyebrowColor}
              advancedMode={advancedMode}
              onChange={(hex) => onChange({ ...element, eyebrowColor: hex })}
            />
          )}
          <div>
            <FLabel>Heading Text</FLabel>
            <TextInput
              value={element.text}
              onChange={(v) => onChange({ ...element, text: v })}
              placeholder="Section Heading"
            />
          </div>
          <FriendlyThemeColorPicker
            label="Heading Colour"
            value={element.color}
            advancedMode={advancedMode}
            onChange={(hex) => onChange({ ...element, color: hex })}
          />
          <FriendlyFontSizePicker
            label="Heading Font Size"
            value={element.fontSize}
            options={HEADING_SIZE_OPTIONS}
            onChange={(sz) => onChange({ ...element, fontSize: sz })}
          />
        </div>
      );

    case "paragraph":
      return (
        <div className="space-y-3">
          <SimpleRichTextTip />
          <div>
            <FLabel>Paragraph Text</FLabel>
            <RichTextArea
              rows={4}
              value={element.text}
              onChange={(v) => onChange({ ...element, text: v })}
              placeholder="Write your content here..."
            />
          </div>
          <FriendlyThemeColorPicker
            label="Text Colour"
            value={element.color}
            advancedMode={advancedMode}
            onChange={(hex) => onChange({ ...element, color: hex })}
          />
          <FriendlyFontSizePicker
            label="Body Font Size"
            value={element.fontSize}
            options={BODY_SIZE_OPTIONS}
            onChange={(sz) => onChange({ ...element, fontSize: sz })}
          />
        </div>
      );

    case "list":
      return (
        <div className="space-y-3">
          <div>
            <FLabel>List Title (optional)</FLabel>
            <TextInput
              value={element.title || ""}
              onChange={(v) => onChange({ ...element, title: v })}
              placeholder="Key Takeaways"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <FLabel>Bullet Items ({element.items.length})</FLabel>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...element, items: [...element.items, "New bullet item"] })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Bullet
              </button>
            </div>
            {element.items.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <TextArea
                  rows={2}
                  value={item}
                  onChange={(v) => {
                    const next = [...element.items];
                    next[idx] = v;
                    onChange({ ...element, items: next });
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...element,
                      items: element.items.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-1.5 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                  title="Remove item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <FriendlyThemeColorPicker
            label="Bullet Dot Colour"
            value={element.bulletColor}
            advancedMode={advancedMode}
            onChange={(hex) => onChange({ ...element, bulletColor: hex })}
          />
          <FriendlyThemeColorPicker
            label="Text Colour"
            value={element.color}
            advancedMode={advancedMode}
            onChange={(hex) => onChange({ ...element, color: hex })}
          />
          <FriendlyFontSizePicker
            label="List Font Size"
            value={element.fontSize}
            options={BODY_SIZE_OPTIONS}
            onChange={(sz) => onChange({ ...element, fontSize: sz })}
          />
        </div>
      );

    case "stats": {
      const updateStat = (idx: number, patch: Partial<LgStatCardItem>) => {
        const next = [...element.items];
        next[idx] = { ...next[idx], ...patch };
        onChange({ ...element, items: next });
      };
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Columns Per Row</FLabel>
            <div className="flex gap-1.5">
              {([2, 3, 4] as const).map((cols) => (
                <button
                  key={cols}
                  type="button"
                  onClick={() => onChange({ ...element, columns: cols })}
                  className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                    (element.columns || 3) === cols
                      ? "bg-[#046D2A] text-white border-[#046D2A]"
                      : "bg-white text-[#535862] border-[#E5E8DA] hover:border-[#8AC900]"
                  }`}
                >
                  {cols} Cols
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <FLabel>KPI Stat Boxes ({element.items.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...element,
                  items: [
                    ...element.items,
                    { value: "42", suffix: "%", label: "New KPI metric" },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add Stat Box
            </button>
          </div>

          {element.items.map((st, idx) => {
            const cardStyle: LgStyleProps = {
              borderColor: st.borderColor,
              borderWidth: st.borderWidth,
              borderSide: st.borderSide,
              headingColor: st.headingColor,
              headingSize: st.headingSize,
              textColor: st.textColor,
              textSize: st.textSize,
            };
            return (
              <div
                key={idx}
                className="p-3 rounded-xl bg-white border border-[#E5E8DA] space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase text-[#598303]">
                    Stat Box #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...element,
                        items: element.items.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-1 rounded bg-white border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Remove stat box"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <FLabel>Prefix</FLabel>
                    <TextInput
                      value={st.prefix || ""}
                      onChange={(v) => updateStat(idx, { prefix: v })}
                      placeholder="$"
                    />
                  </div>
                  <div>
                    <FLabel>Value</FLabel>
                    <TextInput
                      value={st.value}
                      onChange={(v) => updateStat(idx, { value: v })}
                      placeholder="64"
                    />
                  </div>
                  <div>
                    <FLabel>Suffix</FLabel>
                    <TextInput
                      value={st.suffix || ""}
                      onChange={(v) => updateStat(idx, { suffix: v })}
                      placeholder="%"
                    />
                  </div>
                </div>
                <div>
                  <FLabel>Description Label</FLabel>
                  <TextInput
                    value={st.label}
                    onChange={(v) => updateStat(idx, { label: v })}
                    placeholder="Metric caption"
                  />
                </div>
                <FriendlyAppearancePanel
                  title="Card Border, Colour & Font Size"
                  value={cardStyle}
                  advancedMode={advancedMode}
                  onChange={(nextStyle) =>
                    updateStat(idx, {
                      borderColor: nextStyle.borderColor,
                      borderWidth: nextStyle.borderWidth,
                      borderSide: nextStyle.borderSide,
                      headingColor: nextStyle.headingColor,
                      headingSize: nextStyle.headingSize,
                      textColor: nextStyle.textColor,
                      textSize: nextStyle.textSize,
                    })
                  }
                />
              </div>
            );
          })}
        </div>
      );
    }

    case "chart": {
      const updateStat = (idx: number, patch: Partial<LgChartStatItem>) => {
        const next = [...element.items];
        next[idx] = { ...next[idx], ...patch };
        onChange({ ...element, items: next });
      };
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Chart Heading</FLabel>
            <TextInput
              value={element.title}
              onChange={(v) => onChange({ ...element, title: v })}
              placeholder="Workforce Distribution"
            />
          </div>

          <div className="space-y-1">
            <FLabel>Chart Type</FLabel>
            <div className="grid grid-cols-2 gap-1.5">
              {CHART_TYPE_OPTIONS.map(({ value, label, Icon }) => {
                const active = element.chartType === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => onChange({ ...element, chartType: value })}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                      active
                        ? "bg-[#046D2A] text-white border-[#046D2A]"
                        : "bg-white text-[#535862] border-[#E5E8DA] hover:border-[#8AC900]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <FriendlyThemeColorPicker
            label="Default Chart Colour"
            value={element.defaultColor || "#8AC900"}
            advancedMode={advancedMode}
            onChange={(hex) =>
              onChange({ ...element, defaultColor: hex || "#8AC900" })
            }
          />

          <div className="grid grid-cols-2 gap-2 items-end">
            <div>
              <FLabel>Value Unit Suffix</FLabel>
              <TextInput
                value={element.unitSuffix || ""}
                onChange={(v) => onChange({ ...element, unitSuffix: v })}
                placeholder="e.g. % or k"
              />
            </div>
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#E5E8DA] bg-white text-xs font-bold text-[#252D02] cursor-pointer">
              <input
                type="checkbox"
                checked={element.showValues !== false}
                onChange={(e) =>
                  onChange({ ...element, showValues: e.target.checked })
                }
              />
              <span>Show Stat Values</span>
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <FLabel>Stats / Data Points ({element.items.length})</FLabel>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...element,
                    items: [
                      ...element.items,
                      { label: `Stat ${element.items.length + 1}`, value: 25 },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Stat
              </button>
            </div>
            {element.items.map((st, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-xl bg-white border border-[#E5E8DA] space-y-2"
              >
                <div className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-7">
                    <FLabel>Label</FLabel>
                    <TextInput
                      value={st.label}
                      onChange={(v) => updateStat(idx, { label: v })}
                      placeholder="Category"
                    />
                  </div>
                  <div className="col-span-4">
                    <FLabel>Value</FLabel>
                    <TextInput
                      type="number"
                      value={String(st.value)}
                      onChange={(v) =>
                        updateStat(idx, { value: Number(v) || 0 })
                      }
                    />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...element,
                          items: element.items.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-2 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Remove stat"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <FriendlyThemeColorPicker
                  label="Stat Bar / Slice Colour (optional)"
                  value={st.color}
                  advancedMode={advancedMode}
                  onChange={(hex) => updateStat(idx, { color: hex })}
                />
              </div>
            ))}
          </div>

          <div>
            <FLabel>Source Note (optional)</FLabel>
            <TextInput
              value={element.sourceText || ""}
              onChange={(v) => onChange({ ...element, sourceText: v })}
              placeholder="Source: Public Skills Australia Survey"
            />
          </div>

          <FriendlyAppearancePanel
            title="Chart Title & Note Colour / Font Size"
            showBorder={false}
            value={{
              headingColor: element.headingColor,
              headingSize: element.headingSize,
              textColor: element.textColor,
              textSize: element.textSize,
            }}
            advancedMode={advancedMode}
            onChange={(nextStyle) =>
              onChange({
                ...element,
                headingColor: nextStyle.headingColor,
                headingSize: nextStyle.headingSize,
                textColor: nextStyle.textColor,
                textSize: nextStyle.textSize,
              })
            }
          />
        </div>
      );
    }

    case "cards": {
      const updateCard = (idx: number, patch: Partial<LgCustomCardItem>) => {
        const next = [...element.items];
        next[idx] = { ...next[idx], ...patch };
        onChange({ ...element, items: next });
      };
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Columns Per Row</FLabel>
            <div className="flex gap-1.5">
              {([1, 2, 3, 4] as const).map((cols) => (
                <button
                  key={cols}
                  type="button"
                  onClick={() => onChange({ ...element, columns: cols })}
                  className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                    (element.columns || 2) === cols
                      ? "bg-[#046D2A] text-white border-[#046D2A]"
                      : "bg-white text-[#535862] border-[#E5E8DA] hover:border-[#8AC900]"
                  }`}
                >
                  {cols} Col{cols > 1 ? "s" : ""}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <FLabel>Cards ({element.items.length})</FLabel>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...element,
                  items: [
                    ...element.items,
                    {
                      title: "New Card",
                      description: "Describe this highlight or finding.",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add Card
            </button>
          </div>

          {element.items.map((card, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-white border border-[#E5E8DA] space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-[#598303]">
                  Card #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...element,
                      items: element.items.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-1 rounded bg-white border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                  title="Remove card"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <FLabel>Eyebrow (optional)</FLabel>
                  <TextInput
                    value={card.eyebrow || ""}
                    onChange={(v) => updateCard(idx, { eyebrow: v })}
                  />
                </div>
                <div>
                  <FLabel>Card Title</FLabel>
                  <TextInput
                    value={card.title}
                    onChange={(v) => updateCard(idx, { title: v })}
                  />
                </div>
              </div>
              <div>
                <FLabel>Card Description</FLabel>
                <TextArea
                  rows={2}
                  value={card.description}
                  onChange={(v) => updateCard(idx, { description: v })}
                />
              </div>
              <FriendlyImagePicker
                label="Card Icon / Image (optional)"
                value={card.icon || ""}
                onChange={(url) => updateCard(idx, { icon: url })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <FLabel>Button Label (optional)</FLabel>
                  <TextInput
                    value={card.buttonLabel || ""}
                    onChange={(v) => updateCard(idx, { buttonLabel: v })}
                    placeholder="Explore"
                  />
                </div>
                {card.buttonLabel && (
                  <div className="flex items-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateCard(idx, { linkType: "page" })}
                      className={`px-2.5 py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                        (card.linkType || "page") === "page"
                          ? "bg-[#F0F5DF] text-[#252D02] border-[#8AC900]"
                          : "bg-white text-[#535862] border-[#E5E8DA]"
                      }`}
                    >
                      Chapter
                    </button>
                    <button
                      type="button"
                      onClick={() => updateCard(idx, { linkType: "url" })}
                      className={`px-2.5 py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                        card.linkType === "url"
                          ? "bg-[#F0F5DF] text-[#252D02] border-[#8AC900]"
                          : "bg-white text-[#535862] border-[#E5E8DA]"
                      }`}
                    >
                      URL
                    </button>
                  </div>
                )}
              </div>
              {card.buttonLabel &&
                ((card.linkType || "page") === "page" ? (
                  <FriendlyPageLinkSelect
                    label="Target Chapter"
                    value={card.pageType || "introduction"}
                    pages={pages}
                    advancedMode={advancedMode}
                    onChange={(pt) => updateCard(idx, { pageType: pt })}
                  />
                ) : (
                  <TextInput
                    value={card.href || ""}
                    onChange={(v) => updateCard(idx, { href: v })}
                    placeholder="https://..."
                  />
                ))}
              <FriendlyAppearancePanel
                title="Card Border, Colour & Font Size"
                value={{
                  borderColor: card.borderColor,
                  borderWidth: card.borderWidth,
                  borderSide: card.borderSide,
                  headingColor: card.headingColor,
                  headingSize: card.headingSize,
                  textColor: card.textColor,
                  textSize: card.textSize,
                }}
                advancedMode={advancedMode}
                onChange={(nextStyle) =>
                  updateCard(idx, {
                    borderColor: nextStyle.borderColor,
                    borderWidth: nextStyle.borderWidth,
                    borderSide: nextStyle.borderSide,
                    headingColor: nextStyle.headingColor,
                    headingSize: nextStyle.headingSize,
                    textColor: nextStyle.textColor,
                    textSize: nextStyle.textSize,
                  })
                }
              />
            </div>
          ))}
        </div>
      );
    }

    case "buttons":
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Alignment</FLabel>
            <div className="flex gap-1.5">
              {(["left", "center"] as const).map((align) => (
                <button
                  key={align}
                  type="button"
                  onClick={() => onChange({ ...element, align })}
                  className={`px-3 py-1 rounded-full text-xs font-bold border capitalize cursor-pointer ${
                    (element.align || "left") === align
                      ? "bg-[#046D2A] text-white border-[#046D2A]"
                      : "bg-white text-[#535862] border-[#E5E8DA]"
                  }`}
                >
                  {align}
                </button>
              ))}
            </div>
          </div>
          <LgHeroButtonsField
            label="Action Buttons"
            buttons={element.buttons}
            pages={pages}
            advancedMode={advancedMode}
            onChange={(buttons) => onChange({ ...element, buttons })}
          />
        </div>
      );

    case "image":
      return (
        <div className="space-y-3">
          <FriendlyImagePicker
            label="Image or Graphic"
            value={element.src}
            onChange={(src) => onChange({ ...element, src })}
          />
          <div>
            <FLabel>Alt Text (Accessibility)</FLabel>
            <TextInput
              value={element.alt || ""}
              onChange={(v) => onChange({ ...element, alt: v })}
              placeholder="Describe the image"
            />
          </div>
          <div>
            <FLabel>Caption (optional)</FLabel>
            <TextInput
              value={element.caption || ""}
              onChange={(v) => onChange({ ...element, caption: v })}
              placeholder="Figure caption"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <FLabel>Alignment</FLabel>
              <select
                value={element.align || "center"}
                onChange={(e) =>
                  onChange({
                    ...element,
                    align: e.target.value as "left" | "center" | "right",
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-xs bg-white text-[#252D02]"
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
            <div>
              <FLabel>Display Size</FLabel>
              <select
                value={element.size || "md"}
                onChange={(e) =>
                  onChange({
                    ...element,
                    size: e.target.value as "sm" | "md" | "lg",
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-xs bg-white text-[#252D02]"
              >
                <option value="sm">Compact</option>
                <option value="md">Medium</option>
                <option value="lg">Wide / Full</option>
              </select>
            </div>
          </div>
        </div>
      );

    case "callout":
      return (
        <div className="space-y-3">
          <div>
            <FLabel>Callout Title (optional)</FLabel>
            <TextInput
              value={element.title || ""}
              onChange={(v) => onChange({ ...element, title: v })}
              placeholder="Key Observation"
            />
          </div>
          <div>
            <FLabel>Callout Body Text</FLabel>
            <RichTextArea
              rows={3}
              value={element.text}
              onChange={(v) => onChange({ ...element, text: v })}
            />
          </div>
          <FriendlyImagePicker
            label="Callout Icon (optional)"
            value={element.icon || ""}
            onChange={(icon) => onChange({ ...element, icon })}
          />
          <FriendlyThemeColorPicker
            label="Callout Background Tint"
            value={element.bgColor}
            advancedMode={advancedMode}
            onChange={(hex) => onChange({ ...element, bgColor: hex })}
          />
          <FriendlyAppearancePanel
            title="Callout Border, Colour & Font Size"
            value={{
              borderColor: element.borderColor,
              borderWidth: element.borderWidth,
              headingColor: element.headingColor,
              headingSize: element.headingSize,
              textColor: element.textColor,
              textSize: element.textSize,
            }}
            advancedMode={advancedMode}
            onChange={(nextStyle) =>
              onChange({
                ...element,
                borderColor: nextStyle.borderColor,
                borderWidth: nextStyle.borderWidth,
                headingColor: nextStyle.headingColor,
                headingSize: nextStyle.headingSize,
                textColor: nextStyle.textColor,
                textSize: nextStyle.textSize,
              })
            }
          />
        </div>
      );

    case "divider":
      return (
        <div className="space-y-2">
          <FriendlyThemeColorPicker
            label="Divider Line Colour"
            value={element.color}
            advancedMode={advancedMode}
            onChange={(hex) => onChange({ ...element, color: hex })}
          />
        </div>
      );
  }
}

export function LgElementsListEditor({
  elements,
  pages,
  advancedMode,
  emptyMessage = "No elements added yet.",
  onChange,
}: {
  elements: LgSectionElement[];
  pages: CmsChapterPage[];
  advancedMode: boolean;
  emptyMessage?: string;
  onChange: (next: LgSectionElement[]) => void;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [showPalette, setShowPalette] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dropTargetIdx, setDropTargetIdx] = useState<number | null>(null);

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= elements.length) return;
    const copy = [...elements];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    onChange(copy);
    setOpenIdx(target);
  };

  const reorderDrop = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    const copy = [...elements];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    onChange(copy);
    setOpenIdx(toIdx);
  };

  const handleAdd = (type: LgSectionElementType) => {
    const next = [...elements, createDefaultElement(type)];
    onChange(next);
    setOpenIdx(next.length - 1);
    setShowPalette(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <FLabel>Elements ({elements.length})</FLabel>
        <button
          type="button"
          onClick={() => setShowPalette((v) => !v)}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Element
        </button>
      </div>

      {showPalette && (
        <LgElementPalettePicker
          onPick={handleAdd}
          onClose={() => setShowPalette(false)}
        />
      )}

      {elements.length === 0 && !showPalette && (
        <p className="text-xs text-[#535862] italic bg-[#F7F8F0] border border-dashed border-[#E5E8DA] rounded-xl px-3 py-3">
          {emptyMessage}
        </p>
      )}

      {elements.map((el, idx) => {
        const isOpen = openIdx === idx;
        const isDropTarget = dropTargetIdx === idx && dragIdx !== idx;
        return (
          <div
            key={idx}
            onDragOver={(e) => {
              if (dragIdx === null) return;
              e.preventDefault();
              if (dropTargetIdx !== idx) setDropTargetIdx(idx);
            }}
            onDrop={(e) => {
              if (dragIdx === null) return;
              e.preventDefault();
              reorderDrop(dragIdx, idx);
              setDragIdx(null);
              setDropTargetIdx(null);
            }}
            className={`rounded-xl border bg-[#F7F8F0] overflow-hidden transition-all ${
              isDropTarget
                ? "border-[#046D2A] ring-2 ring-[#8AC900]"
                : "border-[#E5E8DA]"
            }`}
          >
            <div
              draggable
              onDragStart={(e) => {
                setDragIdx(idx);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragEnd={() => {
                setDragIdx(null);
                setDropTargetIdx(null);
              }}
              className="flex items-center justify-between gap-2 px-3 py-2.5 bg-white border-b border-[#E5E8DA]"
            >
              <span
                className="text-[#98A2B3] hover:text-[#252D02] cursor-grab active:cursor-grabbing shrink-0"
                title="Drag to reorder element"
              >
                <GripVertical className="w-4 h-4" />
              </span>
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex-1 flex items-center gap-2 text-left min-w-0 bg-white cursor-pointer"
              >
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#598303] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#598303] shrink-0" />
                )}
                <span className="text-xs font-bold text-[#252D02] truncate">
                  {idx + 1}. {getElementSummary(el)}
                </span>
              </button>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  className="p-1 rounded border border-[#E5E8DA] bg-white text-[#252D02] disabled:opacity-30 cursor-pointer"
                  title="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === elements.length - 1}
                  onClick={() => move(idx, 1)}
                  className="p-1 rounded border border-[#E5E8DA] bg-white text-[#252D02] disabled:opacity-30 cursor-pointer"
                  title="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange(elements.filter((_, i) => i !== idx));
                    if (openIdx === idx) setOpenIdx(null);
                  }}
                  className="p-1 rounded border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                  title="Remove element"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {isOpen && (
              <div className="p-3">
                <SingleElementEditor
                  element={el}
                  pages={pages}
                  advancedMode={advancedMode}
                  onChange={(nextEl) => {
                    const copy = [...elements];
                    copy[idx] = nextEl;
                    onChange(copy);
                  }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

const PRESET_OPTIONS: Array<{
  preset: LgSectionPreset;
  title: string;
  desc: string;
}> = [
  { preset: "blank", title: "Blank Section", desc: "Start empty and add any elements" },
  { preset: "text_callout", title: "Heading & Text + Callout", desc: "Narrative section with highlight box" },
  { preset: "stats", title: "KPI Stats Row", desc: "3 metric boxes side by side" },
  { preset: "chart", title: "Interactive Chart", desc: "Bar, line, or donut chart with stats" },
  { preset: "cards", title: "Cards Grid", desc: "Two cards with action links" },
  { preset: "media", title: "Image & Narrative", desc: "Graphic visual with description" },
];

function buildPlacementValue(anchorSectionId: string, placement: "before" | "after"): string {
  if (anchorSectionId === "__top__") return "__top__";
  if (anchorSectionId === "__bottom__") return "__bottom__";
  return `${placement}:${anchorSectionId}`;
}

function parsePlacementValue(val: string): {
  anchorSectionId: string;
  placement: "before" | "after";
} {
  if (val === "__top__") return { anchorSectionId: "__top__", placement: "before" };
  if (val === "__bottom__") return { anchorSectionId: "__bottom__", placement: "after" };
  if (val.startsWith("before:")) {
    return { anchorSectionId: val.slice(7), placement: "before" };
  }
  if (val.startsWith("after:")) {
    return { anchorSectionId: val.slice(6), placement: "after" };
  }
  return { anchorSectionId: "__bottom__", placement: "after" };
}

const COLUMN_LAYOUT_OPTIONS: Array<{
  value: LgSectionColumnLayout;
  label: string;
  bars: number[];
}> = [
  { value: "1", label: "1 Column", bars: [12] },
  { value: "2", label: "2 Columns (50/50)", bars: [6, 6] },
  { value: "2_left", label: "2 Columns (67/33)", bars: [8, 4] },
  { value: "2_right", label: "2 Columns (33/67)", bars: [4, 8] },
  { value: "3", label: "3 Columns", bars: [4, 4, 4] },
  { value: "4", label: "4 Columns", bars: [3, 3, 3, 3] },
];

function ColumnLayoutPicker({
  value,
  onChange,
}: {
  value: LgSectionColumnLayout;
  onChange: (next: LgSectionColumnLayout) => void;
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {COLUMN_LAYOUT_OPTIONS.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors space-y-1.5 ${
              active
                ? "bg-[#F0F5DF] border-[#046D2A] ring-1 ring-[#046D2A]"
                : "bg-white border-[#E5E8DA] hover:bg-[#F7F8F0]"
            }`}
          >
            <div className="grid grid-cols-12 gap-1 h-4">
              {opt.bars.map((span, bi) => (
                <div
                  key={bi}
                  style={{ gridColumn: `span ${span} / span ${span}` }}
                  className={`rounded-sm ${
                    active ? "bg-[#046D2A]" : "bg-[#B2DB79]"
                  }`}
                />
              ))}
            </div>
            <span className="block text-[11px] font-extrabold text-[#252D02] leading-tight">
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function LgAddSectionModal({
  open,
  existingSections,
  initialAnchor,
  initialPlacement,
  onClose,
  onAdd,
}: {
  open: boolean;
  existingSections: LgAnchorOption[];
  initialAnchor?: string;
  initialPlacement?: "before" | "after";
  onClose: () => void;
  onAdd: (section: LgCustomSection) => void;
}) {
  const [preset, setPreset] = useState<LgSectionPreset>("blank");
  const [columnLayout, setColumnLayout] = useState<LgSectionColumnLayout>("1");
  const [title, setTitle] = useState("");
  const [placementVal, setPlacementVal] = useState("__bottom__");

  useEffect(() => {
    if (!open) return;
    if (initialAnchor) {
      setPlacementVal(
        buildPlacementValue(initialAnchor, initialPlacement || "after")
      );
    } else {
      setPlacementVal("__bottom__");
    }
  }, [open, initialAnchor, initialPlacement]);

  if (!open) return null;

  const handleSubmit = () => {
    const parsed = parsePlacementValue(placementVal);
    const created = createPresetSection(
      preset,
      parsed.anchorSectionId,
      parsed.placement,
      title.trim() || undefined,
      preset === "blank" ? columnLayout : "1"
    );
    onAdd(created);
    setTitle("");
    setColumnLayout("1");
    onClose();
  };

  const stepLabelOffset = preset === "blank" ? 1 : 0;

  return (
    <div
      data-admin-ui="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
    >
      <div className="bg-white rounded-2xl border border-[#E5E8DA] shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E8DA] bg-[#F7F8F0] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#598303]" />
            <h3 className="text-base font-extrabold text-[#252D02]">
              Add New Section to Page
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white border border-[#E5E8DA] text-[#535862] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="space-y-2">
            <FLabel>1. Choose Section Starting Layout</FLabel>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PRESET_OPTIONS.map((opt) => {
                const active = preset === opt.preset;
                return (
                  <button
                    key={opt.preset}
                    type="button"
                    onClick={() => setPreset(opt.preset)}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                      active
                        ? "bg-[#F0F5DF] border-[#046D2A] ring-1 ring-[#046D2A]"
                        : "bg-white border-[#E5E8DA] hover:bg-[#F7F8F0]"
                    }`}
                  >
                    <span className="block text-xs font-extrabold text-[#252D02]">
                      {opt.title}
                    </span>
                    <span className="block text-[11px] text-[#535862] mt-0.5">
                      {opt.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {preset === "blank" && (
            <div className="space-y-2 p-3 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA]">
              <FLabel>2. Choose Column Layout</FLabel>
              <ColumnLayoutPicker
                value={columnLayout}
                onChange={setColumnLayout}
              />
            </div>
          )}

          <div>
            <FLabel>
              {2 + stepLabelOffset}. Section Label (for Block Bar &amp; Outline)
            </FLabel>
            <TextInput
              value={title}
              onChange={setTitle}
              placeholder="e.g. Regional Council Insights"
            />
          </div>

          <div>
            <FLabel>
              {3 + stepLabelOffset}. Where Should This Section Appear?
            </FLabel>
            <select
              value={placementVal}
              onChange={(e) => setPlacementVal(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm bg-white text-[#252D02]"
            >
              <option value="__top__">Very Top of Page</option>
              {existingSections.map((sec) => (
                <React.Fragment key={sec.id}>
                  <option value={`before:${sec.id}`}>
                    Before &ldquo;{sec.label}&rdquo;
                  </option>
                  <option value={`after:${sec.id}`}>
                    After &ldquo;{sec.label}&rdquo;
                  </option>
                </React.Fragment>
              ))}
              <option value="__bottom__">Very Bottom of Page</option>
            </select>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#E5E8DA] bg-[#F7F8F0] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-[#E5E8DA] bg-white text-xs font-bold text-[#535862] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#046D2A] hover:bg-[#035822] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Section
          </button>
        </div>
      </div>
    </div>
  );
}

export function LgCustomSectionForm({
  section,
  existingSections,
  pages,
  advancedMode,
  editorTab = "content",
  onChange,
  onDelete,
}: {
  section: LgCustomSection;
  existingSections: LgAnchorOption[];
  pages: CmsChapterPage[];
  advancedMode: boolean;
  editorTab?: "content" | "style";
  onChange: (next: LgCustomSection) => void;
  onDelete: () => void;
}) {
  const [activeColIdx, setActiveColIdx] = useState(0);
  const [styleColIdx, setStyleColIdx] = useState(0);
  const currentPlacement = buildPlacementValue(
    section.anchorSectionId,
    section.placement || "after"
  );
  const cols = getSectionColumns(section);
  const resolvedLayout: LgSectionColumnLayout =
    section.columnLayout || (cols.length > 1 ? (String(cols.length) as LgSectionColumnLayout) : "1");
  const safeColIdx = Math.min(activeColIdx, Math.max(0, cols.length - 1));
  const safeStyleColIdx = Math.min(styleColIdx, Math.max(0, cols.length - 1));
  const currentCol = cols[safeColIdx] || { id: "col_1", elements: [] };

  const handleUpdateColumnElements = (nextElements: LgSectionElement[]) => {
    if (cols.length <= 1 && resolvedLayout === "1") {
      onChange({ ...section, elements: nextElements });
      return;
    }
    const nextCols = cols.map((col, idx) =>
      idx === safeColIdx ? { ...col, elements: nextElements } : col
    );
    onChange({
      ...section,
      columnLayout: resolvedLayout,
      columns: nextCols,
      elements: [],
    });
  };

  const handleUpdateColumnStyle = (colIndex: number, nextStyle: LgStyleProps) => {
    const existing = Array.isArray(section.columnStyles)
      ? section.columnStyles
      : [];
    const nextColumnStyles: LgStyleProps[] = cols.map((_, idx) =>
      idx === colIndex ? nextStyle : existing[idx] ? { ...existing[idx] } : {}
    );
    onChange({ ...section, columnStyles: nextColumnStyles });
  };

  if (editorTab === "style") {
    const currentColStyle =
      (Array.isArray(section.columnStyles)
        ? section.columnStyles[safeStyleColIdx]
        : undefined) || {};
    return (
      <div className="space-y-4">
        <div className="p-3 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA] space-y-3">
          <FriendlyThemeColorPicker
            label="Section Card Background"
            value={section.backgroundColor}
            advancedMode={advancedMode}
            onChange={(hex) => onChange({ ...section, backgroundColor: hex })}
          />
          <FriendlyAppearancePanel
            title="Section Border, Text Colours & Font Sizes"
            defaultOpen
            value={section.style || {}}
            advancedMode={advancedMode}
            onChange={(nextStyle) => onChange({ ...section, style: nextStyle })}
          />
        </div>

        {cols.length > 1 && (
          <div className="p-3 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA] space-y-3">
            <div>
              <FLabel>Column Vertical Alignment</FLabel>
              <div className="grid grid-cols-3 gap-1.5 mt-1">
                {(
                  [
                    ["top", "Top"],
                    ["center", "Center"],
                    ["stretch", "Stretch"],
                  ] as const
                ).map(([val, lbl]) => {
                  const active = (section.columnAlign || "top") === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onChange({ ...section, columnAlign: val })}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                        active
                          ? "bg-[#046D2A] text-white border-[#046D2A]"
                          : "bg-white text-[#252D02] border-[#E5E8DA] hover:bg-[#F0F5DF]"
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E5E8DA]">
              <FLabel>Per-Column Style Overrides</FLabel>
              <div className="flex flex-wrap gap-1.5">
                {cols.map((col, idx) => (
                  <button
                    key={col.id || idx}
                    type="button"
                    onClick={() => setStyleColIdx(idx)}
                    className={`flex-1 min-w-[80px] px-2.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                      idx === safeStyleColIdx
                        ? "bg-[#046D2A] text-white"
                        : "bg-white text-[#535862] border border-[#E5E8DA] hover:bg-[#F0F5DF] hover:text-[#252D02]"
                    }`}
                  >
                    Column {idx + 1}
                  </button>
                ))}
              </div>
              <FriendlyThemeColorPicker
                label={`Column ${safeStyleColIdx + 1} Background Tint`}
                value={currentColStyle.bgColor}
                advancedMode={advancedMode}
                onChange={(hex) =>
                  handleUpdateColumnStyle(safeStyleColIdx, {
                    ...currentColStyle,
                    bgColor: hex,
                  })
                }
              />
              <FriendlyAppearancePanel
                title={`Column ${safeStyleColIdx + 1} Border, Colour & Font Sizes`}
                value={currentColStyle}
                advancedMode={advancedMode}
                onChange={(nextStyle) =>
                  handleUpdateColumnStyle(safeStyleColIdx, nextStyle)
                }
              />
            </div>
          </div>
        )}

        <p className="text-[11px] text-[#535862] px-1">
          To adjust individual element colours or sizes inside this custom
          section, edit the elements under the <strong>Content</strong> tab.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA] space-y-3">
        <div>
          <FLabel>Custom Section Label</FLabel>
          <TextInput
            value={section.label}
            onChange={(v) => onChange({ ...section, label: v })}
            placeholder="Custom Section"
          />
        </div>
        <div>
          <FLabel>Position on Page</FLabel>
          <select
            value={currentPlacement}
            onChange={(e) => {
              const parsed = parsePlacementValue(e.target.value);
              onChange({
                ...section,
                anchorSectionId: parsed.anchorSectionId,
                placement: parsed.placement,
              });
            }}
            className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-xs bg-white text-[#252D02]"
          >
            <option value="__top__">Very Top of Page</option>
            {existingSections.map((sec) => (
              <React.Fragment key={sec.id}>
                <option value={`before:${sec.id}`}>
                  Before &ldquo;{sec.label}&rdquo;
                </option>
                <option value={`after:${sec.id}`}>
                  After &ldquo;{sec.label}&rdquo;
                </option>
              </React.Fragment>
            ))}
            <option value="__bottom__">Very Bottom of Page</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <FLabel>Column Layout</FLabel>
          <ColumnLayoutPicker
            value={resolvedLayout}
            onChange={(nextLayout) => {
              onChange(resizeSectionColumns(section, nextLayout));
              setActiveColIdx(0);
            }}
          />
        </div>
      </div>

      {cols.length > 1 && (
        <div className="space-y-1.5">
          <FLabel>Edit Column Elements</FLabel>
          <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA]">
            {cols.map((col, idx) => {
              const active = idx === safeColIdx;
              return (
                <button
                  key={col.id || idx}
                  type="button"
                  onClick={() => setActiveColIdx(idx)}
                  className={`flex-1 min-w-[90px] px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                    active
                      ? "bg-[#046D2A] text-white"
                      : "bg-white text-[#535862] hover:bg-[#F0F5DF] hover:text-[#252D02]"
                  }`}
                >
                  Column {idx + 1} ({col.elements.length})
                </button>
              );
            })}
          </div>
        </div>
      )}

      <LgElementsListEditor
        elements={currentCol.elements}
        pages={pages}
        advancedMode={advancedMode}
        emptyMessage={
          cols.length > 1
            ? `Column ${safeColIdx + 1} has no elements yet. Click '+ Add Element' above to add any element to Column ${safeColIdx + 1}.`
            : "This section has no elements yet. Click '+ Add Element' above to build it."
        }
        onChange={handleUpdateColumnElements}
      />

      <div className="pt-3 border-t border-[#E5E8DA] flex justify-end">
        <button
          type="button"
          onClick={onDelete}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" /> Delete Custom Section
        </button>
      </div>
    </div>
  );
}
