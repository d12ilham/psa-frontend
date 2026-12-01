"use client";

import React, { useState } from "react";
import { Image as ImageIcon, Upload, X, Check } from "lucide-react";
import {
  getMediaAssets,
  uploadMediaAsset,
  type CmsChapterPage,
  type CmsMediaAsset,
} from "@/lib/cmsApi";

export interface BuiltinAssetItem {
  label: string;
  path: string;
  group: string;
}

export const LG_BUILTIN_ASSETS: BuiltinAssetItem[] = [
  // Introduction cards & banners
  { label: "Executive Summary Icon", path: "/images/reports/introduction/Executive.svg", group: "Introduction" },
  { label: "Drivers of Change Icon", path: "/images/reports/introduction/Drivers.svg", group: "Introduction" },
  { label: "Industry Overview Icon", path: "/images/reports/introduction/Overview.svg", group: "Introduction" },
  { label: "Workforce Insights Icon", path: "/images/reports/introduction/Insights.svg", group: "Introduction" },
  { label: "Workforce Strategies Icon", path: "/images/reports/introduction/Strategies.svg", group: "Introduction" },
  { label: "Looking Forward Icon", path: "/images/reports/introduction/Summary.svg", group: "Introduction" },
  { label: "About PSA Icon", path: "/images/reports/introduction/About.svg", group: "Introduction" },
  { label: "Methodology Icon", path: "/images/reports/introduction/Methodology.svg", group: "Introduction" },

  // About PSA
  { label: "Green Wave Graphic (Right)", path: "/images/wave-right.png", group: "About & Landing" },
  { label: "Green Wave Graphic (Left)", path: "/images/wave-left.png", group: "About & Landing" },
  { label: "Working in Partnership", path: "/images/reports/about/working-in-partnership.svg", group: "About PSA" },
  { label: "Workforce Planning", path: "/images/reports/about/Workforce.svg", group: "About PSA" },
  { label: "Training Product Development", path: "/images/reports/about/Training.svg", group: "About PSA" },
  { label: "Implementation & Monitoring", path: "/images/reports/about/Supports.svg", group: "About PSA" },
  { label: "Industry Stewardship", path: "/images/reports/about/Industry.svg", group: "About PSA" },
  { label: "Our Commitment", path: "/images/reports/about/Commitment.svg", group: "About PSA" },

  // Methodology
  { label: "Data Sources (Step)", path: "/images/reports/methodology/Data-sources.svg", group: "Methodology" },
  { label: "National Survey (Step)", path: "/images/reports/methodology/National-survey.svg", group: "Methodology" },
  { label: "Workshops (Step)", path: "/images/reports/methodology/Workshops.svg", group: "Methodology" },
  { label: "Representatives (Step)", path: "/images/reports/methodology/Representatives.svg", group: "Methodology" },
  { label: "Governance (Step)", path: "/images/reports/methodology/Governance.svg", group: "Methodology" },
  { label: "Industry-Sector Representatives", path: "/images/reports/methodology/industry-sector representatives.svg", group: "Methodology" },
  { label: "Data Sources (Bottom Card)", path: "/images/reports/methodology/Data-sources-bottom.svg", group: "Methodology" },
  { label: "With Thanks (Bottom Card)", path: "/images/reports/methodology/With-thanks.svg", group: "Methodology" },

  // Executive Summary & Banners
  { label: "Flow 1 — Workforce", path: "/images/reports/executive-summary/flow-1-workforce.png", group: "Executive Summary" },
  { label: "Flow 2 — Insights", path: "/images/reports/executive-summary/flow-2-insights.png", group: "Executive Summary" },
  { label: "Flow 3 — Strategies", path: "/images/reports/executive-summary/flow-3-strategies.png", group: "Executive Summary" },
  { label: "Flow 4 — Looking Forward", path: "/images/reports/executive-summary/flow-4-forward.png", group: "Executive Summary" },
  { label: "Drivers of Change Badge", path: "/images/drivers-of-change-icon.svg", group: "Executive Summary" },
  { label: "Workforce Insights Badge", path: "/images/work-force.svg", group: "Executive Summary" },
  { label: "Proposed Strategies Badge", path: "/images/stratergies.svg", group: "Executive Summary" },
  { label: "2027 & Beyond Badge", path: "/images/2027-and-beyond.svg", group: "Executive Summary" },

  // Drivers of Change & Megatrends
  { label: "Drivers of Change Diagram", path: "/images/reports/drivers-of-change-diagram.png", group: "Drivers & Megatrends" },
  { label: "Limitations in Career Pathways", path: "/images/reports/drivers-of-change/Limitations.svg", group: "Drivers & Megatrends" },
  { label: "Climate Change", path: "/images/reports/drivers-of-change/Climate.svg", group: "Drivers & Megatrends" },
  { label: "Competition for Labour", path: "/images/reports/drivers-of-change/Competition.svg", group: "Drivers & Megatrends" },
  { label: "Expansion of Core Duties", path: "/images/reports/drivers-of-change/Expansion.svg", group: "Drivers & Megatrends" },
  { label: "Diversity & Inclusion", path: "/images/reports/drivers-of-change/Diversity.svg", group: "Drivers & Megatrends" },
  { label: "Demographic Shifts", path: "/images/reports/drivers-of-change/Demographic.svg", group: "Drivers & Megatrends" },
  { label: "Technological Development", path: "/images/reports/drivers-of-change/Technological.svg", group: "Drivers & Megatrends" },
  { label: "Recruitment & Retention", path: "/images/reports/drivers-of-change/Recruitment.svg", group: "Drivers & Megatrends" },
  { label: "Public Trust & Perceptions", path: "/images/reports/drivers-of-change/Public.svg", group: "Drivers & Megatrends" },

  // Industry Overview & Profile
  { label: "Industry Overview Hero", path: "/images/reports/industry-overview/hero.svg", group: "Industry Overview" },
  { label: "Stat — Local Councils", path: "/images/reports/industry-overview/item1.svg", group: "Industry Overview" },
  { label: "Stat — Regional/Urban Split", path: "/images/reports/industry-overview/item2.svg", group: "Industry Overview" },
  { label: "Stat — Employees", path: "/images/reports/industry-overview/item3.svg", group: "Industry Overview" },
  { label: "Stat — Occupations", path: "/images/reports/industry-overview/item4.svg", group: "Industry Overview" },
  { label: "Multidisciplinary Workforce", path: "/images/reports/industry-overview/multidisciplinary.svg", group: "Industry Overview" },
  { label: "Industry Profile Hero", path: "/images/reports/industry-profile/hero.png", group: "Industry Profile" },
  { label: "Asset Stat — Roads (%)", path: "/images/reports/industry-profile/item-2.svg", group: "Industry Profile" },
  { label: "Asset Stat — Value ($)", path: "/images/reports/industry-profile/item-3.svg", group: "Industry Profile" },

  // Insights, Strategies, Looking Forward & Downloads
  { label: "Workforce Insights Hero", path: "/images/reports/workforce-insights.png", group: "Insights & Strategies" },
  { label: "Diverse Workforce Icon", path: "/images/frame-6.svg", group: "Insights & Strategies" },
  { label: "Industry Insight Lightbulb", path: "/images/frame-7.svg", group: "Insights & Strategies" },
  { label: "2026 Strategies Hero", path: "/images/hero-graphic-2026.png", group: "Insights & Strategies" },
  { label: "Access to Training Icon", path: "/images/frame-teacher.svg", group: "Insights & Strategies" },
  { label: "Skills Gaps Icon", path: "/images/frame-briefcase.svg", group: "Insights & Strategies" },
  { label: "Resourcing Icon", path: "/images/frame-search.svg", group: "Insights & Strategies" },
  { label: "Existing Strategies Hero", path: "/images/hero-graphic-existing.png", group: "Insights & Strategies" },
  { label: "Federal Initiatives Hero", path: "/images/hero-graphic-federal.png", group: "Insights & Strategies" },
  { label: "Looking Forward Hero", path: "/images/hero-graphic-looking-forward.png", group: "Looking Forward & Downloads" },
  { label: "Line of Inquiry 1", path: "/images/inquiry-1.svg", group: "Looking Forward & Downloads" },
  { label: "Line of Inquiry 2", path: "/images/inquiry-2.svg", group: "Looking Forward & Downloads" },
  { label: "Continuing Inquiry", path: "/images/inquiry-continuing.svg", group: "Looking Forward & Downloads" },
  { label: "Downloads Hero Graphic", path: "/images/hero-graphic-downloads.png", group: "Looking Forward & Downloads" },
  { label: "Full Report PDF Icon", path: "/images/downloads-full-report-icon.png", group: "Looking Forward & Downloads" },
];

