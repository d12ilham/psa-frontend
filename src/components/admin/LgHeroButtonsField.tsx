"use client";

import React from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import {
  FriendlyPageLinkSelect,
  FriendlyThemeColorPicker,
} from "@/components/admin/LgVisualPickers";
import type {
  LgHeroButton,
  LgHeroButtonIcon,
  LgHeroButtonVariant,
} from "@/lib/lgHeroButtons";
import type { CmsChapterPage } from "@/lib/cmsApi";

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

export const HERO_BTN_VARIANTS: Array<{
  value: LgHeroButtonVariant;
  label: string;
  swatch: string;
}> = [
  { value: "dark", label: "Dark Green", swatch: "#046D2A" },
  { value: "primary", label: "PSA Lime", swatch: "#8AC900" },
  { value: "outline-green", label: "Light Green", swatch: "#F0F5DF" },
  { value: "outline-white", label: "White Outline", swatch: "#FFFFFF" },
  { value: "custom", label: "Custom", swatch: "#598303" },
];

export const HERO_BTN_ICONS: Array<{ value: LgHeroButtonIcon; label: string }> = [
  { value: "none", label: "None" },
  { value: "download", label: "Download" },
  { value: "arrow", label: "Arrow →" },
  { value: "external", label: "External ↗" },
];

export function LgHeroButtonsField({
  buttons,
  pages,
  advancedMode,
  label = "Hero Action Buttons",
  onChange,
}: {
  buttons: LgHeroButton[];
  pages: CmsChapterPage[];
  advancedMode: boolean;
  label?: string;
  onChange: (next: LgHeroButton[]) => void;
}) {
  const update = (idx: number, nextBtn: LgHeroButton) => {
    const copy = [...buttons];
    copy[idx] = nextBtn;
    onChange(copy);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= buttons.length) return;
    const copy = [...buttons];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    onChange(copy);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <FLabel>
          {label} ({buttons.length})
        </FLabel>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...buttons,
              {
                label: "New Button",
                variant: "primary",
                icon: "arrow",
                linkType: "page",
                pageType: "executive_summary",
              },
            ])
          }
          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Button
        </button>
      </div>

      {buttons.length === 0 && (
        <p className="text-xs text-[#535862] italic bg-[#F7F8F0] border border-dashed border-[#E5E8DA] rounded-xl px-3 py-2.5">
          No buttons yet. Click &ldquo;+ Add Button&rdquo; to add one.
        </p>
      )}

      {buttons.map((btn, idx) => (
        <div
          key={idx}
          className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase text-[#535862]">
              Button #{idx + 1}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => move(idx, -1)}
                className="p-1 rounded border border-[#E5E8DA] bg-white text-[#252D02] disabled:opacity-30 cursor-pointer"
                title="Move left / up"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === buttons.length - 1}
                onClick={() => move(idx, 1)}
                className="p-1 rounded border border-[#E5E8DA] bg-white text-[#252D02] disabled:opacity-30 cursor-pointer"
                title="Move right / down"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChange(buttons.filter((_, i) => i !== idx))}
                className="p-1 rounded border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                title="Remove button"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div>
            <FLabel>Button Label</FLabel>
            <TextInput
              value={btn.label}
              onChange={(v) => update(idx, { ...btn, label: v })}
              placeholder="Explore Report"
            />
          </div>

          <div className="space-y-1">
            <FLabel>Button Variation</FLabel>
            <div className="flex flex-wrap gap-1.5">
              {HERO_BTN_VARIANTS.map((vOpt) => {
                const active = btn.variant === vOpt.value;
                return (
                  <button
                    key={vOpt.value}
                    type="button"
                    onClick={() => update(idx, { ...btn, variant: vOpt.value })}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                      active
                        ? "bg-[#252D02] text-white border-[#252D02]"
                        : "bg-white text-[#535862] border-[#E5E8DA] hover:border-[#8AC900]"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                      style={{ backgroundColor: vOpt.swatch }}
                    />
                    <span>{vOpt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {btn.variant === "custom" && (
            <div className="p-2.5 rounded-lg bg-white border border-[#E5E8DA] space-y-2.5">
              <FriendlyThemeColorPicker
                label="Button Background"
                value={btn.customBgColor || "#046D2A"}
                advancedMode={advancedMode}
                onChange={(hex) =>
                  update(idx, { ...btn, customBgColor: hex || "#046D2A" })
                }
              />
              <FriendlyThemeColorPicker
                label="Button Text"
                value={btn.customTextColor || "#FFFFFF"}
                advancedMode={advancedMode}
                onChange={(hex) =>
                  update(idx, { ...btn, customTextColor: hex || "#FFFFFF" })
                }
              />
              <FriendlyThemeColorPicker
                label="Button Border"
                value={btn.customBorderColor}
                advancedMode={advancedMode}
                onChange={(hex) =>
                  update(idx, { ...btn, customBorderColor: hex })
                }
              />
            </div>
          )}

          <div className="space-y-1">
            <FLabel>Icon</FLabel>
            <div className="flex flex-wrap gap-1.5">
              {HERO_BTN_ICONS.map((iOpt) => {
                const active = (btn.icon || "none") === iOpt.value;
                return (
                  <button
                    key={iOpt.value}
                    type="button"
                    onClick={() => update(idx, { ...btn, icon: iOpt.value })}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                      active
                        ? "bg-[#046D2A] text-white border-[#046D2A]"
                        : "bg-white text-[#535862] border-[#E5E8DA] hover:border-[#8AC900]"
                    }`}
                  >
                    {iOpt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <FLabel>Link Destination Type</FLabel>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => update(idx, { ...btn, linkType: "page" })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  btn.linkType === "page"
                    ? "bg-[#F0F5DF] text-[#252D02] border-[#8AC900]"
                    : "bg-white text-[#535862] border-[#E5E8DA]"
                }`}
              >
                Report Chapter
              </button>
              <button
                type="button"
                onClick={() => update(idx, { ...btn, linkType: "url" })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  btn.linkType === "url"
                    ? "bg-[#F0F5DF] text-[#252D02] border-[#8AC900]"
                    : "bg-white text-[#535862] border-[#E5E8DA]"
                }`}
              >
                Custom / External URL
              </button>
            </div>

            {btn.linkType === "page" ? (
              <FriendlyPageLinkSelect
                label="Opens Chapter"
                value={btn.pageType || "introduction"}
                pages={pages}
                advancedMode={advancedMode}
                onChange={(pt) => update(idx, { ...btn, pageType: pt })}
              />
            ) : (
              <div className="space-y-2">
                <TextInput
                  value={btn.href || ""}
                  onChange={(v) => update(idx, { ...btn, href: v })}
                  placeholder="https://... or /reports/..."
                />
                <label className="inline-flex items-center gap-2 text-xs text-[#252D02] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(btn.openInNewTab)}
                    onChange={(e) =>
                      update(idx, { ...btn, openInNewTab: e.target.checked })
                    }
                    className="rounded border-[#E5E8DA]"
                  />
                  <span>Open link in a new tab</span>
                </label>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
