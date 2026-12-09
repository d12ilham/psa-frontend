"use client";

import React, { useState } from "react";
import {
  Image as ImageIcon,
  FileText,
  ExternalLink,
  Upload,
  X,
  Check,
  Palette,
  ChevronDown,
} from "lucide-react";
import type { LgBorderSide, LgStyleProps } from "@/lib/lgStyleHelpers";
import { useCmsBlockTheme } from "@/components/cms/CmsBlockThemeContext";
import {
  getMediaAssets,
  resolveCmsAssetUrl,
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
  const [uploadError, setUploadError] = useState("");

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
    setUploadError("");
    try {
      const asset = await uploadMediaAsset(file, "graphic");
      setUploaded((prev) => [asset, ...prev]);
      onChange(asset.url);
      setOpen(false);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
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
              src={resolveCmsAssetUrl(value)}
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
          {uploadError && (
            <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
              {uploadError}
            </p>
          )}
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
                            src={resolveCmsAssetUrl(asset.url)}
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

export function FriendlyPdfPicker({
  label,
  value,
  onChange,
  placeholder = "Paste PDF URL or upload a PDF...",
  disabled = false,
}: {
  label?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pdfs, setPdfs] = useState<CmsMediaAsset[]>([]);
  const [error, setError] = useState("");

  const toggleLibrary = async () => {
    const next = !libraryOpen;
    setLibraryOpen(next);
    if (next && pdfs.length === 0) {
      setLoading(true);
      try {
        setPdfs(await getMediaAssets("pdf"));
      } catch {
        // ignore if empty/unreachable
      } finally {
        setLoading(false);
      }
    }
  };

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || disabled) return;
    setUploading(true);
    setError("");
    try {
      const asset = await uploadMediaAsset(file, "pdf");
      setPdfs((prev) => [asset, ...prev]);
      onChange(asset.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const resolvedOpenUrl = value ? resolveCmsAssetUrl(value) : "";

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-[11px] font-bold uppercase text-[#535862]">
          {label}
        </label>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-[#E5E8DA] bg-white text-xs text-[#252D02] disabled:bg-gray-50"
        />
        {!disabled && (
          <>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#046D2A] hover:bg-[#035822] text-white text-xs font-bold cursor-pointer shrink-0 transition-colors">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? "Uploading..." : "Upload PDF"}</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleUploadPdf}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={toggleLibrary}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-[#B2DB79] bg-white hover:bg-[#F0F5DF] text-[#416102] text-xs font-bold cursor-pointer shrink-0 transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{libraryOpen ? "Hide Library" : "Library"}</span>
            </button>
          </>
        )}
        {resolvedOpenUrl && resolvedOpenUrl !== "#" && (
          <a
            href={resolvedOpenUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-[#535862] shrink-0"
            title="Open PDF in new tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      {error && (
        <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
          {error}
        </p>
      )}

      {libraryOpen && (
        <div className="p-3 rounded-xl border border-[#B2DB79] bg-[#F7F8F0] space-y-2 max-h-48 overflow-y-auto">
          {loading ? (
            <p className="text-xs text-[#535862] text-center py-2">
              Loading uploaded PDFs...
            </p>
          ) : pdfs.length === 0 ? (
            <p className="text-xs text-[#535862] text-center py-2">
              No PDFs uploaded yet. Use &ldquo;Upload PDF&rdquo; above.
            </p>
          ) : (
            pdfs.map((asset) => {
              const selected = value === asset.url;
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onChange(asset.url);
                    setLibraryOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left text-xs cursor-pointer transition-colors ${
                    selected
                      ? "bg-[#F0F5DF] border-[#046D2A] font-bold text-[#252D02]"
                      : "bg-white border-[#E5E8DA] hover:border-[#8AC900] text-[#252D02]"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0 truncate">
                    <FileText className="w-3.5 h-3.5 text-[#046D2A] shrink-0" />
                    <span className="truncate">{asset.originalName}</span>
                  </span>
                  <span className="text-[10px] text-[#535862] shrink-0">
                    {(asset.size / 1024).toFixed(0)} KB
                  </span>
                </button>
              );
            })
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

export const LG_THEME_COLORS = [
  { label: "Forest Green", hex: "#046D2A" },
  { label: "Light Olive", hex: "#9CAA54" },
  { label: "PSA Lime", hex: "#8AC900" },
  { label: "Notes Green", hex: "#598303" },
  { label: "Dark Olive", hex: "#252D02" },
  { label: "Charcoal", hex: "#252B37" },
  { label: "Body Grey", hex: "#535862" },
  { label: "Soft Border", hex: "#E5E8DA" },
  { label: "White", hex: "#FFFFFF" },
];

export function FriendlyThemeColorPicker({
  label,
  value,
  onChange,
  advancedMode = false,
}: {
  label: string;
  value?: string;
  onChange: (hex: string | undefined) => void;
  advancedMode?: boolean;
}) {
  const blockTheme = useCmsBlockTheme();
  const swatches =
    blockTheme.swatches && blockTheme.swatches.length > 0
      ? blockTheme.swatches
      : LG_THEME_COLORS;
  const current = value || "";
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-[11px] font-bold uppercase text-[#535862]">
          {label}
        </label>
        {current && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="text-[11px] font-bold text-[#598303] hover:underline cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {swatches.map((preset) => {
          const active = current.toLowerCase() === preset.hex.toLowerCase();
          const upper = preset.hex.toUpperCase();
          const isLight =
            upper === "#FFFFFF" ||
            upper === "#E5E8DA" ||
            upper === "#F0F0F7" ||
            upper === "#F7F1ED" ||
            upper === "#EED4C4" ||
            upper === "#B7C0DA" ||
            upper === "#F0F5DF";
          return (
            <button
              key={preset.hex}
              type="button"
              onClick={() => onChange(preset.hex)}
              title={`${preset.label} (${preset.hex})`}
              className={`w-7 h-7 rounded-full border inline-flex items-center justify-center cursor-pointer transition-transform ${
                active
                  ? "ring-2 ring-offset-1 ring-[#046D2A] scale-110 border-[#252D02]"
                  : "border-[#D5D7DA] hover:scale-105"
              }`}
              style={{ backgroundColor: preset.hex }}
            >
              {active && (
                <Check
                  className={`w-3.5 h-3.5 ${isLight ? "text-[#252D02]" : "text-white"}`}
                />
              )}
            </button>
          );
        })}

        <label
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#E5E8DA] bg-white hover:border-[#8AC900] text-[11px] font-bold text-[#252D02] cursor-pointer"
          title="Pick any custom colour"
        >
          <input
            type="color"
            value={
              /^#[0-9a-fA-F]{6}$/.test(current) ? current : blockTheme.primary
            }
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="w-4 h-4 rounded-full border-0 p-0 bg-transparent cursor-pointer"
          />
          <span>Custom</span>
        </label>

        {advancedMode && (
          <input
            type="text"
            value={current}
            onChange={(e) => onChange(e.target.value || undefined)}
            placeholder="Default"
            className="w-24 px-2.5 py-1 rounded-lg border border-[#E5E8DA] bg-white text-xs font-mono"
          />
        )}
      </div>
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
    <div className="space-y-1.5">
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
        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[#E5E8DA] bg-white text-xs font-bold text-[#252D02] cursor-pointer">
          <input
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#046D2A"}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="w-4 h-4 border-0 p-0 bg-transparent cursor-pointer"
          />
          <span>Custom</span>
        </label>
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

const BORDER_WIDTH_OPTIONS: Array<{ label: string; value: number | undefined }> = [
  { label: "Default", value: undefined },
  { label: "None", value: 0 },
  { label: "1px", value: 1 },
  { label: "2px", value: 2 },
  { label: "4px", value: 4 },
  { label: "8px", value: 8 },
  { label: "12px", value: 12 },
];

const BORDER_SIDE_OPTIONS: Array<{
  label: string;
  value: LgBorderSide | undefined;
}> = [
  { label: "Default", value: undefined },
  { label: "Full Box", value: "all" },
  { label: "Top Line", value: "top" },
  { label: "Left Line", value: "left" },
];

export const HEADING_SIZE_OPTIONS: Array<{
  label: string;
  value: string | undefined;
}> = [
  { label: "Default", value: undefined },
  { label: "SM", value: "16px" },
  { label: "MD", value: "20px" },
  { label: "LG", value: "24px" },
  { label: "XL", value: "30px" },
  { label: "2XL", value: "36px" },
  { label: "3XL", value: "42px" },
];

export const BODY_SIZE_OPTIONS: Array<{
  label: string;
  value: string | undefined;
}> = [
  { label: "Default", value: undefined },
  { label: "XS", value: "12px" },
  { label: "SM", value: "14px" },
  { label: "Base", value: "16px" },
  { label: "LG", value: "18px" },
  { label: "XL", value: "20px" },
];

export function FriendlyFontSizePicker({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value?: string;
  options: Array<{ label: string; value: string | undefined }>;
  onChange: (size: string | undefined) => void;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-[11px] font-bold uppercase text-[#535862]">
        {label}
      </label>
      <div className="flex flex-wrap gap-1">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.label}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                active
                  ? "bg-[#046D2A] text-white border-[#046D2A]"
                  : "bg-[#F7F8F0] hover:bg-[#F0F5DF] text-[#535862] border-[#E5E8DA] hover:border-[#8AC900]"
              }`}
              title={opt.value ? `Font size: ${opt.value}` : "Reset to default size"}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function FriendlyAppearancePanel({
  title = "Appearance: Border & Text Colours",
  value,
  showBorder = true,
  showEyebrowColor = false,
  showHeadingColor = true,
  showTextColor = true,
  defaultOpen = false,
  advancedMode = false,
  onChange,
}: {
  title?: string;
  value: LgStyleProps;
  showBorder?: boolean;
  showEyebrowColor?: boolean;
  showHeadingColor?: boolean;
  showTextColor?: boolean;
  defaultOpen?: boolean;
  advancedMode?: boolean;
  onChange: (next: LgStyleProps) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);

  const hasCustom = Boolean(
    value.borderColor ||
      value.borderWidth !== undefined ||
      value.borderSide ||
      value.eyebrowColor ||
      value.headingColor ||
      value.headingSize ||
      value.textColor ||
      value.textSize
  );

  const update = (patch: Partial<LgStyleProps>) => {
    const merged: LgStyleProps = { ...value, ...patch };
    onChange(merged);
  };

  return (
    <div className="rounded-xl border border-[#E5E8DA] bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-xs font-bold text-[#252D02] bg-[#F7F8F0] hover:bg-[#F0F5DF] cursor-pointer"
      >
        <span className="inline-flex items-center gap-2">
          <Palette className="w-3.5 h-3.5 text-[#598303]" />
          <span>{title}</span>
          {hasCustom && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#F0F5DF] border border-[#B2DB79] text-[10px] text-[#416102]">
              {value.borderColor && (
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: value.borderColor }}
                />
              )}
              {value.eyebrowColor && (
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: value.eyebrowColor }}
                />
              )}
              {value.headingColor && (
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: value.headingColor }}
                />
              )}
              {value.textColor && (
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: value.textColor }}
                />
              )}
              <span>Custom</span>
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#535862] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="p-3 border-t border-[#E5E8DA] space-y-3 bg-white">
          {hasCustom && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    borderColor: undefined,
                    borderWidth: undefined,
                    borderSide: undefined,
                    eyebrowColor: undefined,
                    headingColor: undefined,
                    headingSize: undefined,
                    textColor: undefined,
                    textSize: undefined,
                  })
                }
                className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
              >
                Reset All Styling
              </button>
            </div>
          )}

          {showBorder && (
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold uppercase text-[#535862]">
                  Border Width
                </label>
                <div className="flex flex-wrap gap-1">
                  {BORDER_WIDTH_OPTIONS.map((opt) => {
                    const active = value.borderWidth === opt.value;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => update({ borderWidth: opt.value })}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                          active
                            ? "bg-[#046D2A] text-white border-[#046D2A]"
                            : "bg-[#F7F8F0] hover:bg-[#F0F5DF] text-[#535862] border-[#E5E8DA] hover:border-[#8AC900]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold uppercase text-[#535862]">
                  Border Placement
                </label>
                <div className="flex flex-wrap gap-1">
                  {BORDER_SIDE_OPTIONS.map((opt) => {
                    const active = value.borderSide === opt.value;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => update({ borderSide: opt.value })}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                          active
                            ? "bg-[#046D2A] text-white border-[#046D2A]"
                            : "bg-[#F7F8F0] hover:bg-[#F0F5DF] text-[#535862] border-[#E5E8DA] hover:border-[#8AC900]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <FriendlyThemeColorPicker
                label="Border Colour"
                value={value.borderColor}
                advancedMode={advancedMode}
                onChange={(hex) => update({ borderColor: hex })}
              />
            </div>
          )}

          {showEyebrowColor && (
            <FriendlyThemeColorPicker
              label="Eyebrow Label Colour"
              value={value.eyebrowColor}
              advancedMode={advancedMode}
              onChange={(hex) => update({ eyebrowColor: hex })}
            />
          )}

          {showHeadingColor && (
            <div className="space-y-2.5">
              <FriendlyThemeColorPicker
                label="Heading Text Colour"
                value={value.headingColor}
                advancedMode={advancedMode}
                onChange={(hex) => update({ headingColor: hex })}
              />
              <FriendlyFontSizePicker
                label="Heading Font Size"
                value={value.headingSize}
                options={HEADING_SIZE_OPTIONS}
                onChange={(sz) => update({ headingSize: sz })}
              />
            </div>
          )}

          {showTextColor && (
            <div className="space-y-2.5">
              <FriendlyThemeColorPicker
                label="Body Text Colour"
                value={value.textColor}
                advancedMode={advancedMode}
                onChange={(hex) => update({ textColor: hex })}
              />
              <FriendlyFontSizePicker
                label="Body Font Size"
                value={value.textSize}
                options={BODY_SIZE_OPTIONS}
                onChange={(sz) => update({ textSize: sz })}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function SimpleRichTextTip() {
  return (
    <p className="text-[11px] text-[#535862] bg-[#F0F5DF]/70 border border-[#E5E8DA] rounded-lg px-3 py-2 break-words">
      <strong>Formatting tip:</strong> Wrap words in <code>*single stars*</code>{" "}
      for <em>italics</em>, <code>**double stars**</code> to highlight in green,
      or type <code>[[1]]</code> to insert a clickable footnote number.
    </p>
  );
}