export function FriendlyImagePicker({
  label,
  value,
  onChange,
  advancedMode = false,
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  advancedMode?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"builtin" | "uploaded">("builtin");
  const [search, setSearch] = useState("");
  const [uploaded, setUploaded] = useState<CmsMediaAsset[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [uploading, setUploading] = useState(false);

  const matchedAsset = LG_BUILTIN_ASSETS.find((a) => a.path === value);
  const displayName =
    matchedAsset?.label ||
    (value ? value.split("/").pop() || value : "No image selected");

  const openPicker = async () => {
    const next = !open;
    setOpen(next);
    if (next && uploaded.length === 0) {
      setLoadingMedia(true);
      try {
        const list = await getMediaAssets();
        setUploaded(list);
      } catch {
        // Ignore if not loaded; built-ins still work
      } finally {
        setLoadingMedia(false);
      }
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const asset = await uploadMediaAsset(file, "graphic");
      setUploaded((prev) => [asset, ...prev]);
      onChange(asset.url);
      setOpen(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const filteredBuiltin = LG_BUILTIN_ASSETS.filter(
    (a) =>
      !search.trim() ||
      a.label.toLowerCase().includes(search.toLowerCase()) ||
      a.group.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-bold uppercase text-[#535862]">
        {label}
      </label>
      <div className="flex items-center gap-3 p-2.5 rounded-xl border border-[#E5E8DA] bg-white">
        <div className="w-11 h-11 rounded-lg bg-[#FAFAF0] border border-[#E5E8DA] flex items-center justify-center shrink-0 overflow-hidden">
          {value ? (
            <img
              src={value}
              alt={displayName}
              className="w-9 h-9 object-contain"
            />
          ) : (
            <ImageIcon className="w-5 h-5 text-[#9CAA54]" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-bold text-[#252D02] truncate">
            {displayName}
          </div>
          {advancedMode && value && (
            <div className="text-[10px] font-mono text-[#535862] truncate">
              {value}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={openPicker}
          className="px-3 py-1.5 rounded-full bg-[#F0F5DF] hover:bg-[#8AC900] text-[#252D02] text-xs font-bold border border-[#B2DB79] cursor-pointer shrink-0 transition-colors"
        >
          {open ? "Close" : "Change"}
        </button>
      </div>

      {open && (
        <div className="p-3 rounded-xl border border-[#B2DB79] bg-[#FAFAF0] space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-full bg-white p-0.5 border border-[#E5E8DA]">
              <button
                type="button"
                onClick={() => setTab("builtin")}
                className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  tab === "builtin"
                    ? "bg-[#8AC900] text-[#252D02]"
                    : "text-[#535862]"
                }`}
              >
                Built-in Icons &amp; Graphics
              </button>
              <button
                type="button"
                onClick={async () => {
                  setTab("uploaded");
                  setLoadingMedia(true);
                  try {
                    setUploaded(await getMediaAssets());
                  } catch {
                    // noop
                  } finally {
                    setLoadingMedia(false);
                  }
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  tab === "uploaded"
                    ? "bg-[#8AC900] text-[#252D02]"
                    : "text-[#535862]"
                }`}
              >
                Uploaded Media
              </button>
            </div>
            <label className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#046D2A] text-white text-[11px] font-bold cursor-pointer hover:opacity-90">
              <Upload className="w-3 h-3" />
              <span>{uploading ? "Uploading..." : "Upload New"}</span>
              <input
                type="file"
                accept="image/*,.svg"
                onChange={handleUpload}
                className="hidden"
              />
            </label>
          </div>

          {tab === "builtin" ? (
            <>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search icons or graphics..."
                className="w-full px-3 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs"
              />
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-1">
                {filteredBuiltin.map((item) => {
                  const selected = value === item.path;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        onChange(item.path);
                        setOpen(false);
                      }}
                      className={`p-2 rounded-lg border text-center flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                        selected
                          ? "bg-[#F0F5DF] border-[#046D2A] ring-1 ring-[#046D2A]"
                          : "bg-white border-[#E5E8DA] hover:border-[#8AC900]"
                      }`}
                    >
                      <img
                        src={item.path}
                        alt={item.label}
                        className="w-8 h-8 object-contain"
                      />
                      <span className="text-[10px] font-semibold text-[#252D02] leading-tight line-clamp-2">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="max-h-56 overflow-y-auto space-y-1.5">
              {loadingMedia ? (
                <p className="text-xs text-[#535862] py-4 text-center">
                  Loading media library...
                </p>
              ) : uploaded.filter((m) => m.mimeType.startsWith("image/"))
                  .length === 0 ? (
                <p className="text-xs text-[#535862] py-4 text-center">
                  No uploaded images yet. Click &ldquo;Upload New&rdquo; above.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {uploaded
                    .filter((m) => m.mimeType.startsWith("image/"))
                    .map((asset) => {
                      const selected = value === asset.url;
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => {
                            onChange(asset.url);
                            setOpen(false);
                          }}
                          className={`p-2 rounded-lg border text-center flex flex-col items-center gap-1 cursor-pointer ${
                            selected
                              ? "bg-[#F0F5DF] border-[#046D2A]"
                              : "bg-white border-[#E5E8DA] hover:border-[#8AC900]"
                          }`}
                        >
                          <img
                            src={asset.url}
                            alt={asset.originalName}
                            className="w-9 h-9 object-contain"
                          />
                          <span className="text-[10px] font-semibold text-[#252D02] truncate w-full">
                            {asset.originalName}
                          </span>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {advancedMode && (
            <div className="pt-2 border-t border-[#E5E8DA] flex items-center gap-2">
              <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="/images/..."
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg border border-[#E5E8DA] bg-white text-[#535862] cursor-pointer"
                aria-label="Done"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function FriendlyPageLinkSelect({
  label,
  value,
  pages,
  onChange,
  advancedMode = false,
}: {
  label: string;
  value: string;
  pages: CmsChapterPage[];
  onChange: (nextPageType: string) => void;
  advancedMode?: boolean;
}) {
  const knownTypes = new Set(pages.map((p) => p.pageType));
  return (
    <div className="space-y-1">
      <label className="block text-[11px] font-bold uppercase text-[#535862]">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] bg-white text-sm text-[#252D02]"
      >
        {!value && <option value="">Choose destination page...</option>}
        {value && !knownTypes.has(value) && (
          <option value={value}>{value}</option>
        )}
        {pages
          .filter((p) => p.pageType !== "transition")
          .map((p) => (
            <option key={p.id} value={p.pageType}>
              {p.title}
              {advancedMode ? ` (${p.pageType})` : ""}
            </option>
          ))}
      </select>
    </div>
  );
}

const COLOR_PRESETS = [
  { label: "Light Olive", hex: "#9CAA54" },
  { label: "Forest Green", hex: "#046D2A" },
  { label: "PSA Lime", hex: "#8AC900" },
];

export function FriendlyColorPresetPicker({
  label,
  value,
  onChange,
  advancedMode = false,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  advancedMode?: boolean;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-[11px] font-bold uppercase text-[#535862]">
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        {COLOR_PRESETS.map((preset) => {
          const active = value.toLowerCase() === preset.hex.toLowerCase();
          return (
            <button
              key={preset.hex}
              type="button"
              onClick={() => onChange(preset.hex)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold cursor-pointer transition-all ${
                active
                  ? "border-[#252D02] bg-[#F0F5DF] text-[#252D02] shadow-xs"
                  : "border-[#E5E8DA] bg-white text-[#535862] hover:border-[#8AC900]"
              }`}
            >
              <span
                className="w-3.5 h-3.5 rounded-full inline-flex items-center justify-center shrink-0"
                style={{ backgroundColor: preset.hex }}
              >
                {active && <Check className="w-2.5 h-2.5 text-white" />}
              </span>
              <span>{preset.label}</span>
            </button>
          );
        })}
        {advancedMode && (
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="#046D2A"
            className="w-24 px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs font-mono"
          />
        )}
      </div>
    </div>
  );
}

export function SimpleRichTextTip() {
  return (
    <p className="text-[11px] text-[#535862] bg-[#F0F5DF]/70 border border-[#E5E8DA] rounded-lg px-3 py-2">
      <strong>Formatting tip:</strong> Wrap words in <code>*single stars*</code>{" "}
      for <em>italics</em>, <code>**double stars**</code> to highlight in green,
      or type <code>[[1]]</code> to insert a clickable footnote number.
    </p>
  );
}
