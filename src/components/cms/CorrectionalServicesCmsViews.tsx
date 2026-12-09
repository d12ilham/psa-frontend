"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  CircleDollarSign,
  Compass,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Landmark,
  Languages,
  Lightbulb,
  MapPin,
  MapPinned,
  MessageSquareText,
  Plus,
  ShieldCheck,
  Target,
  TrendingUp,
  UserRound,
  Users,
  UsersRound,
} from "lucide-react";
import AnimatedCounter from "@/components/common/AnimatedCounter";
import CorrectionalServicesReportUtilityRow from "@/components/reports/correctional-services/CorrectionalServicesReportUtilityRow";
import ReportNavButtons from "@/components/layout/ReportNavButtons";
import { EditableBlock, useVisualEdit } from "@/components/cms/VisualEditContext";
import {
  LgBuilderContentProvider,
  LgCustomSectionSlot,
} from "@/components/cms/LgCustomBlocksRenderer";
import {
  LgHeroActionButtons,
  LgRichInline,
} from "@/components/cms/LgHeroActionButtons";
import { UniversalCustomPageView } from "@/components/cms/UniversalCustomPageView";
import {
  CsCompactGroupedColumns,
  CsExpenditureMap,
  CsFacilitiesMap,
  CsHorizontalBarChart,
  CsInsightArtwork,
  CsLineChart,
  CsWideGroupedBarChart,
  type CsBarGroup,
  type CsBarSeries,
  type CsFacilityJurisdiction,
  type CsHorizontalRow,
} from "@/components/cms/CorrectionalServicesCharts";
import { getHiddenSections } from "@/lib/lgCustomBlocks";
import {
  getDefaultIntroHeroButtons,
  getLgEyebrowColorStyle,
  resolveLgHeroButtons,
} from "@/lib/lgHeroButtons";
import {
  getLgBorderStyle,
  getLgHeadingStyle,
  getLgTextStyle,
  getSectionStyleObj,
  mergeStyleProps,
} from "@/lib/lgStyleHelpers";
import {
  resolveCmsAssetUrl,
  sanitizeHref,
  type CmsFootnote,
  type PublicReportPageResponse,
} from "@/lib/cmsApi";

export const CS_CUSTOM_UTILITY_PAGES = new Set(["about", "downloads"]);

type JsonObj = Record<string, unknown>;

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function num(v: unknown, fallback = 0): number {
  return typeof v === "number" && !Number.isNaN(v) ? v : fallback;
}

function arr<T = JsonObj>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

/**
 * Scroll-reveal hook using IntersectionObserver with automatic immediate reveal
 * under prefers-reduced-motion or inside Visual Studio preview.
 */
function useCsReveal(threshold = 0.08) {
  const { enabled: isVisualEditing } = useVisualEdit();
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isVisualEditing) {
      setVisible(true);
      return;
    }
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(node);
    const fallback = window.setTimeout(() => setVisible(true), 600);
    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, [isVisualEditing, threshold]);

  return { ref, visible };
}

function parseCsCounterTarget(val: unknown): {
  isNumeric: boolean;
  target: number;
  formatNumber: boolean;
} {
  if (typeof val === "number" && !Number.isNaN(val)) {
    return { isNumeric: true, target: val, formatNumber: val >= 1000 };
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (/^\d{1,3}(,\d{3})*$/.test(trimmed)) {
      const n = Number(trimmed.replace(/,/g, ""));
      if (!Number.isNaN(n)) {
        return { isNumeric: true, target: n, formatNumber: trimmed.includes(",") || n >= 1000 };
      }
    }
  }
  return { isNumeric: false, target: 0, formatNumber: false };
}

function CsLucideIcon({
  name,
  className = "w-6 h-6",
  strokeWidth = 1.6,
}: {
  name?: string;
  className?: string;
  strokeWidth?: number;
}) {
  const n = (name || "").toLowerCase();
  const props = { className, strokeWidth, "aria-hidden": true as const };
  if (n.includes("landmark")) return <Landmark {...props} />;
  if (n.includes("dollar") || n.includes("circle-dollar"))
    return <CircleDollarSign {...props} />;
  if (n.includes("building")) return <Building2 {...props} />;
  if (n.includes("briefcase")) return <BriefcaseBusiness {...props} />;
  if (n.includes("users-round") || n.includes("usersround"))
    return <UsersRound {...props} />;
  if (n.includes("brain")) return <BrainCircuit {...props} />;
  if (n.includes("map-pin") || n.includes("mappin")) return <MapPin {...props} />;
  if (n.includes("map")) return <MapPinned {...props} />;
  if (n.includes("language")) return <Languages {...props} />;
  if (n.includes("compass")) return <Compass {...props} />;
  if (n.includes("globe")) return <Globe {...props} />;
  if (n.includes("lightbulb")) return <Lightbulb {...props} />;
  if (n.includes("target")) return <Target {...props} />;
  if (n.includes("trend")) return <TrendingUp {...props} />;
  if (n.includes("shield")) return <ShieldCheck {...props} />;
  if (n.includes("user")) return <Users {...props} />;
  return <FileText {...props} />;
}

function CsSourcesCard({
  footnotes,
  heading = "Sources",
  badgeColor = "#598303",
  badgeTextColor = "#FFFFFF",
  twoColumns = false,
}: {
  footnotes: CmsFootnote[];
  heading?: string;
  badgeColor?: string;
  badgeTextColor?: string;
  twoColumns?: boolean;
}) {
  const { enabled, onSelectSection } = useVisualEdit();
  if (!footnotes || footnotes.length === 0) {
    if (!enabled) return null;
    return (
      <EditableBlock sectionId="footnotes" label="Sources & Footnotes">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onSelectSection("footnotes");
          }}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-dashed border-[#B4B9D3] bg-white hover:bg-[#F0F1F9] text-xs font-semibold text-[#424996] cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Sources &amp; Footnotes (0)</span>
          <Plus className="w-3.5 h-3.5" />
        </button>
      </EditableBlock>
    );
  }

  const renderRow = (fn: CmsFootnote, idx: number) => (
    <div
      key={`${fn.number}-${idx}`}
      id={`footnote-${fn.number}`}
      className="flex items-start gap-3 text-xs sm:text-sm leading-6 text-[#535862] scroll-mt-24"
    >
      <span
        className="grid size-5 shrink-0 place-items-center rounded-full text-xs font-semibold mt-0.5"
        style={{ backgroundColor: badgeColor, color: badgeTextColor }}
      >
        {fn.number}
      </span>
      <div className="flex-1 min-w-0">
        {fn.sourceName && (
          <em className="font-semibold italic text-[#252D02]">
            {fn.sourceName}
          </em>
        )}
        {fn.text ? (
          <span>
            {fn.sourceName ? " — " : ""}
            <LgRichInline text={fn.text} />
          </span>
        ) : null}
        {fn.url && (
          <>
            {" "}
            <a
              href={sanitizeHref(fn.url)}
              target={fn.openInNewTab === false ? "_self" : "_blank"}
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold underline text-[#424996]"
            >
              <span>View source</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </>
        )}
      </div>
    </div>
  );

  return (
    <EditableBlock sectionId="footnotes" label="Sources & Footnotes">
      <section
        data-report-sources
        aria-label={heading}
        className="rounded-[14px] border border-[#E9EAEB] bg-white p-6 space-y-4"
      >
        <h2 className="text-xl sm:text-2xl font-semibold text-[#252D02]">
          {heading}
        </h2>
        {twoColumns ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              {footnotes.filter((_, i) => i % 2 === 0).map(renderRow)}
            </div>
            <div className="space-y-3">
              {footnotes.filter((_, i) => i % 2 === 1).map(renderRow)}
            </div>
          </div>
        ) : (
          <div className="space-y-3">{footnotes.map(renderRow)}</div>
        )}
      </section>
    </EditableBlock>
  );
}

/* ── 1. INTRODUCTION ── */

function CsIntroductionView({
  data,
  content,
  onNavigate,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
  onNavigate: (pt: string) => void;
}) {
  const hidden = getHiddenSections(content);
  const heroStyle = getSectionStyleObj(content, "hero");
  const glanceStyle = getSectionStyleObj(content, "glance");
  const structureStyle = getSectionStyleObj(content, "structure");

  const eyebrow = str(content.eyebrow, "Introduction");
  const titleLine1 = str(content.titleLine1, `${data.report.year} Correctional Services`);
  const titleLine2 = str(content.titleLine2, "Workforce Insights Report");
  const paragraphs = arr<string>(content.paragraphs);
  const heroButtons = resolveLgHeroButtons(content, [
    {
      label: `Download ${data.report.year} PDF`,
      variant: "dark",
      icon: "download",
      linkType: "page",
      pageType: "downloads",
    },
    {
      label: "Previous Report",
      variant: "outline-green",
      linkType: "page",
      pageType: "downloads",
    },
    {
      label: "PSA Website",
      variant: "outline-white",
      linkType: "url",
      href: data.report.psaSectorPageUrl || "https://publicskillsaustralia.org.au",
      openInNewTab: true,
    },
  ]);

  const glanceTitle = str(content.glanceTitle, "THIS REPORT AT A GLANCE");
  const glanceGroups = arr<JsonObj>(content.glanceGroups);
  const structureHeading = str(content.structureHeading, "The Digital Report Structure");
  const structureSubtitle = str(content.structureSubtitle, "Six parts - select any to explore it");
  const structureCards = arr<JsonObj>(content.structureCards);
  const bottomBanners = arr<JsonObj>(content.bottomBanners);
  const { ref: structureRef, visible: isStructureVisible } = useCsReveal(0.08);
  const { ref: bannersRef, visible: isBannersVisible } = useCsReveal(0.08);

  return (
    <div className="space-y-6">
      <LgCustomSectionSlot anchor="__top__" />
      <LgCustomSectionSlot anchor="hero" placement="before" showAddButton={false} />

      {(!hidden.includes("hero") || !hidden.includes("glance")) && (
        <section className="bg-white border border-[#E9EAEB] rounded-2xl p-6 flex flex-col lg:flex-row items-start gap-8 xl:gap-[100px]">
          {!hidden.includes("hero") && (
            <div className="flex-1 flex flex-col justify-between space-y-6">
              <EditableBlock sectionId="hero" label="Hero & Action Buttons">
                <div
                  style={getLgBorderStyle(heroStyle, "all")}
                  className="space-y-4 rounded-xl"
                >
                  <div className="animate-slide-up space-y-2">
                    <span
                      style={getLgEyebrowColorStyle(
                        { ...content, ...heroStyle },
                        { color: "#598303" }
                      )}
                      className="text-xs font-semibold text-[#598303] uppercase block"
                    >
                      {eyebrow}
                    </span>
                    <h1
                      style={getLgHeadingStyle(heroStyle)}
                      className="max-w-[760px] text-3xl font-bold leading-tight text-[#252D02] sm:text-4xl"
                    >
                      <span className="lg:block">{titleLine1}</span>{" "}
                      <span className="lg:block lg:whitespace-nowrap">{titleLine2}</span>
                    </h1>
                  </div>
                  <div className="space-y-3 animate-slide-up-delay">
                    {paragraphs.map((p, i) => (
                      <p
                        key={i}
                        style={getLgTextStyle(heroStyle)}
                        className="text-xs sm:text-sm text-[#535862] leading-relaxed font-normal"
                      >
                        <LgRichInline text={p} />
                      </p>
                    ))}
                  </div>
                  <LgHeroActionButtons buttons={heroButtons} onNavigate={onNavigate} />
                </div>
              </EditableBlock>
            </div>
          )}

          {!hidden.includes("glance") && (
            <aside className="w-full lg:w-[360px] xl:w-[444px] lg:shrink-0 self-start animate-zoom-in">
              <EditableBlock sectionId="glance" label="At A Glance Stats">
                <div
                  data-report-surface="neutral"
                  style={getLgBorderStyle(glanceStyle, "all")}
                  className="bg-[#E8E9EF] border border-[#B4B9D3] rounded-2xl p-5 space-y-4"
                >
                  <span className="text-xs font-semibold text-[#424996] uppercase mb-4 block">
                    {glanceTitle}
                  </span>
                  <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                    {glanceGroups.map((grp, gi) => {
                      const metrics = arr<JsonObj>(grp.metrics);
                      const grpStyle = mergeStyleProps(glanceStyle, grp);
                      return (
                        <div
                          key={gi}
                          style={getLgBorderStyle(grpStyle, "all")}
                          className={`min-w-0 bg-white rounded-xl p-4 border border-[#DDE2F0] transition-all duration-300 hover:border-[#9DA8D0] hover:shadow-xs ${
                            metrics.length > 1
                              ? "grid grid-cols-2 items-start gap-4"
                              : "flex flex-col items-start justify-start"
                          }`}
                        >
                          {metrics.map((m, mi) => {
                            const parsed = parseCsCounterTarget(m.value);
                            return (
                              <div key={mi} className="flex flex-col items-start">
                                <span
                                  style={getLgHeadingStyle(grpStyle)}
                                  className="text-2xl font-bold text-[#424996]"
                                >
                                  {parsed.isNumeric ? (
                                    <AnimatedCounter
                                      target={parsed.target}
                                      formatNumber={Boolean(
                                        m.formatNumber ?? parsed.formatNumber
                                      )}
                                    />
                                  ) : (
                                    str(m.value)
                                  )}
                                </span>
                                <span
                                  style={getLgTextStyle(grpStyle)}
                                  className="text-xs font-semibold text-gray600 mt-2 leading-tight whitespace-pre-line"
                                >
                                  {str(m.label)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </EditableBlock>
            </aside>
          )}
        </section>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="glance" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="structure" placement="before" />

      {!hidden.includes("structure") && (
        <EditableBlock sectionId="structure" label="Report Structure Cards">
          <section ref={structureRef} id="structure" className="space-y-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between border-b border-[#D5D7DA] pb-3">
              <h2
                style={getLgHeadingStyle(structureStyle)}
                className="text-xl sm:text-2xl font-bold text-[#252D02]"
              >
                {structureHeading}
              </h2>
              <p className="text-sm leading-6 text-[#535862]">{structureSubtitle}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {structureCards.map((card, i) => {
                const cStyle = mergeStyleProps(structureStyle, card);
                const tags = arr<string>(card.tags);
                const targetPt = str(card.pageType || card.path, "executive_summary");
                return (
                  <article
                    key={i}
                    onClick={() => onNavigate(targetPt)}
                    style={{
                      ...getLgBorderStyle(cStyle, "top"),
                      ...(isStructureVisible
                        ? { animationDelay: `${i * 0.08 + 0.08}s` }
                        : undefined),
                    }}
                    className={`relative bg-white rounded-2xl border border-[#E9EAEB] border-t-12 border-t-[#424996] p-6 flex flex-col justify-between space-y-6 cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-2 hover:border-[#424996] hover:shadow-md ${
                      isStructureVisible
                        ? "animate-card-entrance"
                        : "opacity-0 translate-y-6"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-5">
                      <div className="flex-1 space-y-3">
                        <h3
                          style={getLgHeadingStyle(cStyle)}
                          className="text-xl font-bold text-[#252D02] leading-snug mt-1"
                        >
                          {str(card.title)}
                        </h3>
                        {str(card.subtitle) && (
                          <p className="text-xs font-medium text-[#424996] leading-relaxed">
                            {str(card.subtitle)}
                          </p>
                        )}
                        <p
                          style={getLgTextStyle(cStyle)}
                          className="text-xs text-[#535862] leading-relaxed"
                        >
                          <LgRichInline text={str(card.description)} />
                        </p>
                        {tags.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-2">
                            {tags.map((tag) => (
                              <span
                                key={tag}
                                className="bg-[rgba(66,73,150,0.1)] text-[#424996] text-[10px] font-bold px-3 py-1 rounded-full"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      {str(card.icon) && (
                        <img
                          src={resolveCmsAssetUrl(str(card.icon))}
                          alt=""
                          className="w-14 h-14 shrink-0 object-contain animate-zoom-in"
                        />
                      )}
                    </div>
                    <button
                      data-report-action="primary"
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate(targetPt);
                      }}
                      className="bg-[#8AC900] hover:bg-[#B2DB79] text-[#252D02] font-bold text-xs px-5 py-2 rounded-full flex w-fit items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <span>{str(card.buttonLabel, "Explore")}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="structure" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="banners" placement="before" />

      {!hidden.includes("banners") && bottomBanners.length > 0 && (
        <EditableBlock sectionId="banners" label="About & Methodology Banners">
          <section ref={bannersRef} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {bottomBanners.map((b, i) => (
              <div
                data-report-surface="neutral"
                key={i}
                style={
                  isBannersVisible
                    ? { animationDelay: `${i * 0.1 + 0.05}s` }
                    : undefined
                }
                className={`bg-[#F0F5DF] border border-[#E9EAEB] rounded-2xl p-5 flex items-center justify-between gap-4 transition-all duration-300 hover:shadow-xs ${
                  isBannersVisible ? "animate-card-entrance" : "opacity-0 translate-y-6"
                }`}
              >
                <div className="flex items-center gap-4">
                  {str(b.icon) && (
                    <img
                      src={resolveCmsAssetUrl(str(b.icon))}
                      alt=""
                      className="w-12 h-12 shrink-0 object-contain animate-zoom-in"
                    />
                  )}
                  <div className="flex flex-col gap-2">
                    <h4 className="font-bold text-sm text-[#252D02]">
                      {str(b.title)}
                    </h4>
                    <p className="text-xs text-[#535862]">
                      {str(b.description)}
                    </p>
                  </div>
                </div>
                <button
                  data-report-action="primary"
                  type="button"
                  onClick={() => onNavigate(str(b.pageType || b.path, "about"))}
                  className="bg-[#8AC900] hover:bg-[#B2DB79] text-[#252D02] font-bold text-xs px-4 py-2 rounded-full flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                >
                  <span>{str(b.buttonLabel, "View")}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="banners" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
    </div>
  );
}

/* ── 2. ABOUT PSA (GLOBAL_PSA GREEN) ── */

function CsAboutView({
  data,
  content,
  onNavigate,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
  onNavigate: (pt: string) => void;
}) {
  const hidden = getHiddenSections(content);
  const heroStyle = getSectionStyleObj(content, "hero");
  const cardsStyle = getSectionStyleObj(content, "cards");
  const commitStyle = getSectionStyleObj(content, "commitment");
  const cards = arr<JsonObj>(content.cards);
  const partner = (content.partnerCard as JsonObj) || {};
  const commit = (content.commitment as JsonObj) || {};
  const fnNotes = data.page.footnotes || [];
  const { ref: undertakesRef, visible: isUndertakesVisible } = useCsReveal(0.08);
  const { ref: commitRef, visible: isCommitVisible } = useCsReveal(0.08);

  return (
    <div className="flex flex-col gap-8">
      <CorrectionalServicesReportUtilityRow>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            data-report-action="secondary"
            type="button"
            onClick={() => onNavigate("introduction")}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[#B2DB79] bg-[#FAFAF0] px-5 text-sm font-bold text-[#598303] transition-colors hover:bg-[#F0F5DF] cursor-pointer"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to Introduction</span>
          </button>
          <button
            data-report-action="primary"
            type="button"
            onClick={() => onNavigate("methodology")}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#8AC900] px-5 text-sm font-bold text-[#252D02] transition-colors hover:bg-[#79B600] cursor-pointer"
          >
            <span>Next Section: Methodology</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </CorrectionalServicesReportUtilityRow>

      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="About Hero & Partnership">
          <section
            style={getLgBorderStyle(heroStyle, "all")}
            className="relative overflow-hidden rounded-2xl border border-gray200 bg-white p-6"
          >
            <img
              src="/images/wave-right.png"
              alt=""
              className="absolute top-0 right-0 w-80 h-auto pointer-events-none opacity-40 z-0 object-contain object-top-right select-none animate-hero-rotate"
            />
            <div className="relative z-10 flex flex-col gap-6">
              <div className="max-w-3xl flex flex-col gap-4 animate-slide-up">
                <h1
                  style={getLgHeadingStyle(heroStyle)}
                  className="text-3xl sm:text-4xl font-bold text-gray800"
                >
                  {str(content.title, "About Public Skills Australia")}
                </h1>
                <p
                  style={getLgTextStyle(heroStyle)}
                  className="text-xs sm:text-sm text-gray600 leading-relaxed font-normal"
                >
                  <LgRichInline text={str(content.intro)} />
                </p>
              </div>
              {str(partner.title || partner.description) && (
                <div className="flex max-w-2xl items-start gap-4 rounded-2xl border border-gray200 bg-white/95 p-5 animate-card-entrance">
                  {str(partner.icon) && (
                    <img
                      src={resolveCmsAssetUrl(str(partner.icon))}
                      alt=""
                      className="size-16 shrink-0 object-contain animate-zoom-in"
                    />
                  )}
                  <div className="flex flex-col gap-1">
                    <h2 className="text-sm font-bold text-gray800">
                      {str(partner.title)}
                    </h2>
                    <p className="text-xs text-gray600 leading-relaxed font-normal">
                      <LgRichInline text={str(partner.description)} />
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="cards" placement="before" />

      {!hidden.includes("cards") && cards.length > 0 && (
        <EditableBlock sectionId="cards" label="Core Functions Cards">
          <section ref={undertakesRef} className="flex flex-col gap-6">
            <div className="border-b border-gray200 pb-3">
              <h2
                style={getLgHeadingStyle(cardsStyle)}
                className="text-xl sm:text-2xl font-bold text-gray800"
              >
                {str(content.cardsHeading, "Public Skills Australia:")}
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {cards.map((item, idx) => {
                const cStyle = mergeStyleProps(cardsStyle, item);
                return (
                  <article
                    key={idx}
                    style={{
                      ...getLgBorderStyle(cStyle, "all"),
                      ...(isUndertakesVisible
                        ? { animationDelay: `${idx * 0.12 + 0.1}s` }
                        : undefined),
                    }}
                    className={`group relative flex flex-col gap-5 rounded-2xl border border-gray200 bg-white p-6 cursor-pointer transition-all duration-600 ease-[cubic-bezier(0.25,1,0.5,1)] hover:-translate-y-2 hover:scale-[1.02] hover:border-lg-dark hover:shadow-xl ${
                      isUndertakesVisible
                        ? "animate-card-entrance"
                        : "opacity-0 translate-y-6"
                    }`}
                  >
                    {str(item.icon) && (
                      <img
                        src={resolveCmsAssetUrl(str(item.icon))}
                        alt=""
                        className="size-16 shrink-0 object-contain transition-transform duration-600 ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:scale-110"
                      />
                    )}
                    <div className="flex flex-col gap-4">
                      <h3
                        style={getLgHeadingStyle(cStyle)}
                        className="text-base font-bold leading-snug text-gray800 group-hover:text-lg-dark transition-colors duration-500"
                      >
                        {str(item.title)}
                      </h3>
                      <p
                        style={getLgTextStyle(cStyle)}
                        className="text-xs text-gray600 leading-relaxed font-normal"
                      >
                        <LgRichInline text={str(item.description)} />
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="cards" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="commitment" placement="before" />

      {!hidden.includes("commitment") && str(commit.title || commit.description) && (
        <EditableBlock sectionId="commitment" label="Our Commitment Box">
          <div
            ref={commitRef}
            style={getLgBorderStyle(commitStyle, "all")}
            className={`flex flex-col items-start gap-5 rounded-2xl border border-gray200 bg-white p-6 sm:flex-row ${
              isCommitVisible ? "animate-card-entrance" : "opacity-0 translate-y-6"
            }`}
          >
            {str(commit.icon) && (
              <img
                src={resolveCmsAssetUrl(str(commit.icon))}
                alt=""
                className="size-16 shrink-0 object-contain"
              />
            )}
            <div className="flex flex-1 flex-col gap-2">
              <h2
                style={getLgHeadingStyle(commitStyle)}
                className="text-base font-bold text-gray800"
              >
                {str(commit.title, "Our commitment")}
              </h2>
              <p
                style={getLgTextStyle(commitStyle)}
                className="text-sm text-gray600 leading-relaxed w-full xl:w-2/3"
              >
                <LgRichInline text={str(commit.description)} />
              </p>
            </div>
          </div>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="commitment" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />

      {fnNotes.length > 0 && (
        <EditableBlock sectionId="footnotes" label="Sources & Footnotes">
          <aside
            data-report-surface="neutral"
            className="rounded-2xl border border-gray200 bg-[#F0F5DF] p-6 text-xs text-gray600 leading-relaxed font-normal"
          >
            <ol className="w-full xl:w-2/3 list-decimal pl-5 space-y-2">
              {fnNotes.map((fn) => (
                <li key={fn.number} id={`footnote-${fn.number}`}>
                  <LgRichInline text={fn.text || fn.sourceName} />
                </li>
              ))}
            </ol>
          </aside>
        </EditableBlock>
      )}
    </div>
  );
}

/* ── 3. METHODOLOGY (PSA GREEN) ── */

function CsMethodologyView({
  content,
  onNavigate,
}: {
  content: JsonObj;
  onNavigate: (pt: string) => void;
}) {
  const hidden = getHiddenSections(content);
  const heroStyle = getSectionStyleObj(content, "hero");
  const consultationSteps = arr<string>(content.consultationSteps);
  const governanceHeading = str(
    content.governanceHeading,
    "Drafts were subsequently progressed through Public Skills Australia's governance process that includes:"
  );
  const governanceSteps = arr<JsonObj>(content.governanceSteps);
  const bottomCards = arr<JsonObj>(content.bottomCards);
  const heroButtons = resolveLgHeroButtons(content, []);
  const { ref: governanceRef, visible: isGovernanceVisible } = useCsReveal(0.08);
  const { ref: bottomRef, visible: isBottomVisible } = useCsReveal(0.08);

  return (
    <div className="flex flex-col gap-6">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Methodology Intro">
          <section
            style={getLgBorderStyle(heroStyle, "all")}
            className="rounded-2xl border border-[#E9EAEB] bg-white p-6 space-y-3 animate-slide-up"
          >
            <h1
              style={getLgHeadingStyle(heroStyle)}
              className="text-[32px] font-bold leading-[1.25] text-[#252D02] sm:text-[40px] sm:leading-[54px]"
            >
              {str(content.title, "Methodology")}
            </h1>
            <p
              style={getLgTextStyle(heroStyle)}
              className="max-w-[800px] text-sm font-medium leading-6 text-[#535862]"
            >
              <LgRichInline text={str(content.intro)} />
            </p>
            {heroButtons.length > 0 && (
              <LgHeroActionButtons buttons={heroButtons} onNavigate={onNavigate} />
            )}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="consultation" placement="before" />

      {!hidden.includes("consultation") && consultationSteps.length > 0 && (
        <EditableBlock sectionId="consultation" label="Consultation & Research Process">
          <section className="grid gap-6 rounded-2xl border border-[#E9EAEB] bg-white p-6 md:grid-cols-3">
            {consultationSteps.map((step, i) => (
              <div
                key={i}
                style={{ animationDelay: `${i * 0.12}s` }}
                className="flex items-start gap-4 animate-card-entrance"
              >
                <span className="shrink-0 text-xl font-bold leading-7 text-[#252D02]">
                  {i + 1}
                </span>
                <p className="text-sm font-medium leading-6 text-[#535862]">
                  <LgRichInline text={step} />
                </p>
              </div>
            ))}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="consultation" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="governance" placement="before" />

      {!hidden.includes("governance") && governanceSteps.length > 0 && (
        <EditableBlock sectionId="governance" label="Governance Process">
          <section ref={governanceRef} className="rounded-2xl border border-[#E9EAEB] bg-white p-6">
            <h2 className="mb-4 text-xl font-bold leading-7 text-[#252D02]">
              {governanceHeading}
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              {governanceSteps.map((step, i) => (
                <article
                  data-report-surface="neutral"
                  key={i}
                  style={
                    isGovernanceVisible
                      ? { animationDelay: `${i * 0.12}s` }
                      : undefined
                  }
                  className={`min-h-[280px] rounded-lg bg-[#F0F5DF] p-6 transition-shadow duration-300 hover:shadow-md ${
                    isGovernanceVisible
                      ? "animate-card-entrance"
                      : "opacity-0 translate-y-6"
                  }`}
                >
                  <h3 className="mb-3 text-xl font-bold leading-7 text-[#252D02]">
                    {str(step.title)}
                  </h3>
                  <p className="mb-4 text-sm font-medium leading-6 text-[#535862]">
                    <LgRichInline text={str(step.body)} />
                  </p>
                  {str(step.detail) && (
                    <p className="text-sm font-medium leading-6 text-[#535862]">
                      <LgRichInline text={str(step.detail)} />
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="governance" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="bottom_cards" placement="before" />

      {!hidden.includes("bottom_cards") && bottomCards.length > 0 && (
        <EditableBlock sectionId="bottom_cards" label="Data Sources & Thanks">
          <section ref={bottomRef} className="grid gap-6 md:grid-cols-2">
            {bottomCards.map((card, i) => (
              <article
                key={i}
                style={
                  isBottomVisible ? { animationDelay: `${i * 0.12}s` } : undefined
                }
                className={`flex items-start gap-4 rounded-2xl border border-[#E9EAEB] bg-white p-6 transition-shadow duration-300 hover:shadow-md ${
                  isBottomVisible
                    ? "animate-card-entrance"
                    : "opacity-0 translate-y-6"
                }`}
              >
                {str(card.icon) && (
                  <img
                    src={resolveCmsAssetUrl(str(card.icon))}
                    alt=""
                    className="size-16 shrink-0 object-contain"
                  />
                )}
                <div className="space-y-3">
                  <h3 className="text-xl font-bold leading-7 text-[#252D02]">
                    {str(card.title)}
                  </h3>
                  {arr<string>(card.paragraphs).map((p, pi) => (
                    <p
                      key={pi}
                      className="text-sm font-medium leading-6 text-[#535862]"
                    >
                      <LgRichInline text={p} />
                    </p>
                  ))}
                </div>
              </article>
            ))}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="bottom_cards" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
    </div>
  );
}

/* ── 4. DRIVERS OF CHANGE & MEGATRENDS ── */

function CsDriversOfChangeView({
  data,
  content,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
}) {
  const hidden = getHiddenSections(content);
  const drivers = arr<JsonObj>(content.drivers);
  const megatrends = arr<JsonObj>(content.megatrends);
  const [selectedDriver, setSelectedDriver] = useState<number>(1);
  const [selectedTrend, setSelectedTrend] = useState<string | null>(
    str(megatrends[0]?.id) || null
  );

  const activeDriver =
    drivers.find((d, i) => num(d.id, i + 1) === selectedDriver) || drivers[0];
  const activeTrend = megatrends.find((m) => str(m.id) === selectedTrend) || null;
  const { ref: driversRef, visible: isDriversVisible } = useCsReveal(0.08);
  const { ref: megatrendsRef, visible: isMegatrendsVisible } = useCsReveal(0.08);

  return (
    <div className="space-y-6">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Drivers Intro & Diagram">
          <section className="rounded-2xl border border-[#E9EAEB] bg-white p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <h1 className="animate-slide-up text-3xl sm:text-4xl font-bold text-[#252D02]">
                {str(content.title, "Drivers of Change")}
              </h1>
              <p className="animate-slide-up-delay text-sm text-[#535862] leading-relaxed">
                <LgRichInline text={str(content.intro)} />
              </p>
            </div>
            <div className="lg:col-span-5 flex justify-center">
              <div className="flex items-center justify-center animate-drivers-pop-settle motion-reduce:animate-none">
                <img
                  src={resolveCmsAssetUrl(
                    str(content.diagramUrl, "/images/reports/drivers-of-change-diagram.png")
                  )}
                  alt="Drivers of Change diagram"
                  className="max-w-xs w-full h-auto object-contain select-none animate-drivers-spin motion-reduce:animate-none"
                />
              </div>
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="drivers" placement="before" />

      {!hidden.includes("drivers") && drivers.length > 0 && (
        <EditableBlock sectionId="drivers" label="Four Key Drivers">
          <section ref={driversRef} className="rounded-2xl border border-[#E9EAEB] bg-white p-6 space-y-5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#252D02]">
              {str(content.driversHeading, "Four key drivers of change")}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {drivers.map((drv, idx) => {
                const drvId = num(drv.id, idx + 1);
                const isActive = drvId === selectedDriver;
                return (
                  <button
                    key={drvId}
                    type="button"
                    onClick={() => setSelectedDriver(drvId)}
                    style={
                      isDriversVisible
                        ? { animationDelay: `${idx * 0.12}s` }
                        : undefined
                    }
                    className={`rounded-xl border border-t-8 p-4 text-left flex flex-col justify-between gap-3 cursor-pointer transition-all hover:shadow-md ${
                      isDriversVisible
                        ? "animate-card-entrance"
                        : "opacity-0 translate-y-6"
                    } ${
                      isActive
                        ? "border-[#728C28] border-t-[#8AC900] bg-[#F0F5DF] shadow-sm"
                        : "border-[#E9EAEB] border-t-[#8AC900] bg-white hover:bg-[#F7F8F0]"
                    }`}
                  >
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold uppercase text-[#598303]">
                        {str(drv.number, `DRIVER ${drvId}`)}
                      </span>
                      <h3 className="text-sm font-bold text-[#252D02] leading-snug">
                        {str(drv.shortTitle)}
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#598303]">
                      <span>{isActive ? "Selected" : "Open"}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          isActive ? "rotate-180" : ""
                        }`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
            {activeDriver && (
              <div
                key={str(activeDriver.id, String(selectedDriver))}
                data-report-surface="neutral"
                className="rounded-xl border border-[#B8C9A0] bg-[#F0F5DF] p-6 space-y-2 animate-content-switch"
              >
                <span className="text-[11px] font-bold uppercase text-[#598303]">
                  Now presenting · {str(activeDriver.number)}
                </span>
                <h3 className="text-lg font-bold text-[#252D02]">
                  {str(activeDriver.fullTitle || activeDriver.shortTitle)}
                </h3>
                <p className="text-sm text-[#535862] leading-relaxed">
                  <LgRichInline text={str(activeDriver.fullDesc)} />
                </p>
              </div>
            )}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="drivers" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="megatrends" placement="before" />

      {!hidden.includes("megatrends") && megatrends.length > 0 && (
        <EditableBlock sectionId="megatrends" label="Nine Megatrends">
          <section ref={megatrendsRef} className="rounded-2xl border border-[#E9EAEB] bg-white p-6 space-y-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#252D02]">
                {str(content.megatrendsHeading, "Nine megatrends")}
              </h2>
              {str(content.megatrendsIntro) && (
                <p className="mt-1 text-sm text-[#535862]">
                  <LgRichInline text={str(content.megatrendsIntro)} />
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-3">
              {megatrends.map((m, i) => {
                const mId = str(m.id, `m-${i}`);
                const active = selectedTrend === mId;
                return (
                  <button
                    key={mId}
                    type="button"
                    onClick={() => setSelectedTrend(active ? null : mId)}
                    style={
                      isMegatrendsVisible
                        ? { animationDelay: `${i * 0.06}s` }
                        : undefined
                    }
                    className={`rounded-xl border p-3 flex flex-col items-center text-center gap-2 cursor-pointer transition-all hover:shadow-sm ${
                      isMegatrendsVisible
                        ? "animate-card-entrance"
                        : "opacity-0 translate-y-6"
                    } ${
                      active
                        ? "border-[#728C28] bg-[#F0F5DF] shadow-sm"
                        : "border-[#E9EAEB] bg-white hover:bg-[#F7F8F0]"
                    }`}
                  >
                    {str(m.icon) && (
                      <img
                        src={resolveCmsAssetUrl(str(m.icon))}
                        alt=""
                        className="w-10 h-10 object-contain"
                      />
                    )}
                    <span className="text-[11px] font-bold text-[#252D02] leading-tight">
                      {str(m.title)}
                    </span>
                  </button>
                );
              })}
            </div>
            {activeTrend && (
              <div
                key={str(activeTrend.id)}
                data-report-surface="neutral"
                className="rounded-xl border border-[#B8C9A0] bg-[#F0F5DF] p-5 flex items-start gap-4 animate-content-switch"
              >
                {str(activeTrend.icon) && (
                  <img
                    src={resolveCmsAssetUrl(str(activeTrend.icon))}
                    alt=""
                    className="w-12 h-12 shrink-0 object-contain"
                  />
                )}
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[#252D02]">
                    {str(activeTrend.title)}
                  </h3>
                  <p className="text-sm text-[#535862] leading-relaxed">
                    <LgRichInline text={str(activeTrend.desc)} />
                  </p>
                </div>
              </div>
            )}
            {str(content.megatrendsClosing) && (
              <p className="text-xs sm:text-sm text-[#535862] leading-relaxed">
                <LgRichInline text={str(content.megatrendsClosing)} />
              </p>
            )}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="megatrends" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
      <CsSourcesCard footnotes={data.page.footnotes || []} badgeColor="#598303" />
    </div>
  );
}

/* ── 5. EXECUTIVE SUMMARY ── */

function CsExecutiveSummaryView({
  data,
  content,
  onNavigate,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
  onNavigate: (pt: string) => void;
}) {
  const hidden = getHiddenSections(content);
  const [themeOpen, setThemeOpen] = useState(true);
  const [strategyOpen, setStrategyOpen] = useState(true);
  const [expandedInsight, setExpandedInsight] = useState<number | null>(null);

  const flowIcons = arr<string>(content.flowAssets);
  const theme = (content.theme as JsonObj) || {};
  const insights = arr<JsonObj>(theme.insights);
  const strategy = (content.strategy as JsonObj) || {};
  const capAreas = arr<string>(strategy.capabilityAreas);
  const stakeholders = arr<string>(strategy.stakeholders);
  const forward = (content.lookingForward as JsonObj) || {};
  const driversBanner = (content.driversBanner as JsonObj) || {};
  const { ref: driversBannerRef, visible: isDriversBannerVisible } = useCsReveal(0.06);
  const { ref: themesRef, visible: isThemesVisible } = useCsReveal(0.06);
  const { ref: strategiesRef, visible: isStrategiesVisible } = useCsReveal(0.06);
  const { ref: forwardRef, visible: isForwardVisible } = useCsReveal(0.06);

  return (
    <div className="flex flex-col gap-6">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Hero & Flow Graphics">
          <section className="flex min-h-[214px] flex-col justify-between gap-6 rounded-2xl border border-[#E9EAEB] bg-white p-6 lg:flex-row lg:items-center">
            <div className="max-w-[800px] animate-slide-up">
              <h1 className="text-[32px] font-bold leading-[1.25] text-[#424996] sm:text-[40px] sm:leading-[54px]">
                {str(content.title, "Executive Summary")}
              </h1>
              <p className="mt-3 text-sm font-medium leading-6 text-[#535862]">
                <LgRichInline text={str(content.intro)} />
              </p>
            </div>
            {flowIcons.length > 0 && (
              <div className="hidden h-[120px] shrink-0 items-center lg:flex" aria-hidden="true">
                {flowIcons.map((asset, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && (
                      <span
                        className="animate-flow-separator flex w-[30px] shrink-0 flex-col gap-[3px] motion-reduce:animate-none motion-reduce:opacity-100"
                        style={{ animationDelay: `${i * 0.5 - 0.15}s` }}
                      >
                        <span className="h-[2px] bg-[#8AC900]" />
                        <span className="h-[2px] bg-[#8AC900]" />
                      </span>
                    )}
                    <img
                      src={resolveCmsAssetUrl(asset)}
                      alt=""
                      style={{ animationDelay: `${i * 0.5 + 0.1}s` }}
                      className="size-[110px] shrink-0 object-contain animate-flow-item motion-reduce:animate-none motion-reduce:opacity-100"
                    />
                  </React.Fragment>
                ))}
              </div>
            )}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="drivers_banner" placement="before" />

      {!hidden.includes("drivers_banner") && (
        <EditableBlock sectionId="drivers_banner" label="Drivers of Change Banner">
          <section
            ref={driversBannerRef}
            className={`rounded-[14px] border border-[#E9EAEB] bg-white p-6 hover:border-[#B8C9A0] hover:shadow-md transition-all ${
              isDriversBannerVisible
                ? "animate-card-entrance"
                : "opacity-0 translate-y-6"
            }`}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <img
                src={resolveCmsAssetUrl(
                  str(driversBanner.icon, "/images/reports/introduction/Drivers.svg")
                )}
                alt=""
                className="size-16 shrink-0 object-contain animate-zoom-in motion-reduce:animate-none"
              />
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-bold leading-7 text-[#252D02]">
                  {str(driversBanner.title, "Drivers of Change")}
                </h2>
                <p className="mt-2 max-w-[800px] text-sm font-medium leading-6 text-[#535862]">
                  <LgRichInline text={str(driversBanner.description)} />
                </p>
              </div>
              <button
                data-report-action="primary"
                type="button"
                onClick={() => onNavigate("drivers_of_change")}
                className="group inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-[#8AC900] hover:bg-[#78AF00] px-5 text-xs font-bold text-[#252D02] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
              >
                <span>{str(driversBanner.buttonLabel, "Present Drivers of Change")}</span>
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </button>
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="drivers_banner" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="themes" placement="before" />

      {!hidden.includes("themes") && (
        <EditableBlock sectionId="themes" label="Theme & Three Insights">
          <section
            ref={themesRef}
            className={`overflow-hidden rounded-[14px] border border-[#E9EAEB] bg-white ${
              isThemesVisible ? "animate-card-entrance" : "opacity-0 translate-y-6"
            }`}
          >
            <div className="p-6">
              <div className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-x-4 gap-y-4 border-b border-[#E9EAEB] pb-6 sm:grid-cols-[64px_minmax(0,1fr)_auto]">
                <img
                  src="/images/reports/introduction/Insights.svg"
                  alt=""
                  className="size-12 sm:size-16 object-contain animate-zoom-in motion-reduce:animate-none"
                />
                <h2 className="min-w-0 text-xl font-bold leading-7 text-[#252D02]">
                  {str(content.insightsSectionTitle, "One Theme, Three Insights")}
                </h2>
                <div className="col-span-2 sm:col-span-1">
                  <button
                    data-report-action="primary"
                    type="button"
                    onClick={() => onNavigate("workforce_insights")}
                    className="group inline-flex min-h-10 items-center gap-2 rounded-full bg-[#8AC900] hover:bg-[#78AF00] px-5 text-xs font-bold text-[#252D02] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
                  >
                    <span>Present Workforce Insights</span>
                    <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            </div>

            <div className="px-6 pb-6">
              <div className="overflow-hidden rounded-[14px] border border-[#E9EAEB] border-t-[10px] border-t-[#424996] bg-white p-6 sm:p-8">
                <p className="text-xs font-bold uppercase leading-5 text-[#598303]">
                  {str(theme.eyebrow, "Theme 1 - 3 Insights")}
                </p>
                <h3 className="mt-3 text-xl font-bold leading-7 text-[#252D02]">
                  {str(theme.title, "Correctional Industry-Sector Themes")}
                </h3>
                <button
                  data-report-action="primary"
                  type="button"
                  onClick={() => setThemeOpen((o) => !o)}
                  aria-expanded={themeOpen}
                  className="mt-3 inline-flex min-h-8 items-center gap-2 rounded-full bg-[#8AC900] px-4 text-xs font-bold text-[#252D02] hover:bg-[#78AF00] cursor-pointer"
                >
                  <span>Theme Overview</span>
                  <ChevronDown
                    className={`size-3.5 transition-transform duration-300 ${themeOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {themeOpen && str(theme.overview) && (
                  <div className="max-w-[800px] pt-5 text-sm font-medium leading-6 text-[#535862]">
                    <LgRichInline text={str(theme.overview)} />
                  </div>
                )}
                {str(theme.insightsLead) && (
                  <p className="mt-5 max-w-[800px] text-sm font-medium leading-6 text-[#535862]">
                    {str(theme.insightsLead)}
                  </p>
                )}
                <div className="mt-5 space-y-2">
                  {insights.map((ins, i) => {
                    const expanded = expandedInsight === i;
                    return (
                      <div
                        key={i}
                        className="overflow-hidden rounded-[14px] border border-[#424996] border-l-[8px] bg-[#424996]/10 hover:bg-[#424996]/15 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedInsight(expanded ? null : i)}
                          aria-expanded={expanded}
                          className="flex min-h-[104px] w-full items-center gap-3 px-4 py-5 text-left sm:gap-6 sm:px-6 sm:pl-12 cursor-pointer"
                        >
                          <span className="w-6 shrink-0 text-3xl font-light leading-none text-[#424996]/25 sm:w-8 sm:text-5xl">
                            {i + 1}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs font-semibold leading-5 text-[#424996]">
                              {str(ins.eyebrow, `Theme One, Insight ${i + 1}`)}
                            </span>
                            <span className="mt-1 block text-sm font-medium leading-6 text-[#535862]">
                              <LgRichInline text={str(ins.title)} />
                            </span>
                          </span>
                        </button>
                        {expanded && (
                          <div className="border-t border-[#424996]/20 px-6 py-4 sm:pl-20">
                            <p className="text-sm leading-6 text-[#535862]">
                              <LgRichInline text={str(ins.detail)} />
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="themes" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="strategies" placement="before" />

      {!hidden.includes("strategies") && (
        <EditableBlock sectionId="strategies" label="Proposed Workforce Strategy">
          <section
            ref={strategiesRef}
            className={`overflow-hidden rounded-[14px] border border-[#E9EAEB] bg-white ${
              isStrategiesVisible ? "animate-card-entrance" : "opacity-0 translate-y-6"
            }`}
          >
            <div className="p-6 flex flex-col gap-4 sm:flex-row sm:items-center">
              <img
                src="/images/reports/introduction/Strategies.svg"
                alt=""
                className="size-16 shrink-0 object-contain animate-zoom-in motion-reduce:animate-none"
              />
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-bold leading-7 text-[#252D02]">
                  {str(content.strategySectionTitle, `${data.report.year} Proposed Workforce Strategy`)}
                </h2>
                {str(content.strategySectionDesc) && (
                  <p className="mt-2 max-w-[800px] text-sm font-medium leading-6 text-[#535862]">
                    {str(content.strategySectionDesc)}
                  </p>
                )}
              </div>
              <button
                data-report-action="primary"
                type="button"
                onClick={() => onNavigate("workforce_strategies")}
                className="group inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-[#8AC900] hover:bg-[#78AF00] px-5 text-xs font-bold text-[#252D02] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
              >
                <span>Present {data.report.year} Strategy</span>
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </button>
            </div>
            <div className="px-6 pb-6">
              <div className="rounded-[14px] border border-[#E9EAEB] border-t-[10px] border-t-[#424996] bg-white p-6 sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <span className="rounded-full bg-[#424996] px-3 py-1 text-xs font-bold uppercase text-white">
                    {str(strategy.badge, "Strategy 1")}
                  </span>
                  <button
                    data-report-action="primary"
                    type="button"
                    onClick={() => setStrategyOpen((o) => !o)}
                    aria-expanded={strategyOpen}
                    className="inline-flex min-h-8 items-center gap-2 rounded-full bg-[#8AC900] px-4 text-xs font-bold text-[#252D02] hover:bg-[#78AF00] cursor-pointer"
                  >
                    <span>{strategyOpen ? "Close" : "Open"}</span>
                    <ChevronDown
                      className={`size-3.5 transition-transform duration-300 ${strategyOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>
                <h3 className="mt-5 max-w-[800px] text-lg font-bold leading-7 text-[#252D02] sm:text-xl">
                  <LgRichInline text={str(strategy.title)} />
                </h3>
                {str(strategy.subtitle) && (
                  <p className="mt-4 max-w-[800px] text-sm font-medium leading-6 text-[#535862]">
                    <LgRichInline text={str(strategy.subtitle)} />
                  </p>
                )}
                <div className="mt-6 grid gap-8 border-t border-[#E9EAEB] pt-6 lg:grid-cols-[minmax(0,800px)_1fr]">
                  <div className="space-y-5 text-sm font-medium leading-6 text-[#535862]">
                    <div>
                      <h4 className="font-bold text-[#252D02]">Workforce Insight:</h4>
                      <p>{str(strategy.workforceInsight)}</p>
                    </div>
                    <div>
                      <h4 className="font-bold text-[#252D02]">JSC Function:</h4>
                      <p>{str(strategy.jscFunction)}</p>
                    </div>
                    <div>
                      <h4 className="font-bold text-[#252D02]">Objective:</h4>
                      <p>{str(strategy.objective)}</p>
                    </div>
                    {strategyOpen && (
                      <div className="space-y-5">
                        <div>
                          <h4 className="font-bold text-[#252D02]">Approach:</h4>
                          <p>{str(strategy.approachIntro)}</p>
                          {capAreas.length > 0 && (
                            <ul className="mt-3 list-disc pl-5">
                              {capAreas.map((a) => (
                                <li key={a}>{a}</li>
                              ))}
                            </ul>
                          )}
                          {str(strategy.approachOutro) && (
                            <p className="mt-3">{str(strategy.approachOutro)}</p>
                          )}
                        </div>
                        <div>
                          <h4 className="font-bold text-[#252D02]">Deliverable:</h4>
                          <p>{str(strategy.deliverable)}</p>
                        </div>
                        <div>
                          <h4 className="font-bold text-[#252D02]">Impact:</h4>
                          <p>{str(strategy.impact)}</p>
                        </div>
                        <div>
                          <h4 className="font-bold text-[#252D02]">Anticipated timing:</h4>
                          <p>{str(strategy.timing)}</p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="lg:pl-2">
                    <h4 className="text-sm font-bold leading-6 text-[#252D02]">
                      Key Stakeholders:
                    </h4>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {stakeholders.map((st) => (
                        <span
                          key={st}
                          className="rounded-full bg-[#424996]/10 px-3 py-1.5 text-xs font-semibold leading-5 text-[#424996]"
                        >
                          {st}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="strategies" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="looking_forward" placement="before" />

      {!hidden.includes("looking_forward") && (
        <EditableBlock sectionId="looking_forward" label="Looking Forward Summary">
          <section
            ref={forwardRef}
            className={`rounded-[14px] border border-[#E9EAEB] bg-white p-6 ${
              isForwardVisible ? "animate-card-entrance" : "opacity-0 translate-y-6"
            }`}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <img
                src={resolveCmsAssetUrl(
                  str(forward.icon, "/images/reports/executive-summary/flow-4-forward.png")
                )}
                alt=""
                className="size-16 shrink-0 object-contain animate-zoom-in motion-reduce:animate-none"
              />
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-bold leading-7 text-[#252D02]">
                  {str(forward.title, `${data.report.year + 1} and Beyond`)}
                </h2>
                <p className="mt-2 max-w-[800px] text-sm font-medium leading-6 text-[#535862]">
                  <LgRichInline text={str(forward.description)} />
                </p>
              </div>
              <button
                data-report-action="primary"
                type="button"
                onClick={() => onNavigate("looking_forward")}
                className="group inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-[#8AC900] hover:bg-[#78AF00] px-5 text-xs font-bold text-[#252D02] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
              >
                <span>{str(forward.buttonLabel, `View ${data.report.year + 1} and Beyond`)}</span>
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </button>
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="looking_forward" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
      <CsSourcesCard footnotes={data.page.footnotes || []} heading="Footnotes" badgeColor="#598303" />
    </div>
  );
}

/* ── 6. INDUSTRY OVERVIEW ── */

function CsIndustryOverviewView({
  data,
  content,
  onNavigate,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
  onNavigate: (pt: string) => void;
}) {
  const hidden = getHiddenSections(content);
  const stats = arr<JsonObj>(content.stats);
  const stories = arr<JsonObj>(content.stories);
  const { ref: storiesRef, visible: isStoriesVisible } = useCsReveal(0.08);

  return (
    <div className="flex flex-col gap-6">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Overview Hero & KPI Grid">
          <section className="rounded-2xl border border-[#E9EAEB] bg-white p-6">
            <div className="flex flex-col gap-6 lg:min-h-[220px] lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 flex-1">
                <h1 className="animate-slide-up text-[32px] font-bold leading-[1.25] text-[#424996] sm:text-[40px] sm:leading-[54px]">
                  {str(content.title, "Correctional Services Industry-Sector Overview")}
                </h1>
                <p className="animate-slide-up-delay mt-4 max-w-[860px] text-sm leading-6 text-[#535862]">
                  <LgRichInline text={str(content.intro)} />
                </p>
              </div>
              {str(content.heroImage) && (
                <img
                  src={resolveCmsAssetUrl(str(content.heroImage))}
                  alt="Correctional Services officer"
                  className="size-40 shrink-0 self-center object-contain lg:mr-16 animate-zoom-in"
                />
              )}
            </div>
            {stats.length > 0 && (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {stats.map((st, i) => (
                  <article
                    key={i}
                    style={{ animationDelay: `${i * 0.1}s` }}
                    className="animate-card-entrance flex min-h-[152px] items-start gap-3 rounded-2xl border border-[#E9EAEB] bg-white p-5 transition-all duration-300 hover:border-[#A3A6D7] hover:shadow-sm"
                  >
                    <span className="flex size-15 shrink-0 items-center justify-center rounded-full bg-[#F0F0F7] text-[#424996]">
                      <CsLucideIcon name={str(st.icon)} className="size-8" />
                    </span>
                    <div className="min-w-0">
                      <strong className="block text-xl font-bold leading-8 text-[#252D02] sm:text-2xl">
                        {str(st.prefix)}
                        {typeof st.value === "number" ? (
                          <AnimatedCounter
                            target={st.value}
                            decimals={num(st.decimals, 0)}
                            formatNumber={Boolean(st.formatNumber)}
                          />
                        ) : (
                          str(st.value)
                        )}
                        {str(st.suffix)}
                      </strong>
                      <p className="mt-1 text-sm leading-6 text-[#535862]">
                        {str(st.label)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="stories" placement="before" />

      {!hidden.includes("stories") && (
        <EditableBlock sectionId="stories" label="Trend Data Story Cards">
          <div ref={storiesRef} className="space-y-6">
            {str(content.leadNote) && (
              <p className="mx-2 sm:mx-[25px] max-w-[800px] text-sm leading-6 text-[#535862]">
                <LgRichInline text={str(content.leadNote)} />
              </p>
            )}
            <section className="grid gap-6 lg:grid-cols-2">
              {stories.map((story, idx) => (
                <article
                  key={idx}
                  style={
                    isStoriesVisible
                      ? { animationDelay: `${idx * 0.12}s` }
                      : undefined
                  }
                  className={`flex min-h-[400px] flex-col rounded-2xl border border-[#E9EAEB] bg-white p-6 transition-all duration-300 hover:shadow-sm ${
                    isStoriesVisible
                      ? "animate-card-entrance"
                      : "opacity-0 translate-y-6"
                  }`}
                >
                  <p className="text-xs font-bold uppercase leading-5 text-[#424996]">
                    {str(story.eyebrow, `Trend ${idx + 1}`)}
                  </p>
                  <h2 className="mt-2 text-2xl font-bold leading-8 text-[#252D02]">
                    {str(story.title)}
                  </h2>
                  <p className="mt-4 text-sm leading-6 text-[#535862]">
                    <LgRichInline text={str(story.body)} />
                  </p>
                  <div className="mt-auto pt-6">
                    <div className="flex flex-wrap gap-2">
                      {arr<string>(story.metrics).map((m) => (
                        <span
                          key={m}
                          className="rounded bg-[#F0F0F7] px-3 py-1 text-xs font-semibold leading-[18px] text-[#424996]"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                    <button
                      data-report-action="primary"
                      type="button"
                      onClick={() =>
                        onNavigate(str(story.href, "industry_profile"))
                      }
                      className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-[#8AC900] hover:bg-[#78AF00] px-5 text-xs font-bold text-[#252D02] cursor-pointer"
                    >
                      <span>{str(story.buttonLabel, "Open Supporting Data")}</span>
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </section>
          </div>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="stories" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
      <CsSourcesCard footnotes={data.page.footnotes || []} twoColumns />
    </div>
  );
}

/* ── 7. DATA STORY CHART STACK (industry_profile & industry_profile_community) ── */

function CsDataStoryView({
  data,
  content,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
}) {
  const hidden = getHiddenSections(content);
  const charts = arr<JsonObj>(content.charts);
  const wideFrame = content.frameSize === "wide";

  return (
    <div className="space-y-6">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Data Story Header">
          <section className="rounded-2xl border border-[#E9EAEB] bg-white p-6 animate-slide-up">
            {str(content.eyebrow) && (
              <p className="text-xs font-bold uppercase leading-6 text-[#598303]">
                {str(content.eyebrow)}
              </p>
            )}
            <h1 className="mt-3 text-[32px] font-bold leading-tight text-[#424996] sm:text-[40px] sm:leading-[54px]">
              {str(content.title, data.page.title)}
            </h1>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="charts" placement="before" />

      {!hidden.includes("charts") && charts.length > 0 && (
        <EditableBlock sectionId="charts" label="Data Story Charts">
          <section className="space-y-6 rounded-2xl border border-[#E9EAEB] bg-white px-4 py-8 sm:px-6 lg:px-8">
            <div className="space-y-6">
              {charts.map((ch, i) => {
                const kind = str(ch.kind, "grouped_bar");
                return (
                  <figure
                    key={i}
                    style={{ animationDelay: `${i * 0.1}s` }}
                    className="w-full overflow-hidden rounded-xl border border-[#E9EAEB] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] animate-card-entrance"
                  >
                    {!wideFrame && <div className="h-3 bg-[#9DA8D0]" />}
                    <div className="px-5 py-6 sm:px-[29px]">
                      <figcaption className="text-[18px] sm:text-[19px] font-bold leading-7 text-[#252D02]">
                        {str(ch.title)}
                      </figcaption>
                      {str(ch.axis) && (
                        <p className="mt-1 text-xs leading-5 text-[#667085]">
                          {str(ch.axis)}
                        </p>
                      )}

                      {kind === "grouped_bar" && (
                        <CsCompactGroupedColumns
                          groups={arr<CsBarGroup>(ch.groups)}
                          series={arr<CsBarSeries>(ch.series)}
                          max={num(ch.max, 100)}
                          tickStep={num(ch.tickStep, 20)}
                          axisLabel={str(ch.axisLabel)}
                          decimals={num(ch.decimals, 0)}
                        />
                      )}

                      {kind === "horizontal_bar" && (
                        <CsHorizontalBarChart
                          rows={arr<CsHorizontalRow>(ch.rows)}
                          series={
                            ch.series ? arr<CsBarSeries>(ch.series) : undefined
                          }
                          max={num(ch.max, 12000)}
                          ticks={arr<number>(ch.ticks)}
                          yAxisLabel={str(ch.yAxisLabel)}
                          valueSuffix={str(ch.valueSuffix)}
                          decimals={num(ch.decimals, 0)}
                          barColor={str(ch.barColor, "#9DA8D0")}
                        />
                      )}

                      {kind === "line" && (
                        <CsLineChart
                          points={arr<{ label: string; value: number }>(ch.points)}
                          yMin={num(ch.yMin, 14.5)}
                          yMax={num(ch.yMax, 17)}
                          yTicks={arr<number>(ch.yTicks)}
                          strokeColor={str(ch.strokeColor, "#9DA8D0")}
                          decimals={num(ch.decimals, 1)}
                          pointBelowIndices={arr<number>(ch.pointBelowIndices)}
                        />
                      )}

                      {kind === "tile_grid" && (
                        <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-8">
                          {arr<JsonObj>(ch.tiles).map((t, ti) => (
                            <div
                              data-report-surface="neutral"
                              key={ti}
                              className="flex min-h-[76px] flex-col items-center justify-center rounded-md bg-[#F0F1F9] px-1 py-2 text-center hover:bg-[#DEE2F3] transition-colors"
                            >
                              <span className="text-[11px] font-semibold leading-4 text-[#424996]">
                                {str(t.name)}
                              </span>
                              <strong className="text-xl leading-7 tabular-nums text-[#172036]">
                                {String(t.value ?? "")}
                              </strong>
                            </div>
                          ))}
                        </div>
                      )}

                      {str(ch.source) && (
                        <p className="mt-4 text-xs italic leading-5 text-[#667085]">
                          <LgRichInline text={str(ch.source)} />
                        </p>
                      )}
                      {str(ch.note) && (
                        <p className="mt-3 text-xs leading-5 text-[#598303]">
                          <LgRichInline text={str(ch.note)} />
                        </p>
                      )}
                    </div>
                  </figure>
                );
              })}
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="charts" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
      <CsSourcesCard
        footnotes={data.page.footnotes || []}
        heading="Footnotes"
        badgeColor="#424996"
      />
    </div>
  );
}

/* ── 8. INDUSTRY PROFILE PRESENTATION (8-TAB MASTER-DETAIL) ── */

function CsIndustryProfilePresentationView({
  data,
  content,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
}) {
  const hidden = getHiddenSections(content);
  const tabs = arr<JsonObj>(content.tabs);
  const [active, setActive] = useState(0);
  const safeTab = tabs[active] || tabs[0];

  return (
    <div className="space-y-6">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Presentation Header">
          <section className="rounded-2xl border border-[#E9EAEB] bg-white p-6 animate-slide-up">
            <span className="inline-flex rounded-full bg-[#424996] px-3 py-1 text-[10px] font-bold text-white">
              {str(content.eyebrow, "Correctional Services · Industry Overview")}
            </span>
            <h1 className="mt-4 text-[32px] font-bold leading-tight text-[#252D02] sm:text-[40px]">
              {str(content.title, "Industry Profile")}
            </h1>
            <p className="mt-2 text-sm text-[#535862]">
              {str(content.subtitle, "Select a chart to open it in a large presentation view.")}
            </p>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="reader" placement="before" />

      {!hidden.includes("reader") && tabs.length > 0 && safeTab && (
        <EditableBlock sectionId="reader" label="Interactive Charts & Maps Reader">
          <section
            data-report-reader="standard"
            className="flex flex-col gap-6 lg:grid lg:items-start lg:grid-cols-[400px_minmax(0,1fr)]"
          >
            <div className="sticky top-[60px] z-30 min-w-0 rounded-lg border border-[#E9EAEB] bg-[#FAFAF0] p-3 lg:hidden">
              <label className="block text-xs font-semibold text-[#424996]">
                Choose a chart · {active + 1} of {tabs.length}
              </label>
              <select
                value={active}
                onChange={(e) => setActive(Number(e.target.value))}
                className="mt-2 block h-11 w-full min-w-0 rounded-md border border-[#424996] bg-white px-3 text-sm text-[#252D02]"
              >
                {tabs.map((t, i) => (
                  <option key={i} value={i}>
                    {String(i + 1).padStart(2, "0")} · {str(t.title)}
                  </option>
                ))}
              </select>
            </div>

            <div className="hidden space-y-2 lg:block lg:pr-1" role="tablist">
              {tabs.map((t, i) => (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={active === i}
                  onClick={() => setActive(i)}
                  className={`grid min-h-[122px] w-full grid-cols-[1fr_38px] items-center gap-4 rounded-lg border px-5 py-4 text-left cursor-pointer transition-all ${
                    active === i
                      ? "border-[#424996] bg-[#F0F1F9] shadow-sm"
                      : "border-[#E9EAEB] bg-white hover:border-[#9DA8D0] hover:bg-[#F8F8FC]"
                  }`}
                >
                  <span>
                    <small className="mb-3 block text-[10px] font-semibold uppercase text-[#424996]">
                      {String(i + 1).padStart(2, "0")} · {str(t.eyebrow, "CS · Presentation View")}
                    </small>
                    <strong className="block text-sm leading-5 text-[#252D02]">
                      {str(t.title)}
                    </strong>
                    {str(t.highlightMetric) && (
                      <strong className="mt-2 block text-sm">
                        {str(t.highlightMetric)}
                      </strong>
                    )}
                  </span>
                  <span
                    className={`grid size-9 place-items-center rounded-full ${
                      active === i ? "border border-[#D5D7DA] bg-white" : "bg-[#8AC900]"
                    }`}
                  >
                    <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>

            <div
              key={active}
              className={`min-w-0 rounded-lg border border-[#E9EAEB] px-5 pb-6 sm:px-7 animate-content-switch ${
                str(safeTab.kind) === "facilities_map" ? "bg-[#E9ECEE]" : "bg-white"
              }`}
            >
              <div className="pt-6">
                <h2 className="pb-3 text-lg font-semibold leading-7 text-[#252D02]">
                  <LgRichInline text={str(safeTab.title)} />
                </h2>

                {str(safeTab.axis) && (
                  <p className="mt-1 text-xs text-[#667085]">{str(safeTab.axis)}</p>
                )}

                {str(safeTab.kind) === "horizontal_bar" && (
                  <CsHorizontalBarChart
                    rows={arr<CsHorizontalRow>(safeTab.rows)}
                    series={
                      safeTab.series ? arr<CsBarSeries>(safeTab.series) : undefined
                    }
                    max={num(safeTab.max, 100)}
                    ticks={arr<number>(safeTab.ticks)}
                    valueSuffix={str(safeTab.valueSuffix)}
                    decimals={num(safeTab.decimals, 0)}
                    barColor={str(safeTab.barColor, "#424996")}
                    extraLegendItems={
                      safeTab.extraLegendItems
                        ? arr<CsBarSeries>(safeTab.extraLegendItems)
                        : undefined
                    }
                  />
                )}

                {str(safeTab.kind) === "facilities_map" && (
                  <CsFacilitiesMap
                    jurisdictions={arr<CsFacilityJurisdiction>(safeTab.jurisdictions)}
                    defaultSelected={str(safeTab.defaultSelected, "ACT")}
                    caption={str(safeTab.source)}
                  />
                )}

                {str(safeTab.kind) === "line" && (
                  <CsLineChart
                    points={arr<{ label: string; value: number }>(safeTab.points)}
                    yMin={num(safeTab.yMin, 200)}
                    yMax={num(safeTab.yMax, 220)}
                    yTicks={arr<number>(safeTab.yTicks)}
                    yAxisLabel={str(safeTab.yAxisLabel)}
                    strokeColor={str(safeTab.strokeColor, "#424996")}
                    decimals={num(safeTab.decimals, 1)}
                    pointBelowIndices={arr<number>(safeTab.pointBelowIndices)}
                  />
                )}

                {str(safeTab.kind) === "wide_grouped_bar" && (
                  <CsWideGroupedBarChart
                    subtitle={str(safeTab.subtitle)}
                    groups={arr<CsBarGroup>(safeTab.groups)}
                    series={arr<CsBarSeries>(safeTab.series)}
                    yMax={num(safeTab.yMax, 100)}
                    yTicks={arr<number>(safeTab.yTicks)}
                    yAxisLabel={str(safeTab.yAxisLabel)}
                    valueSuffix={str(safeTab.valueSuffix)}
                    decimals={num(safeTab.decimals, 1)}
                    defaultPrompt={str(safeTab.defaultPrompt)}
                    caption={str(safeTab.source)}
                    sourceUrl={str(safeTab.sourceUrl)}
                    sourceLabel={str(safeTab.sourceLabel)}
                  />
                )}

                {str(safeTab.kind) === "expenditure_map" && (
                  <CsExpenditureMap
                    nationalTotalLabel={str(safeTab.nationalTotalLabel, "Australia")}
                    nationalTotalValue={str(safeTab.nationalTotalValue, "$6.38 billion")}
                    items={arr<{ label: string; value?: number; display: string }>(
                      safeTab.items
                    )}
                    caption={str(safeTab.source)}
                  />
                )}

                {str(safeTab.footnoteNote) && (
                  <p className="mt-6 text-[11px] leading-5 text-[#598303]">
                    <LgRichInline text={str(safeTab.footnoteNote)} />
                  </p>
                )}

                {str(safeTab.source) &&
                  str(safeTab.kind) !== "facilities_map" &&
                  str(safeTab.kind) !== "wide_grouped_bar" &&
                  str(safeTab.kind) !== "expenditure_map" && (
                    <p className="mt-6 text-[11px] leading-5 text-[#667085]">
                      <LgRichInline text={str(safeTab.source)} />
                    </p>
                  )}
              </div>
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="reader" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
      <CsSourcesCard footnotes={data.page.footnotes || []} />
    </div>
  );
}

/* ── 9. WORKFORCE INSIGHTS INTRO ── */

function CsWorkforceInsightsIntroView({
  data,
  content,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
}) {
  const hidden = getHiddenSections(content);
  const groups = arr<JsonObj>(content.cardGroups);
  const { ref: groupsRef, visible: isGroupsVisible } = useCsReveal(0.06);

  return (
    <div className="space-y-6">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Community Corrections Intro Hero">
          <section className="grid items-center gap-6 rounded-lg border border-[#E9EAEB] bg-white px-6 py-7 lg:grid-cols-[minmax(0,1fr)_389px] lg:px-8">
            <h1 className="animate-slide-up min-w-0 text-[30px] font-semibold leading-[1.15] text-[#424996] sm:text-[40px] lg:col-span-2">
              {str(content.title, "Community Corrections Introduction")}
            </h1>
            <div className="animate-slide-up-delay max-w-[850px] space-y-4 text-sm leading-6 text-[#252D02]">
              {arr<string>(content.paragraphs).map((p, i) => (
                <p key={i}>
                  <LgRichInline text={p} />
                </p>
              ))}
            </div>
            {str(content.heroImage) && (
              <img
                src={resolveCmsAssetUrl(str(content.heroImage))}
                alt=""
                className="mx-auto h-auto w-full max-w-[389px] animate-zoom-in"
              />
            )}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="groups" placement="before" />

      {!hidden.includes("groups") && (
        <EditableBlock sectionId="groups" label="Challenges & Projects">
          <div ref={groupsRef} className="space-y-6">
            {groups.map((grp, gi) => (
              <section key={gi} className="space-y-5">
                <div className="px-2 lg:px-8">
                  <h2 className="text-xl font-semibold text-[#424996]">
                    {str(grp.heading)}
                  </h2>
                  {str(grp.intro) && (
                    <p className="mt-1 max-w-[950px] text-sm leading-6">
                      {str(grp.intro)}
                    </p>
                  )}
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  {arr<JsonObj>(grp.cards).map((c, ci) => (
                    <article
                      key={ci}
                      style={
                        isGroupsVisible
                          ? { animationDelay: `${(gi * 2 + ci) * 0.1}s` }
                          : undefined
                      }
                      className={`rounded-lg border border-[#E9EAEB] border-t-[8px] bg-white px-6 py-5 lg:px-8 hover:-translate-y-1 hover:shadow-md transition-all ${
                        isGroupsVisible
                          ? "animate-card-entrance"
                          : "opacity-0 translate-y-6"
                      } ${
                        ci % 2 === 0 ? "border-t-[#9DA8D0]" : "border-t-[#424996]"
                      }`}
                    >
                      <p className="text-xs text-[#424996]">{str(c.label)}</p>
                      <h3 className="mt-2 text-lg font-semibold">
                        {str(c.title)}
                      </h3>
                      <p className="mt-3 text-sm leading-6 text-[#535862]">
                        <LgRichInline text={str(c.body)} />
                      </p>
                    </article>
                  ))}
                </div>
                {str(grp.closing) && (
                  <p className="px-2 text-sm leading-6 lg:px-8">
                    <LgRichInline text={str(grp.closing)} />
                  </p>
                )}
              </section>
            ))}
          </div>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="groups" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />

      {str(content.sourcesNote) && (
        <EditableBlock sectionId="footnotes" label="Sources">
          <section className="rounded-lg border border-[#E9EAEB] bg-white px-6 py-5 lg:px-8">
            <h2 className="text-lg font-semibold">Sources</h2>
            <p className="mt-3 text-xs leading-5 text-[#535862]">
              <LgRichInline text={str(content.sourcesNote)} />
            </p>
          </section>
        </EditableBlock>
      )}
      {(data.page.footnotes || []).length > 0 && (
        <CsSourcesCard footnotes={data.page.footnotes || []} />
      )}
    </div>
  );
}

/* ── 10. WORKFORCE INSIGHTS OVERVIEW (workforce_insights_2026) ── */

function CsWorkforceInsightsOverviewView({
  data,
  content,
  onNavigate,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
  onNavigate: (pt: string) => void;
}) {
  const hidden = getHiddenSections(content);
  const insights = arr<JsonObj>(content.insights);
  const challenges = arr<string>(content.challengesBullets);
  const { ref: themesRef, visible: isThemesVisible } = useCsReveal(0.06);
  const { ref: challengesRef, visible: isChallengesVisible } = useCsReveal(0.06);

  return (
    <div className="space-y-6">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Workforce Insights Hero">
          <section className="grid items-center gap-8 rounded-lg border border-[#E9EAEB] bg-white px-6 py-7 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:px-8">
            <div className="max-w-[850px]">
              <h1 className="animate-slide-up text-[32px] font-semibold leading-tight text-[#424996] sm:text-[40px]">
                {str(content.title, "Workforce Insights")}
              </h1>
              <p className="animate-slide-up-delay mt-4 text-sm leading-6">
                <LgRichInline text={str(content.intro)} />
              </p>
            </div>
            {str(content.heroImage) && (
              <div className="mx-auto w-full max-w-[480px] animate-zoom-in">
                <img
                  src={resolveCmsAssetUrl(str(content.heroImage))}
                  alt=""
                  className="h-auto w-full"
                />
              </div>
            )}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="themes" placement="before" />

      {!hidden.includes("themes") && (
        <EditableBlock sectionId="themes" label="Theme & Insight Cards">
          <section
            ref={themesRef}
            className={`rounded-lg border border-[#E9EAEB] border-t-[8px] border-t-[#9DA8D0] bg-white px-5 py-6 sm:px-7 ${
              isThemesVisible ? "animate-card-entrance" : "opacity-0 translate-y-6"
            }`}
          >
            <p className="text-xs font-medium uppercase text-[#424996]">
              {str(content.themeEyebrow, "Theme 1 · 3 insights")}
            </p>
            <h2 className="mt-5 text-xl font-semibold">
              {str(content.themeTitle)}
            </h2>
            <p className="mt-5 max-w-[1040px] text-sm leading-6">
              <LgRichInline text={str(content.themeOverview)} />
            </p>
            <div className="mt-6 space-y-2">
              {insights.map((ins, i) => (
                <button
                  key={i}
                  type="button"
                  style={
                    isThemesVisible
                      ? { animationDelay: `${i * 0.1 + 0.08}s` }
                      : undefined
                  }
                  onClick={() =>
                    onNavigate(
                      str(
                        ins.targetPageType,
                        i === 0
                          ? "workforce_insights_skills_capabilities"
                          : i === 1
                            ? "workforce_insights_specialisations"
                            : "workforce_insights_career_pathways"
                      )
                    )
                  }
                  className={`group grid min-h-[112px] w-full grid-cols-[34px_minmax(0,1fr)_36px] items-center gap-3 rounded-lg border border-[#B4B9D3] border-l-[7px] border-l-[#424996] bg-[#F0F1F9] px-3 py-4 text-left hover:bg-[#E9EBF7] hover:shadow-sm sm:grid-cols-[50px_minmax(0,1fr)_40px] sm:px-5 cursor-pointer transition-all ${
                    isThemesVisible ? "animate-card-entrance" : "opacity-0 translate-y-4"
                  }`}
                >
                  <span className="text-4xl font-light leading-none text-[#D4D8E9] sm:text-5xl">
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs text-[#424996]">
                      {str(ins.eyebrow, `Theme One, Insight ${i + 1}`)}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-[#535862]">
                      {str(ins.summary)}
                    </span>
                  </span>
                  <span className="grid size-9 place-items-center rounded-full bg-[#8AC900] group-hover:translate-x-1 transition-transform">
                    <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="themes" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="challenges" placement="before" />

      {!hidden.includes("challenges") && challenges.length > 0 && (
        <EditableBlock sectionId="challenges" label="Training Package Challenges">
          <section
            ref={challengesRef}
            className={`rounded-lg border border-[#E9EAEB] bg-white px-6 py-5 ${
              isChallengesVisible
                ? "animate-card-entrance"
                : "opacity-0 translate-y-6"
            }`}
          >
            <h2 className="text-xl font-semibold">
              {str(
                content.challengesHeading,
                "CSC Correctional Services Training Package — challenges"
              )}
            </h2>
            <div className="mt-4 max-w-[1040px] text-sm leading-6">
              {str(content.challengesIntro) && <p>{str(content.challengesIntro)}</p>}
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {challenges.map((c, i) => (
                  <li key={i}>
                    <LgRichInline text={c} />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="challenges" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
      <CsSourcesCard
        footnotes={data.page.footnotes || []}
        badgeColor="#8AC900"
        badgeTextColor="#252D02"
      />
    </div>
  );
}

/* ── 11. INSIGHT DETAIL (UNIFIED 1, 2, 3) ── */

function CsIndustryInsightAside({ text }: { text: string }) {
  return (
    <aside
      data-report-surface="neutral"
      className="rounded-[14px] border-l-[12px] border-[#9DA8D0] bg-[#E8E9EF] p-6 text-[#535862]"
    >
      <div className="flex items-center gap-4">
        <span className="relative grid size-[70px] shrink-0 place-items-center rounded-full bg-white text-[#424996]">
          <UserRound size={27} strokeWidth={1.5} aria-hidden="true" />
          <MessageSquareText
            size={19}
            strokeWidth={1.5}
            className="absolute right-3 top-2"
            aria-hidden="true"
          />
        </span>
        <h3 className="text-xl font-semibold text-[#252D02]">
          Industry Insight
        </h3>
      </div>
      <p className="mt-4 text-sm leading-6">
        <LgRichInline text={text} />
      </p>
    </aside>
  );
}

function CsInsightDetailView({
  data,
  content,
  onNavigate,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
  onNavigate: (pt: string) => void;
}) {
  const hidden = getHiddenSections(content);
  const insightNum = (num(content.insightNumber, 1) as 1 | 2 | 3) || 1;
  const bands = arr<JsonObj>(content.bands);
  const { ref: bandsRef, visible: isBandsVisible } = useCsReveal(0.06);

  return (
    <div className="space-y-6">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("header") && (
        <EditableBlock sectionId="header" label="Insight Hero Banner">
          <section className="rounded-[14px] border border-[#E9EAEB] bg-white p-5 sm:p-6 animate-card-entrance">
            <div
              data-report-surface="neutral"
              className="flex min-h-[270px] flex-col gap-6 rounded-[14px] border-l-[12px] border-[#424996] bg-[#E8E9EF] px-6 py-6 sm:px-8 lg:flex-row lg:items-center lg:justify-between transition-colors duration-300 hover:bg-[#E3E5EF]"
            >
              <div className="flex min-w-0 gap-5 animate-slide-up">
                <span className="shrink-0 text-5xl font-light leading-none text-[#C8CCDF]">
                  {insightNum}
                </span>
                <div className="max-w-[850px]">
                  <p className="text-sm font-medium text-[#424996]">
                    {str(content.eyebrow, `Theme One, Insight ${insightNum}`)}
                  </p>
                  <h1 className="mt-5 text-2xl font-semibold leading-8">
                    {str(content.title)}
                  </h1>
                  {str(content.detail) && (
                    <p className="mt-5 text-sm leading-6">
                      <LgRichInline text={str(content.detail)} />
                    </p>
                  )}
                </div>
              </div>
              <CsInsightArtwork
                insight={insightNum}
                customImageUrl={str(content.artworkUrl) || undefined}
              />
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="header" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="bands" placement="before" />

      {!hidden.includes("bands") && bands.length > 0 && (
        <EditableBlock sectionId="bands" label="Insight Content Bands">
          <div ref={bandsRef} className="space-y-6">
            {bands.map((band, bi) => {
              const kind = str(band.kind, "full_card");
              const bandRevealClass = isBandsVisible
                ? "animate-card-entrance"
                : "opacity-0 translate-y-6";
              const bandDelay = isBandsVisible
                ? { animationDelay: `${bi * 0.08}s` }
                : undefined;
              if (kind === "role_overview") {
                return (
                  <section
                    key={bi}
                    style={bandDelay}
                    className={`grid items-center gap-6 rounded-[14px] border border-[#E9EAEB] bg-white p-6 lg:grid-cols-[minmax(0,1fr)_252px] ${bandRevealClass}`}
                  >
                    <div>
                      <h2 className="text-2xl font-semibold">
                        {str(band.heading)}
                      </h2>
                      <div className="mt-5 max-w-[850px] space-y-4 text-sm leading-6">
                        {arr<string>(band.paragraphs).map((p, pi) => (
                          <p key={pi}>
                            <LgRichInline text={p} />
                          </p>
                        ))}
                      </div>
                    </div>
                    <span className="order-first grid size-[180px] xl:size-[220px] place-items-center justify-self-center rounded-full bg-[#EDEDF5] text-[#424996] lg:order-last lg:justify-self-end">
                      <BriefcaseBusiness className="size-20 xl:size-24" strokeWidth={1.5} />
                    </span>
                  </section>
                );
              }

              if (kind === "card_with_callout") {
                return (
                  <div
                    key={bi}
                    style={bandDelay}
                    className={`grid gap-6 lg:grid-cols-2 ${bandRevealClass}`}
                  >
                    <section className="rounded-[14px] border border-[#E9EAEB] bg-white p-6">
                      <h2 className="text-2xl font-semibold leading-8 text-[#424996]">
                        {str(band.heading)}
                      </h2>
                      <div className="mt-4 space-y-4 text-sm leading-6 text-[#535862]">
                        {arr<string>(band.paragraphs).map((p, pi) => (
                          <p key={pi}>
                            <LgRichInline text={p} />
                          </p>
                        ))}
                      </div>
                      {str(band.ctaLabel) && str(band.ctaTarget) && (
                        <button
                          type="button"
                          onClick={() => onNavigate(str(band.ctaTarget))}
                          className="mt-4 inline-flex items-center rounded-full bg-[#424996] hover:bg-[#343A7A] px-5 py-2.5 text-xs font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
                        >
                          {str(band.ctaLabel)}
                        </button>
                      )}
                      {arr<string>(band.afterParagraphs).map((p, pi) => (
                        <p key={pi} className="mt-4 text-sm leading-6 text-[#252D02]">
                          <LgRichInline text={p} />
                        </p>
                      ))}
                    </section>
                    <CsIndustryInsightAside text={str(band.callout)} />
                  </div>
                );
              }

              if (kind === "section_heading") {
                return (
                  <section
                    key={bi}
                    className="rounded-[14px] border border-[#E9EAEB] bg-white p-6"
                  >
                    <h2 className="text-2xl font-semibold">{str(band.heading)}</h2>
                  </section>
                );
              }

              if (kind === "kpi_strip") {
                return (
                  <div key={bi} className="grid gap-5 md:grid-cols-3">
                    {arr<JsonObj>(band.metrics).map((m, mi) => (
                      <div
                        key={mi}
                        className="h-full min-h-[190px] rounded-lg border border-[#E9EAEB] bg-white px-5 py-6 hover:-translate-y-1 hover:shadow-md transition-all"
                      >
                        <p className="text-sm font-medium text-[#424996]">
                          {str(m.label)}
                        </p>
                        <p className="mt-5 text-4xl font-semibold text-[#424996]">
                          {str(m.value)}
                        </p>
                        <p className="mt-4 text-sm leading-6 text-[#535862]">
                          <LgRichInline text={str(m.detail)} />
                        </p>
                      </div>
                    ))}
                  </div>
                );
              }

              if (kind === "specialisation_panels") {
                return (
                  <div key={bi} className="grid gap-6 lg:grid-cols-2">
                    {arr<JsonObj>(band.panels).map((pan, pi) => (
                      <section
                        key={pi}
                        className="flex min-w-0 flex-col rounded-lg border border-[#E9EAEB] border-t-[9px] bg-white px-5 py-6 sm:px-6"
                        style={{ borderTopColor: str(pan.accent, "#424996") }}
                      >
                        <h2 className="text-xl font-semibold">{str(pan.title)}</h2>
                        <ul className="mb-8 mt-3 min-h-[175px] list-disc space-y-1 pl-5 text-sm leading-6 text-[#535862]">
                          {arr<string>(pan.items).map((it, ii) => (
                            <li key={ii}>{it}</li>
                          ))}
                        </ul>
                        <figure className="mt-auto min-w-0 rounded-lg border border-[#D5DBE8] bg-white px-3 py-4 sm:px-5">
                          <figcaption className="text-lg font-semibold leading-6 text-[#12224F]">
                            {str(pan.chartTitle)}
                          </figcaption>
                          {str(pan.chartAxis) && (
                            <p className="mt-1 text-xs text-[#68769A]">
                              {str(pan.chartAxis)}
                            </p>
                          )}
                          <CsCompactGroupedColumns
                            groups={arr<CsBarGroup>(pan.groups)}
                            series={arr<CsBarSeries>(pan.series)}
                            max={num(pan.max, 6000)}
                            tickStep={num(pan.tickStep, 1000)}
                            axisLabel="Number of students"
                            chartHeightPx={175}
                            variant="navy"
                          />
                          {str(pan.source) && (
                            <p className="mt-2 text-xs leading-5 text-[#68769A]">
                              <LgRichInline text={str(pan.source)} />
                            </p>
                          )}
                        </figure>
                      </section>
                    ))}
                  </div>
                );
              }

              // default: "full_card"
              return (
                <section
                  key={bi}
                  className="rounded-[14px] border border-[#E9EAEB] bg-white p-6"
                >
                  <h2
                    className={`text-2xl font-semibold ${
                      band.neutralHeading ? "text-[#252D02]" : "text-[#424996]"
                    }`}
                  >
                    {str(band.heading)}
                  </h2>
                  <div className="mt-4 max-w-[850px] space-y-4 text-sm leading-6 text-[#535862]">
                    {arr<string>(band.paragraphs).map((p, pi) => (
                      <p key={pi}>
                        <LgRichInline text={p} />
                      </p>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="bands" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
      <CsSourcesCard footnotes={data.page.footnotes || []} />
    </div>
  );
}

/* ── 12. PROPOSED WORKFORCE STRATEGY ── */

function CsWorkforceStrategiesView({
  data,
  content,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
}) {
  const hidden = getHiddenSections(content);
  const strategies = arr<JsonObj>(content.strategies);

  return (
    <div className="space-y-6">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Strategies Hero Header">
          <section className="flex flex-col gap-6 rounded-[14px] border border-[#E9EAEB] bg-white px-6 py-6 animate-slide-up lg:min-h-[236px] lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-[850px]">
              <span className="inline-flex rounded-full bg-[#424996] px-3 py-1 text-xs font-semibold text-white">
                {str(content.eyebrow, "Workforce Strategies")}
              </span>
              <h1 className="mt-5 text-3xl font-semibold leading-tight sm:text-[40px]">
                {str(
                  content.title,
                  `${data.report.year} Proposed Correctional Services Workforce Strategy`
                )}
              </h1>
              <p className="mt-4 text-sm leading-6 text-[#535862]">
                <LgRichInline text={str(content.intro)} />
              </p>
            </div>
            {str(content.heroImage) && (
              <img
                src={resolveCmsAssetUrl(str(content.heroImage))}
                alt=""
                className="h-auto w-full max-w-[480px] shrink-0 animate-zoom-in transition-transform duration-300 hover:scale-[1.02]"
              />
            )}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="strategies" placement="before" />

      {!hidden.includes("strategies") && (
        <EditableBlock sectionId="strategies" label="Proposed Strategies Cards">
          <div className="space-y-6">
            {strategies.map((st, idx) => (
              <section
                key={idx}
                style={{ animationDelay: `${idx * 0.1}s` }}
                className="overflow-hidden rounded-[14px] border border-[#E9EAEB] bg-white animate-card-entrance"
              >
                <div className="h-[10px] bg-[#424996]" />
                <div className="p-6">
                  <span className="inline-flex rounded-full bg-[#424996] px-3 py-1 text-xs font-semibold uppercase text-white">
                    {str(st.badge, `Strategy ${idx + 1}`)}
                  </span>
                  <h2 className="mt-6 max-w-[870px] text-xl font-semibold leading-[1.3]">
                    <LgRichInline text={str(st.title)} />
                  </h2>
                  <div className="mt-6 grid gap-10 border-t border-[#E9EAEB] pt-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.9fr)]">
                    <div className="space-y-5 text-sm leading-6">
                      {str(st.workforceInsight) && (
                        <div>
                          <h3 className="font-semibold">Workforce Insight:</h3>
                          <p className="mt-1 text-[#777B83]">{str(st.workforceInsight)}</p>
                        </div>
                      )}
                      {str(st.jscFunction) && (
                        <div>
                          <h3 className="font-semibold">JSC Function:</h3>
                          <p className="mt-1 text-[#777B83]">{str(st.jscFunction)}</p>
                        </div>
                      )}
                      {str(st.objective) && (
                        <div>
                          <h3 className="font-semibold">Objective:</h3>
                          <p className="mt-1 text-[#777B83]">{str(st.objective)}</p>
                        </div>
                      )}
                      <div>
                        <h3 className="font-semibold">Approach:</h3>
                        {str(st.approachIntro) && (
                          <p className="mt-1 text-[#777B83]">{str(st.approachIntro)}</p>
                        )}
                        {arr<string>(st.capabilityAreas).length > 0 && (
                          <ul className="list-disc pl-5 text-[#777B83]">
                            {arr<string>(st.capabilityAreas).map((c) => (
                              <li key={c}>{c}</li>
                            ))}
                          </ul>
                        )}
                        {str(st.approachOutro) && (
                          <p className="mt-1 text-[#777B83]">{str(st.approachOutro)}</p>
                        )}
                      </div>
                      {str(st.deliverable) && (
                        <div>
                          <h3 className="font-semibold">Deliverable:</h3>
                          <p className="mt-1 text-[#777B83]">{str(st.deliverable)}</p>
                        </div>
                      )}
                      {str(st.impact) && (
                        <div>
                          <h3 className="font-semibold">Impact:</h3>
                          <p className="mt-1 text-[#777B83]">{str(st.impact)}</p>
                        </div>
                      )}
                      {str(st.timing) && (
                        <div>
                          <h3 className="font-semibold">Anticipated timing:</h3>
                          <p className="mt-1 text-[#777B83]">{str(st.timing)}</p>
                        </div>
                      )}
                    </div>
                    <aside className="text-sm leading-6">
                      <h3 className="font-semibold">Key Stakeholders:</h3>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {arr<string>(st.stakeholders).map((s) => (
                          <li
                            key={s}
                            className="rounded-full bg-[#E8E9EF] px-3 py-1 text-xs font-semibold leading-5 text-[#424996]"
                          >
                            {s}
                          </li>
                        ))}
                      </ul>
                    </aside>
                  </div>
                </div>
              </section>
            ))}
          </div>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="strategies" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
      <CsSourcesCard footnotes={data.page.footnotes || []} />
    </div>
  );
}

/* ── 13. STRATEGY UPDATE HUB (2024 & 2025) ── */

function CsStrategyUpdateHubView({
  content,
  onNavigate,
}: {
  content: JsonObj;
  onNavigate: (pt: string) => void;
}) {
  const hidden = getHiddenSections(content);
  const challenges = arr<JsonObj>(content.challenges);
  const projects = arr<JsonObj>(content.projects);
  const projectStyle = str(content.projectCardStyle, "button");

  return (
    <div className="space-y-6">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Update Hub Hero">
          <section className="flex flex-col gap-6 rounded-[14px] border border-[#E9EAEB] bg-white p-6 animate-slide-up lg:min-h-[208px] lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-[850px]">
              <span className="inline-flex rounded-full bg-[#424996] px-3 py-1 text-xs font-semibold text-white">
                {str(content.eyebrow)}
              </span>
              <h1 className="mt-5 text-3xl font-semibold leading-tight sm:text-[40px]">
                {str(content.title)}
              </h1>
              {arr<string>(content.paragraphs).map((p, i) => (
                <p key={i} className="mt-4 text-sm leading-6">
                  <LgRichInline text={p} />
                </p>
              ))}
            </div>
            {str(content.heroImage) && (
              <img
                src={resolveCmsAssetUrl(str(content.heroImage))}
                alt=""
                className="h-auto w-full max-w-[480px] shrink-0 animate-zoom-in"
              />
            )}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="challenges" placement="before" />

      {!hidden.includes("challenges") && challenges.length > 0 && (
        <EditableBlock sectionId="challenges" label="Workforce Challenges">
          <section className="grid items-stretch gap-6 lg:grid-cols-2">
            {challenges.map((ch, i) => (
              <article
                key={i}
                style={{ animationDelay: `${i * 0.1}s` }}
                className="overflow-hidden rounded-[14px] border border-[#E9EAEB] bg-white animate-card-entrance"
              >
                <div
                  className="h-[11px]"
                  style={{
                    backgroundColor: str(
                      ch.accent,
                      i % 2 === 0 ? "#9DA8D0" : "#424996"
                    ),
                  }}
                />
                <div className="p-6">
                  <p className="text-sm font-medium text-[#424996]">
                    {str(ch.label)}
                  </p>
                  <h2 className="mt-4 text-xl font-semibold">{str(ch.title)}</h2>
                  {str(ch.summary) && (
                    <p className="mt-3 text-sm leading-6 text-[#535862]">
                      <LgRichInline text={str(ch.summary)} />
                    </p>
                  )}
                  {arr<string>(ch.bullets).length > 0 && (
                    <ul className="mt-5 list-disc space-y-1 pl-5 text-sm leading-6 text-[#535862]">
                      {arr<string>(ch.bullets).map((b, bi) => (
                        <li key={bi}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            ))}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="challenges" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="projects" placement="before" />

      {!hidden.includes("projects") && projects.length > 0 && (
        <EditableBlock sectionId="projects" label="Projects">
          {projectStyle === "arrow_circle" ? (
            <section className="rounded-[14px] border border-[#E9EAEB] bg-white p-6">
              {str(content.projectsHeading) && (
                <h2 className="text-2xl font-semibold text-[#424996]">
                  {str(content.projectsHeading)}
                </h2>
              )}
              {str(content.projectsIntro) && (
                <p className="mt-3 max-w-[850px] text-sm leading-6 text-[#535862]">
                  {str(content.projectsIntro)}
                </p>
              )}
              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                {projects.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => onNavigate(str(p.targetPageType))}
                    className="group overflow-hidden rounded-[14px] border border-[#E9EAEB] bg-white text-left hover:-translate-y-1 hover:shadow-md transition-all cursor-pointer"
                  >
                    <span
                      className="block h-[11px]"
                      style={{
                        backgroundColor: str(
                          p.accent,
                          i % 2 === 0 ? "#9DA8D0" : "#424996"
                        ),
                      }}
                    />
                    <span className="flex min-h-[138px] items-center justify-between gap-5 p-6">
                      <span>
                        <span className="block text-sm font-medium text-[#424996]">
                          {str(p.eyebrow)}
                        </span>
                        <span className="mt-4 block text-xl font-semibold leading-7">
                          {str(p.title)}
                        </span>
                      </span>
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#8AC900] group-hover:translate-x-1 transition-transform">
                        <ArrowRight className="size-5" />
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <div className="grid items-start gap-6 lg:grid-cols-2">
              {projects.map((p, i) => (
                <section
                  key={i}
                  className="overflow-hidden rounded-[14px] border border-[#E9EAEB] bg-white"
                >
                  <div
                    className="h-[11px]"
                    style={{
                      backgroundColor: str(
                        p.accent,
                        i % 2 === 0 ? "#9DA8D0" : "#424996"
                      ),
                    }}
                  />
                  <div className="flex min-h-[288px] flex-col p-6">
                    <p className="text-sm font-medium text-[#424996]">
                      {str(p.eyebrow)}
                    </p>
                    <h2 className="mt-4 text-xl font-semibold">{str(p.title)}</h2>
                    <p className="mt-4 flex-1 text-sm leading-6 text-[#535862]">
                      <LgRichInline text={str(p.summary)} />
                    </p>
                    <button
                      data-report-action="primary"
                      type="button"
                      onClick={() => onNavigate(str(p.targetPageType))}
                      className="mt-6 inline-flex w-fit items-center gap-3 rounded-full bg-[#8AC900] hover:bg-[#9ED41F] px-5 py-2.5 text-sm font-semibold text-[#252D02] cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowRight className="size-4" />
                    </button>
                  </div>
                </section>
              ))}
            </div>
          )}
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="projects" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
    </div>
  );
}

/* ── 14. STRATEGY PROJECT DETAIL (ALL 4 UPDATE DETAIL PAGES) ── */

function CsStrategyProjectDetailView({ content }: { content: JsonObj }) {
  const hidden = getHiddenSections(content);
  const aims = arr<string>(content.aims);
  const priorities = arr<JsonObj>(content.priorities);
  const reportParts = arr<JsonObj>(content.reportParts);
  const table = (content.table as JsonObj) || null;
  const recommendations = arr<JsonObj>(content.recommendations);
  const progressBox = (content.progressBox as JsonObj) || {};

  return (
    <div className="space-y-5">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Project Hero">
          <section className="flex flex-col gap-6 rounded-[14px] border border-[#E9EAEB] bg-white p-6 animate-slide-up lg:min-h-[232px] lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-[820px]">
              <span className="inline-flex rounded-full bg-[#424996] px-3 py-1 text-xs font-semibold text-white">
                {str(content.eyebrow)}
              </span>
              <h1 className="mt-5 text-3xl font-semibold leading-tight sm:text-[40px]">
                {str(content.title)}
              </h1>
              {arr<string>(content.paragraphs).map((p, i) => (
                <p key={i} className="mt-4 text-sm leading-6">
                  <LgRichInline text={p} />
                </p>
              ))}
            </div>
            {str(content.heroImage) && (
              <img
                src={resolveCmsAssetUrl(str(content.heroImage))}
                alt=""
                className="h-auto w-full max-w-[480px] shrink-0 lg:mt-6 animate-zoom-in"
              />
            )}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="aims" placement="before" />

      {!hidden.includes("aims") && aims.length > 0 && (
        <EditableBlock sectionId="aims" label="Project Aims">
          <section className="space-y-5">
            <h2 className="px-6 text-xl font-semibold">
              {str(content.aimsHeading, "This project aims to:")}
            </h2>
            <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
              {aims.map((aim, i) => (
                <li
                  data-report-surface="neutral"
                  key={i}
                  style={{ animationDelay: `${i * 0.08}s` }}
                  className="flex min-h-[180px] gap-4 rounded-[14px] border border-[#E2E6F1] bg-[#E9EDF6] p-6 text-[#424996] animate-card-entrance"
                >
                  <span className="text-[40px] font-semibold leading-none text-[#D5D9E5]">
                    {i + 1}
                  </span>
                  <span className="text-sm font-semibold leading-6">{aim}</span>
                </li>
              ))}
            </ol>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="aims" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="priorities" placement="before" />

      {!hidden.includes("priorities") && priorities.length > 0 && (
        <EditableBlock sectionId="priorities" label="Strategic Priorities">
          <section className="grid gap-5 md:grid-cols-3">
            {str(content.prioritiesLead) && (
              <p className="text-sm leading-6 md:col-span-3">
                {str(content.prioritiesLead)}
              </p>
            )}
            {priorities.map((pr, i) => (
              <article
                data-report-surface="neutral"
                key={i}
                className="min-h-[160px] rounded-[14px] border-l-[10px] border-[#424996] bg-[#E8E9EF] p-6"
              >
                <h2 className="text-base font-semibold">{str(pr.title)}</h2>
                <p className="mt-2 text-sm leading-6">{str(pr.description)}</p>
              </article>
            ))}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="priorities" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="parts" placement="before" />

      {!hidden.includes("parts") && reportParts.length > 0 && (
        <EditableBlock sectionId="parts" label="Report Parts">
          <section className="rounded-[14px] border border-[#E9EAEB] bg-white p-6">
            {str(content.partsHeading) && (
              <h2 className="text-base font-semibold">{str(content.partsHeading)}</h2>
            )}
            <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {reportParts.map((pt, i) => (
                <article
                  data-report-surface="neutral"
                  key={i}
                  className="min-h-[260px] rounded-[14px] border border-[#E9EAEB] bg-[#F4F4F6] p-6"
                >
                  <h3 className="text-[40px] font-semibold leading-none text-[#D9DAE1]">
                    {str(pt.title)}
                  </h3>
                  <p className="mt-7 text-sm leading-6 text-[#535862]">
                    {str(pt.description)}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="parts" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="table" placement="before" />

      {!hidden.includes("table") && table && arr(table.rows).length > 0 && (
        <EditableBlock sectionId="table" label="Findings & Recommendations Table">
          <section className="space-y-4 pt-1">
            {str(table.heading) && (
              <h2 className="max-w-[1000px] px-6 text-base font-semibold leading-6">
                {str(table.heading)}
              </h2>
            )}
            {str(table.subheading) && (
              <h3 className="px-6 text-base font-semibold">
                {str(table.subheading)}
              </h3>
            )}
            <div className="overflow-x-auto rounded-[12px] border border-[#E9EAEB] bg-white">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm leading-6">
                <thead className="bg-[#F4F4F4] text-[#252D02]">
                  <tr>
                    <th className="w-[35.5%] border-r border-[#E9EAEB] px-6 py-3 font-medium">
                      {str(table.col1Header, "Item")}
                    </th>
                    <th className="px-5 py-3 font-medium">
                      {str(table.col2Header, "Description")}
                    </th>
                  </tr>
                </thead>
                <tbody className="text-[#535862]">
                  {arr<JsonObj>(table.rows).map((r, i) => (
                    <tr key={i} className="border-t border-[#E9EAEB] hover:bg-[#F9FAF5]">
                      <th
                        scope="row"
                        className="border-r border-[#E9EAEB] px-6 py-4 text-left font-semibold"
                      >
                        <div className="flex items-start gap-3">
                          <span className="shrink-0 font-semibold tabular-nums text-[#424996]">
                            {i + 1}.
                          </span>
                          <span>{str(r.col1)}</span>
                        </div>
                      </th>
                      <td className="px-5 py-4">{str(r.col2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="table" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="recommendations" placement="before" />

      {!hidden.includes("recommendations") && recommendations.length > 0 && (
        <EditableBlock sectionId="recommendations" label="Recommendations Cards">
          <section className="space-y-5 pt-1">
            {str(content.recommendationsHeading) && (
              <h2 className="text-base font-semibold">
                {str(content.recommendationsHeading)}
              </h2>
            )}
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
              {recommendations.map((rec, i) => (
                <article
                  key={i}
                  style={{ animationDelay: `${i * 0.08}s` }}
                  className="min-h-[340px] rounded-[14px] border border-[#E9EAEB] bg-white p-6 text-sm leading-6 text-[#535862] animate-card-entrance"
                >
                  {str(rec.icon) && (
                    <img
                      src={resolveCmsAssetUrl(str(rec.icon))}
                      alt=""
                      className="mb-7 size-[100px]"
                    />
                  )}
                  <p>{str(rec.text)}</p>
                  {str(rec.outcome) && (
                    <p className="mt-2 font-medium text-[#252D02]">
                      Primary Outcome: {str(rec.outcome)}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="recommendations" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="progress" placement="before" />

      {!hidden.includes("progress") && str(progressBox.title || progressBox.body) && (
        <EditableBlock sectionId="progress" label="Next Steps / Progress Update">
          <section
            data-report-surface="neutral"
            className="overflow-hidden rounded-[14px] border-l-[10px] border-[#424996] bg-[#E8E9EF] px-6 py-6"
          >
            <h2 className="text-xl font-semibold">{str(progressBox.title, "Next Steps")}</h2>
            {str(progressBox.body) && (
              <p className="mt-4 max-w-[930px] text-sm leading-6">
                <LgRichInline text={str(progressBox.body)} />
              </p>
            )}
            {arr<string>(progressBox.bullets).length > 0 && (
              <ul className="mt-2 max-w-[1000px] list-disc space-y-1 pl-6 text-sm leading-6">
                {arr<string>(progressBox.bullets).map((b, bi) => (
                  <li key={bi}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="progress" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
    </div>
  );
}

/* ── 15. EXISTING INDUSTRY-SECTOR STRATEGIES (STICKY INDIGO READER) ── */

function CsExistingStrategiesView({
  content,
  onNavigate,
}: {
  content: JsonObj;
  onNavigate: (pt: string) => void;
}) {
  const hidden = getHiddenSections(content);
  const strategies = arr<JsonObj>(content.strategies);
  const [selected, setSelected] = useState(0);
  const current = strategies[selected] || strategies[0];

  const renderSummaryBlocks = (item: JsonObj) => {
    const blocks = arr<JsonObj>(item.summaryBlocks);
    if (blocks.length > 0) {
      return blocks.map((blk, bi) => {
        if (str(blk.type) === "bullets") {
          return (
            <ul
              key={bi}
              className="list-disc pl-6 space-y-1.5 text-sm leading-6 text-[#535862]"
            >
              {arr<string>(blk.items).map((li, lii) => (
                <li key={lii}>{li}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={bi} className="text-sm leading-6 text-[#535862]">
            <LgRichInline text={str(blk.text)} />
          </p>
        );
      });
    }
    return str(item.summary)
      .split("\n\n")
      .filter(Boolean)
      .map((para, pi) => (
        <p key={pi} className="text-sm leading-6 text-[#535862]">
          <LgRichInline text={para} />
        </p>
      ));
  };

  return (
    <div className="space-y-6">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Existing Strategies Hero">
          <section className="flex flex-col gap-6 rounded-[14px] border border-[#E9EAEB] bg-white p-6 animate-slide-up lg:min-h-[208px] lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-[820px]">
              <span className="inline-flex rounded-full bg-[#EDEDF5] px-3 py-1 text-xs font-semibold text-[#424996]">
                {str(content.eyebrow, "Workforce Strategies")}
              </span>
              <h1 className="mt-5 text-3xl font-semibold leading-tight sm:text-[40px]">
                {str(content.title, "Existing Industry-Sector Strategies")}
              </h1>
              <p className="mt-4 text-sm leading-6 text-[#535862]">
                <LgRichInline text={str(content.subtitle)} />
              </p>
            </div>
            {str(content.heroImage) && (
              <img
                src={resolveCmsAssetUrl(str(content.heroImage))}
                alt=""
                className="h-auto w-full max-w-[460px] shrink-0 animate-zoom-in"
              />
            )}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="strategies" placement="before" />

      {!hidden.includes("strategies") && strategies.length > 0 && current && (
        <EditableBlock sectionId="strategies" label="Jurisdiction Strategies Reader">
          <section className="flex flex-col gap-6 lg:grid lg:items-start lg:grid-cols-[400px_minmax(0,1fr)]">
            <div className="sticky top-[60px] z-30 min-w-0 rounded-lg border border-[#E9EAEB] bg-[#FAFAF0] p-3 lg:hidden">
              <label className="block text-xs font-semibold text-[#424996]">
                Select Strategy · {selected + 1} of {strategies.length}
              </label>
              <select
                value={selected}
                onChange={(e) => setSelected(Number(e.target.value))}
                className="mt-2 block h-11 w-full rounded-md border border-[#424996] bg-white px-3 text-sm"
              >
                {strategies.map((st, i) => (
                  <option key={i} value={i}>
                    {str(st.number, String(i + 1).padStart(2, "0"))} ·{" "}
                    {str(st.jurisdiction)} — {str(st.title)}
                  </option>
                ))}
              </select>
            </div>

            <div className="hidden space-y-2 lg:block lg:sticky lg:top-[84px] lg:max-h-[calc(100vh-110px)] lg:overflow-y-auto lg:pr-1">
              {strategies.map((st, i) => {
                const isAct = i === selected;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelected(i)}
                    className={`grid w-full grid-cols-[1fr_36px] items-center gap-3 rounded-lg border p-4 text-left cursor-pointer transition-all ${
                      isAct
                        ? "border-[#424996] bg-[#E8E9EF] shadow-sm"
                        : "border-[#E9EAEB] bg-white hover:border-[#9DA8D0]"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold uppercase text-[#424996]">
                        {str(st.number)} · {str(st.jurisdiction)}
                      </span>
                      <span className="mt-1 block text-xs font-bold leading-5 text-[#252D02]">
                        {str(st.title)}
                      </span>
                    </div>
                    <span
                      className={`grid size-8 place-items-center rounded-full ${
                        isAct ? "bg-white border border-[#D5D7DA]" : "bg-[#8AC900]"
                      }`}
                    >
                      <ArrowRight size={14} />
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              key={selected}
              className="rounded-[14px] bg-[#E8E8E8] p-5 sm:p-6 space-y-5 animate-content-switch"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full bg-[#424996] px-3 py-1 text-xs font-bold text-white">
                  {str(current.number)} · {str(current.jurisdiction)}
                </span>
                <button
                  data-report-action="primary"
                  type="button"
                  onClick={() =>
                    selected < strategies.length - 1
                      ? setSelected(selected + 1)
                      : onNavigate("federal_initiatives")
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#8AC900] hover:bg-[#78AF00] px-4 py-1.5 text-xs font-bold text-[#252D02] cursor-pointer"
                >
                  <span>
                    {selected < strategies.length - 1
                      ? "Next Strategy"
                      : "Federal Government Initiatives"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                <h2 className="text-xl sm:text-2xl font-bold text-[#252D02]">
                  {str(current.title)}
                </h2>
                {str(current.period) && (
                  <span className="inline-block rounded-full bg-[#E6E9DF] px-3 py-1 text-xs font-semibold text-[#252D02]">
                    {str(current.period)}
                  </span>
                )}
              </div>

              <div className="rounded-xl bg-[#FAFAF0] p-5 sm:p-6 space-y-6">
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#424996]">
                    Summary
                  </h3>
                  <div className="space-y-3">{renderSummaryBlocks(current)}</div>
                </div>

                <div className="space-y-3 border-t border-[#E9EAEB] pt-5">
                  <h3 className="text-sm font-bold text-[#252D02]">
                    How this informs Public Skills Australia&apos;s work
                  </h3>
                  {[
                    ["Consultation", str(current.consultation)],
                    ["2024 Workforce Plan", str(current.update2024)],
                    ["2025 Workforce Insights", str(current.update2025)],
                    ["2026 Proposed Strategy", str(current.update2026)],
                  ]
                    .filter(([, text]) => Boolean(text && text !== "Not applicable."))
                    .map(([label, text]) => (
                      <div
                        key={label}
                        className="rounded-xl border-l-[12px] border-[#424996] bg-[#E8E9EF] p-4 space-y-1"
                      >
                        <span className="text-xs font-bold uppercase text-[#424996]">
                          {label}
                        </span>
                        <p className="text-sm leading-6 text-[#535862] whitespace-pre-line">
                          <LgRichInline text={text} />
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="strategies" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
    </div>
  );
}

/* ── 16. FEDERAL GOVERNMENT INITIATIVES (PSA GREEN READER) ── */

function CsFederalInitiativesView({
  content,
  onNavigate,
}: {
  content: JsonObj;
  onNavigate: (pt: string) => void;
}) {
  const hidden = getHiddenSections(content);
  const initiatives = arr<JsonObj>(content.initiatives);
  const [selected, setSelected] = useState(0);
  const current = initiatives[selected] || initiatives[0];

  return (
    <div className="space-y-6">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Federal Initiatives Hero">
          <section className="flex flex-col gap-6 rounded-[14px] border border-[#E9EAEB] bg-white p-6 animate-slide-up lg:min-h-[208px] lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-[820px]">
              <span className="inline-flex rounded-full bg-[#424996] px-3 py-1 text-xs font-semibold text-white">
                {str(content.eyebrow, "Workforce Strategies")}
              </span>
              <h1 className="mt-5 text-3xl font-semibold leading-tight sm:text-[40px]">
                {str(content.title, "Federal Government Initiatives")}
              </h1>
              <p className="mt-4 text-sm leading-6 text-[#535862]">
                <LgRichInline text={str(content.subtitle)} />
              </p>
            </div>
            {str(content.heroImage) && (
              <img
                src={resolveCmsAssetUrl(str(content.heroImage))}
                alt=""
                className="h-auto w-full max-w-[460px] shrink-0 animate-zoom-in"
              />
            )}
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="initiatives" placement="before" />

      {!hidden.includes("initiatives") && initiatives.length > 0 && current && (
        <EditableBlock sectionId="initiatives" label="Federal Initiatives Reader">
          <section className="flex flex-col gap-6 lg:grid lg:items-start lg:grid-cols-[400px_minmax(0,1fr)]">
            <div className="sticky top-[60px] z-30 min-w-0 rounded-lg border border-[#E9EAEB] bg-[#FAFAF0] p-3 lg:hidden">
              <label className="block text-xs font-semibold text-[#598303]">
                Select Initiative · {selected + 1} of {initiatives.length}
              </label>
              <select
                value={selected}
                onChange={(e) => setSelected(Number(e.target.value))}
                className="mt-2 block h-11 w-full rounded-md border border-[#598303] bg-white px-3 text-sm"
              >
                {initiatives.map((it, i) => (
                  <option key={i} value={i}>
                    {str(it.number)} · {str(it.title)}
                  </option>
                ))}
              </select>
            </div>

            <div className="hidden space-y-2 lg:block lg:sticky lg:top-[84px] lg:max-h-[calc(100vh-110px)] lg:overflow-y-auto lg:pr-1">
              {initiatives.map((it, i) => {
                const isAct = i === selected;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelected(i)}
                    className={`grid w-full grid-cols-[1fr_36px] items-center gap-3 rounded-lg border p-4 text-left cursor-pointer transition-all ${
                      isAct
                        ? "border-[#598303] bg-[#F0F3E5] shadow-sm"
                        : "border-[#E9EAEB] bg-white hover:border-[#9AB954]"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold uppercase text-[#598303]">
                        {str(it.number)} · {str(it.owner)}
                      </span>
                      <span className="mt-1 block text-xs font-bold leading-5 text-[#252D02]">
                        {str(it.title)}
                      </span>
                    </div>
                    <span
                      className={`grid size-8 place-items-center rounded-full ${
                        isAct ? "bg-white border border-[#D5D7DA]" : "bg-[#8AC900]"
                      }`}
                    >
                      <ArrowRight size={14} />
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              key={selected}
              className="rounded-[14px] bg-[#E6E9DF] p-5 sm:p-6 space-y-5 animate-content-switch"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full bg-[#598303] px-3 py-1 text-xs font-bold text-white">
                  {str(current.number)} · {str(current.owner)}
                </span>
                <button
                  data-report-action="primary"
                  type="button"
                  onClick={() =>
                    selected < initiatives.length - 1
                      ? setSelected(selected + 1)
                      : onNavigate("looking_forward")
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#8AC900] hover:bg-[#78AF00] px-4 py-1.5 text-xs font-bold text-[#252D02] cursor-pointer"
                >
                  <span>
                    {selected < initiatives.length - 1
                      ? "Next Initiative"
                      : "Looking Forward"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                <h2 className="text-xl sm:text-2xl font-bold text-[#252D02]">
                  {str(current.title)}
                </h2>
                {str(current.period) && (
                  <span className="inline-block rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#598303]">
                    {str(current.period)}
                  </span>
                )}
              </div>

              <div className="rounded-xl bg-[#FAFAF0] p-5 sm:p-6 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#598303]">
                  Summary
                </h3>
                {arr<string>(current.summary).map((para, pi) => (
                  <p key={pi} className="text-sm leading-6 text-[#535862]">
                    <LgRichInline text={para} />
                  </p>
                ))}
                {arr<string>(current.priorities).length > 0 && (
                  <ul className="list-disc pl-6 space-y-1.5 text-sm leading-6 text-[#535862]">
                    {arr<string>(current.priorities).map((pr, pri) => (
                      <li key={pri}>{pr}</li>
                    ))}
                  </ul>
                )}
                {arr<string>(current.recommendations).length > 0 && (
                  <ol className="list-decimal pl-6 space-y-1.5 text-sm leading-6 text-[#535862]">
                    {arr<string>(current.recommendations).map((rec, rci) => (
                      <li key={rci}>{rec}</li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="initiatives" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
    </div>
  );
}

/* ── 17. LOOKING FORWARD ── */

function CsLookingForwardView({
  data,
  content,
  onNavigate,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
  onNavigate: (pt: string) => void;
}) {
  const hidden = getHiddenSections(content);
  const broader = arr<JsonObj>(content.broaderPriorities);
  const emerging = arr<JsonObj>(content.emergingPriorities);
  const bottomButtons = resolveLgHeroButtons(content, [
    {
      label: `Download ${data.report.year} PDF`,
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
    {
      label: "Contact Public Skills Australia",
      variant: "outline-white",
      linkType: "url",
      href: data.report.contactUrl || "https://publicskillsaustralia.org.au/contact",
      openInNewTab: true,
    },
  ]);

  return (
    <div className="space-y-6">
      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Looking Forward Hero">
          <section className="grid min-h-[285px] items-center gap-8 rounded-md border border-[#ECECE5] bg-white px-6 py-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)] lg:px-8">
            <div className="animate-slide-up">
              <p className="text-xs font-medium uppercase text-[#54710F]">
                {str(content.eyebrow, "Looking Forward")}
              </p>
              <h1 className="mt-5 text-[34px] font-bold leading-tight text-[#006C30] sm:text-[40px]">
                {str(content.title, `${data.report.year + 1} and Beyond`)}
              </h1>
              <p className="mt-5 max-w-[780px] text-sm leading-6">
                <LgRichInline text={str(content.intro)} />
              </p>
            </div>
            <img
              src={resolveCmsAssetUrl(
                str(content.heroImage, "/images/hero-graphic-looking-forward.png")
              )}
              alt=""
              className="mx-auto h-auto w-full max-w-[512px] animate-zoom-in transition-transform duration-300 hover:scale-[1.03]"
            />
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="cards" placement="before" />

      {!hidden.includes("cards") && (
        <EditableBlock sectionId="cards" label="Broader & Emerging Priorities">
          <div className="space-y-6">
            {str(content.broaderIntro) && (
              <p className="animate-slide-up text-sm leading-6">{str(content.broaderIntro)}</p>
            )}
            <section className="grid gap-6 md:grid-cols-2">
              {broader.map((b, i) => (
                <article
                  key={i}
                  style={{ animationDelay: `${0.12 + i * 0.12}s` }}
                  className="group min-h-[208px] overflow-hidden rounded-md border border-[#ECECE5] bg-white animate-card-entrance hover:-translate-y-1 hover:border-[#90AF57] hover:shadow-md transition-all"
                >
                  <div className="h-2 bg-[#006C30]" />
                  <div className="p-6">
                    <span className="grid size-14 place-items-center rounded-full bg-[#E9EDDF] text-[#006C30] transition-transform duration-300 group-hover:scale-110">
                      <CsLucideIcon name={str(b.icon, "users-round")} className="size-7" />
                    </span>
                    <p className="mt-5 text-xs font-medium text-[#54710F]">
                      {str(b.label, "Broader priority")}
                    </p>
                    <h2 className="mt-2 text-lg font-semibold leading-6">
                      {str(b.title)}
                    </h2>
                  </div>
                </article>
              ))}
            </section>

            {str(content.emergingIntro) && (
              <p className="animate-slide-up text-sm leading-6">{str(content.emergingIntro)}</p>
            )}
            <section className="grid gap-6 md:grid-cols-2">
              {emerging.map((em, i) => (
                <article
                  key={i}
                  style={{ animationDelay: `${0.36 + i * 0.12}s` }}
                  className="group min-h-[208px] overflow-hidden rounded-md border border-[#ECECE5] bg-white animate-card-entrance hover:-translate-y-1 hover:border-[#9DA7D0] hover:shadow-md transition-all"
                >
                  <div
                    className={`h-2 ${i === 0 ? "bg-[#9DA7D0]" : "bg-[#424996]"}`}
                  />
                  <div className="p-6">
                    <span className="grid size-14 place-items-center rounded-full bg-[#ECEEF8] text-[#424996] transition-transform duration-300 group-hover:scale-110">
                      <CsLucideIcon name={str(em.icon, "map-pin")} className="size-7" />
                    </span>
                    <p className="mt-5 text-xs font-medium text-[#424996]">
                      {str(em.label, "Emerging priority")}
                    </p>
                    <h2 className="mt-2 text-lg font-semibold leading-6">
                      {str(em.title)}
                    </h2>
                  </div>
                </article>
              ))}
            </section>
          </div>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="cards" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="summary_box" placement="before" />

      {!hidden.includes("summary_box") && (
        <EditableBlock sectionId="summary_box" label="Closing Callout & Actions">
          <div className="space-y-6">
            {str(content.calloutText) && (
              <p
                data-report-surface="neutral"
                className="rounded-md border border-[#8AC900] bg-[#EFF4D6] px-6 py-5 text-sm leading-6"
              >
                <LgRichInline text={str(content.calloutText)} />
              </p>
            )}
            <LgHeroActionButtons
              buttons={bottomButtons}
              align="center"
              onNavigate={onNavigate}
            />
          </div>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="summary_box" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="__bottom__" />
    </div>
  );
}

/* ── 18. DOWNLOADS (INDIGO) ── */

function CsDownloadsView({
  data,
  content,
  onNavigate,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
  onNavigate: (pt: string) => void;
}) {
  const router = useRouter();
  const hidden = getHiddenSections(content);
  const full = (content.fullReport as JsonObj) || {};
  const previous = arr<JsonObj>(content.previousReports);
  const pdfHref = sanitizeHref(str(full.url, data.report.pdfFileUrl || "#"));

  return (
    <div className="space-y-6">
      <CorrectionalServicesReportUtilityRow>
        <button
          data-report-action="secondary"
          type="button"
          onClick={() => {
            if (window.history.length > 1) router.back();
            else onNavigate("introduction");
          }}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-[#B2DB79] bg-white px-5 text-xs font-semibold text-[#54710F] hover:shadow-sm cursor-pointer"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back</span>
        </button>
      </CorrectionalServicesReportUtilityRow>

      <LgCustomSectionSlot anchor="__top__" />

      {!hidden.includes("hero") && (
        <EditableBlock sectionId="hero" label="Downloads Hero Header">
          <section className="relative flex min-h-[194px] items-center overflow-hidden rounded-md border border-[#ECECE5] bg-white px-6 py-8 sm:px-8">
            <div className="relative z-10 max-w-[1050px] animate-slide-up">
              <p className="text-xs font-medium text-[#54710F]">
                {str(content.eyebrow, "Download PDF")}
              </p>
              <h1 className="mt-5 text-[29px] font-semibold leading-tight text-[#424996] sm:text-[38px]">
                {str(
                  content.title,
                  "Correctional Services Workforce Insights Reports downloadable PDFs"
                )}
              </h1>
            </div>
            <div className="pointer-events-none absolute inset-y-0 right-0 w-[36%] animate-zoom-in">
              <img
                src="/images/hero-graphic-downloads.png"
                alt=""
                className="h-full w-full object-cover object-right opacity-20 lg:opacity-100"
              />
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="hero" placement="after" showAddButton={false} />
      <LgCustomSectionSlot anchor="full_report" placement="before" />

      <section className="grid items-stretch gap-6 lg:grid-cols-2">
        {!hidden.includes("full_report") && (
          <EditableBlock sectionId="full_report" label="Full Report PDF Card">
            <article
              data-report-surface="neutral"
              style={{ animationDelay: "0.12s" }}
              className="group flex min-h-[310px] h-full flex-col rounded-md bg-[#424996] p-6 text-white animate-card-entrance transition-all duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-8"
            >
              <p className="text-xs font-medium">
                {str(full.heading, "FULL REPORT")}
              </p>
              <img
                src="/images/downloads-full-report-icon.png"
                alt=""
                className="mt-6 size-[100px] [filter:hue-rotate(90deg)] transition-transform duration-300 group-hover:scale-110"
              />
              <h2 className="mt-5 text-xl font-semibold leading-7">
                {str(full.title, data.report.title)}
              </h2>
              <div className="mt-auto pt-6">
                <a
                  href={pdfHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group/download inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs font-semibold text-[#424996] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#EFF4D6] hover:shadow-md no-underline"
                >
                  <span>{str(full.buttonLabel, `Open ${data.report.year} PDF`)}</span>
                  <ExternalLink className="size-4 transition-transform duration-300 group-hover/download:-translate-y-0.5 group-hover/download:translate-x-0.5" />
                </a>
              </div>
            </article>
          </EditableBlock>
        )}

        {!hidden.includes("previous_reports") && (
          <EditableBlock sectionId="previous_reports" label="Previous Reports Card">
            <article
              style={{ animationDelay: "0.24s" }}
              className="min-h-[310px] h-full overflow-hidden rounded-md border border-[#ECECE5] bg-white animate-card-entrance transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="h-2 bg-[#424996]" />
              <div className="px-6 py-6 sm:px-8">
                <h2 className="text-xs font-medium text-[#535862]">
                  {str(content.previousHeading, "PREVIOUS REPORTS")}
                </h2>
                <div className="mt-8 space-y-4">
                  {previous.map((pr, i) => (
                    <a
                      key={i}
                      href={sanitizeHref(str(pr.url, "#"))}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ animationDelay: `${0.45 + i * 0.12}s` }}
                      className="flex min-h-[58px] w-full items-center justify-between gap-4 rounded-full border border-[#8589B5] bg-[#F0F0F7] px-5 py-3 text-left text-xs font-semibold text-[#424996] animate-content-switch transition-all duration-300 hover:border-[#424996] hover:bg-[#E9EAF3] hover:shadow-sm no-underline"
                    >
                      <span>
                        {str(pr.year)} {str(pr.title)}
                      </span>
                      <ExternalLink className="size-4 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            </article>
          </EditableBlock>
        )}
      </section>

      <LgCustomSectionSlot anchor="__bottom__" />
    </div>
  );
}

/* ── 19. LEGACY ALIAS: STATE & TERRITORY (RE-THEMED TO CS INDIGO) ── */

function CsStateTerritoryView({
  data,
  content,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
}) {
  const jurisdictions = arr<JsonObj>(content.jurisdictions);
  const [activeCode, setActiveCode] = useState(
    str(jurisdictions[0]?.code, "ACT")
  );
  const active =
    jurisdictions.find((j) => str(j.code) === activeCode) || jurisdictions[0];
  const maxFac = Math.max(
    1,
    ...jurisdictions.map((j) => num(j.facilities, 0))
  );

  return (
    <div className="space-y-6">
      <LgCustomSectionSlot anchor="__top__" />

      <EditableBlock sectionId="header" label="State Profile Header">
        <section className="rounded-2xl border border-[#E9EAEB] bg-white p-6 space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#F0F0F7] px-3 py-1 text-xs font-bold text-[#424996]">
            <MapPinned className="w-3.5 h-3.5" />
            <span>Jurisdiction Breakdown</span>
          </span>
          <h1 className="text-3xl font-bold text-[#252D02]">
            {str(content.title, data.page.title)}
          </h1>
          {str(content.intro) && (
            <p className="text-sm text-[#535862] max-w-3xl leading-relaxed">
              <LgRichInline text={str(content.intro)} />
            </p>
          )}
        </section>
      </EditableBlock>

      {jurisdictions.length > 0 && active && (
        <EditableBlock sectionId="states" label="Jurisdiction Profiles">
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-2">
              {jurisdictions.map((j) => {
                const code = str(j.code);
                const isAct = code === str(active.code);
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setActiveCode(code)}
                    className={`w-full rounded-xl border p-4 text-left flex items-center justify-between cursor-pointer transition-all ${
                      isAct
                        ? "border-[#424996] bg-[#E8E9EF] font-bold text-[#252D02]"
                        : "border-[#E9EAEB] bg-white hover:border-[#9DA8D0]"
                    }`}
                  >
                    <span>
                      <span className="text-xs font-bold text-[#424996] mr-2">
                        {code}
                      </span>
                      <span className="text-sm">{str(j.name)}</span>
                    </span>
                    <span className="text-xs font-bold text-[#424996]">
                      {num(j.facilities)} facilities
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 rounded-2xl border border-[#E9EAEB] bg-white p-6 space-y-6">
              <h2 className="text-2xl font-bold text-[#424996]">
                {str(active.name)} ({str(active.code)})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl border border-[#DDE2F0] bg-[#F0F1F9] p-4">
                  <span className="text-xs font-bold text-[#424996] uppercase">
                    Employees (2025)
                  </span>
                  <div className="mt-2 text-2xl font-bold text-[#252D02]">
                    {str(active.employees)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#DDE2F0] bg-[#F0F1F9] p-4">
                  <span className="text-xs font-bold text-[#424996] uppercase">
                    Custodial Facilities
                  </span>
                  <div className="mt-2 text-2xl font-bold text-[#252D02]">
                    {num(active.facilities)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#DDE2F0] bg-[#F0F1F9] p-4">
                  <span className="text-xs font-bold text-[#424996] uppercase">
                    Operating Expenditure
                  </span>
                  <div className="mt-2 text-2xl font-bold text-[#252D02]">
                    {str(active.expenditure)}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[#252D02]">
                  Custodial Facilities by Jurisdiction
                </h3>
                {jurisdictions.map((j) => {
                  const fac = num(j.facilities, 0);
                  const pct = Math.max(4, Math.round((fac / maxFac) * 100));
                  return (
                    <div key={str(j.code)} className="grid grid-cols-[54px_1fr_44px] items-center gap-3 text-xs">
                      <span className="font-bold text-[#424996]">{str(j.code)}</span>
                      <div className="h-4 rounded-full bg-[#F0F1F9] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor:
                              str(j.code) === str(active.code)
                                ? "#424996"
                                : "#9DA8D0",
                          }}
                        />
                      </div>
                      <span className="text-right font-bold text-[#252D02]">
                        {fac}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </EditableBlock>
      )}

      <LgCustomSectionSlot anchor="__bottom__" />
      <CsSourcesCard footnotes={data.page.footnotes || []} twoColumns />
    </div>
  );
}

/* ── MAIN DISPATCHER ── */

export function CorrectionalServicesCmsPageView({
  data,
  content,
  onNavigate,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
  shellSlug: string;
  onNavigate: (pt: string) => void;
}) {
  const template = str(content.csTemplate, data.page.pageType);

  const renderTemplate = () => {
    switch (template) {
      case "introduction":
        return (
          <CsIntroductionView
            data={data}
            content={content}
            onNavigate={onNavigate}
          />
        );
      case "about":
        return (
          <CsAboutView data={data} content={content} onNavigate={onNavigate} />
        );
      case "methodology":
        return (
          <CsMethodologyView content={content} onNavigate={onNavigate} />
        );
      case "drivers_of_change":
        return <CsDriversOfChangeView data={data} content={content} />;
      case "executive_summary":
        return (
          <CsExecutiveSummaryView
            data={data}
            content={content}
            onNavigate={onNavigate}
          />
        );
      case "industry_overview":
        return (
          <CsIndustryOverviewView
            data={data}
            content={content}
            onNavigate={onNavigate}
          />
        );
      case "data_story":
      case "industry_profile":
      case "industry_profile_community":
        return <CsDataStoryView data={data} content={content} />;
      case "industry_profile_presentation":
        return <CsIndustryProfilePresentationView data={data} content={content} />;
      case "workforce_insights_intro":
      case "workforce_insights":
        return <CsWorkforceInsightsIntroView data={data} content={content} />;
      case "workforce_insights_overview":
      case "workforce_insights_2026":
        return (
          <CsWorkforceInsightsOverviewView
            data={data}
            content={content}
            onNavigate={onNavigate}
          />
        );
      case "insight_detail":
      case "workforce_insights_skills_capabilities":
      case "workforce_insights_specialisations":
      case "workforce_insights_career_pathways":
        return (
          <CsInsightDetailView
            data={data}
            content={content}
            onNavigate={onNavigate}
          />
        );
      case "workforce_strategies":
        return <CsWorkforceStrategiesView data={data} content={content} />;
      case "strategy_update_hub":
      case "update_2024_strategies":
      case "update_2025_strategies":
        return (
          <CsStrategyUpdateHubView content={content} onNavigate={onNavigate} />
        );
      case "strategy_project_detail":
      case "update_2024_demand_management":
      case "update_2024_workforce_mobility":
      case "update_2025_training_pathways":
      case "update_2025_first_nations_participation":
        return <CsStrategyProjectDetailView content={content} />;
      case "existing_strategies":
        return (
          <CsExistingStrategiesView content={content} onNavigate={onNavigate} />
        );
      case "federal_initiatives":
        return (
          <CsFederalInitiativesView content={content} onNavigate={onNavigate} />
        );
      case "looking_forward":
        return (
          <CsLookingForwardView
            data={data}
            content={content}
            onNavigate={onNavigate}
          />
        );
      case "downloads":
        return (
          <CsDownloadsView
            data={data}
            content={content}
            onNavigate={onNavigate}
          />
        );
      case "state_territory":
        return <CsStateTerritoryView data={data} content={content} />;
      case "custom_page":
      default:
        return (
          <UniversalCustomPageView
            data={data}
            content={content}
            onNavigate={onNavigate}
          />
        );
    }
  };

  return (
    <LgBuilderContentProvider content={content} onNavigate={onNavigate}>
      {renderTemplate()}
    </LgBuilderContentProvider>
  );
}
