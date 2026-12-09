"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Download, Menu, X } from "lucide-react";

import { resolveSector, SITE_SETTINGS } from "@/config/reports/sectors";
import FederalStateReportHeader from "@/components/reports/federal-state/FederalStateReportHeader";
import { sanitizeHref, type CmsNavMenuItem } from "@/lib/cmsApi";
import { buildDefaultLgNavMenu } from "@/lib/lgNavMenu";
import ReportHomeLink from "./ReportHomeLink";

export interface CmsHeaderNavItem {
  pageType: string;
  title: string;
}

interface ReportHeaderProps {
  slug: string;
  report: {
    year?: { label: string };
    pdfFileUrl?: string;
    industry?: { slug?: string; name?: string };
  };
  currentPage?: string;
  sectorPalette?: boolean;
  cmsNavPages?: CmsHeaderNavItem[];
  cmsNavMenu?: CmsNavMenuItem[];
}

export default function ReportHeader({
  slug,
  report,
  currentPage,
  sectorPalette = false,
  cmsNavPages,
  cmsNavMenu,
}: ReportHeaderProps) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const sector = resolveSector(report?.industry?.slug || report?.industry?.name, slug);
  const isLocalGovernment = sector.id === "local-government";
  const isCorrectionalServices = sector.id === "correctional-services";
  const activeNavClass = isCorrectionalServices
    ? "text-[#8AC900] font-bold"
    : "text-accent font-bold";
  const inactiveNavClass = isCorrectionalServices
    ? "text-white hover:text-[#8AC900]"
    : "text-white/80 hover:text-white";
  const dropdownClass = `absolute top-full left-0 hidden group-hover:block ${isCorrectionalServices ? "bg-[#252D02]" : "bg-[#161b01]"} border border-white/10 rounded-xl p-2 space-y-1 z-50 shadow-xl`;

  if (sector.id === "federal-state") {
    return <FederalStateReportHeader slug={slug} year={report?.year?.label || sector.defaultYear} sectorPalette={sectorPalette} />;
  }

  const hasCustomLgMenu = Boolean(cmsNavMenu && cmsNavMenu.length > 0);
  const useDynamicLgNav = Boolean(
    isLocalGovernment && (hasCustomLgMenu || (cmsNavPages && cmsNavPages.length > 0))
  );
  const yearLabel = report?.year?.label || sector.defaultYear;
  const effectiveLgMenu: CmsNavMenuItem[] = useDynamicLgNav
    ? hasCustomLgMenu
      ? (cmsNavMenu as CmsNavMenuItem[])
      : buildDefaultLgNavMenu(cmsNavPages || [], Number(yearLabel) || undefined)
    : [];

  const handleNavTarget = (target: {
    pageType?: string;
    url?: string;
    openInNewTab?: boolean;
  }) => {
    if (target.url?.trim()) {
      const safe = sanitizeHref(target.url);
      if (safe === "#") return;
      if (target.openInNewTab || /^https?:/i.test(safe)) {
        window.open(safe, "_blank", "noopener,noreferrer");
      } else {
        router.push(safe);
      }
      return;
    }
    if (target.pageType) {
      router.push(`/reports/${slug}/${target.pageType}`);
    }
  };

  const isNavPageActive = (pageType?: string): boolean => {
    if (!pageType || !currentPage) return false;
    if (currentPage === pageType) return true;
    if (pageType === "drivers_of_change" && currentPage === "megatrends") {
      return true;
    }
    if (
      pageType === "workforce_insights" &&
      /^theme[12]_insight_\d+$/i.test(currentPage)
    ) {
      return true;
    }
    return false;
  };

  return (
    <header
      className="text-white sticky top-0 z-50 transition-colors"
      style={{ backgroundColor: isCorrectionalServices ? "#252D02" : sector.theme.headerBg }}
    >
      <div className="max-w-360 mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 font-bold text-base text-white sm:gap-3">
          {(isLocalGovernment || isCorrectionalServices) && (
            <a
              href="https://publicskillsaustralia.org.au/"
              aria-label="Visit the Public Skills Australia website"
              className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <Image
                src={SITE_SETTINGS.logoLightUrl}
                alt="Public Skills Australia"
                width={180}
                height={48}
                className="h-7 w-auto max-w-[112px] object-contain sm:h-9 sm:max-w-[150px]"
              />
            </a>
          )}
          <ReportHomeLink />
        </div>

        <nav className="order-last hidden w-full items-center justify-center gap-4 text-xs font-semibold md:flex lg:gap-6 2xl:order-none 2xl:w-auto">
          {useDynamicLgNav ? (
            <>
              {effectiveLgMenu.map((item) => {
                const subItems = item.children || [];
                const hasSubs = subItems.length > 0;
                const isActive =
                  isNavPageActive(item.pageType) ||
                  subItems.some((c) => isNavPageActive(c.pageType));
                const hasAction = Boolean(item.pageType || item.url?.trim());

                if (hasSubs) {
                  return (
                    <div key={item.id} className="relative group py-1">
                      <button
                        type="button"
                        onClick={() => hasAction && handleNavTarget(item)}
                        className={`flex items-center gap-1 cursor-pointer ${
                          isActive ? activeNavClass : inactiveNavClass
                        }`}
                      >
                        {item.label} <span>▾</span>
                      </button>
                      <div className={`${dropdownClass} min-w-60`}>
                        {subItems.map((sub) => {
                          const subActive = isNavPageActive(sub.pageType);
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => handleNavTarget(sub)}
                              aria-current={subActive ? "page" : undefined}
                              className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors cursor-pointer ${
                                subActive
                                  ? `${activeNavClass} bg-white/10`
                                  : sub.highlight
                                    ? "text-accent font-semibold hover:bg-white/10"
                                    : `${inactiveNavClass} hover:bg-white/10`
                              }`}
                            >
                              {sub.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavTarget(item)}
                    className={`transition-colors cursor-pointer ${
                      isActive ? activeNavClass : inactiveNavClass
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </>
          ) : (
            <>
          {/* 1. ABOUT DROPDOWN */}
          <div className="relative group py-1">
            <button className={`flex items-center gap-1 cursor-pointer ${currentPage === "about" || currentPage === "introduction" || currentPage === "methodology" ? activeNavClass : inactiveNavClass}`}>
              About <span>▾</span>
            </button>
            <div className={`${dropdownClass} min-w-48`}>
              <button
                onClick={() => router.push(`/reports/${slug}/introduction`)}
                className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors ${currentPage === "introduction" ? `${activeNavClass} bg-white/10` : `${inactiveNavClass} hover:bg-white/10`}`}
              >
                Introduction
              </button>
              <button
                onClick={() => router.push(`/reports/${slug}/about`)}
                className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors ${currentPage === "about" ? `${activeNavClass} bg-white/10` : `${inactiveNavClass} hover:bg-white/10`}`}
              >
                About Public Skills Australia
              </button>
              <button
                onClick={() => router.push(`/reports/${slug}/methodology`)}
                className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors ${currentPage === "methodology" ? `${activeNavClass} bg-white/10` : `${inactiveNavClass} hover:bg-white/10`}`}
              >
                Methodology
              </button>
            </div>
          </div>

          {/* 2. EXECUTIVE SUMMARY */}
          <button
            onClick={() => router.push(`/reports/${slug}/executive_summary`)}
            className={`transition-colors cursor-pointer ${currentPage === "executive_summary" ? activeNavClass : inactiveNavClass}`}
          >
            Executive Summary
          </button>

          {/* 3. AFTER ROUTING UPDATE: DRIVERS OF CHANGE */}
          <button
            onClick={() => router.push(`/reports/${slug}/drivers_of_change`)}
            className={`transition-colors cursor-pointer ${currentPage === "drivers_of_change" || currentPage === "megatrends" ? activeNavClass : inactiveNavClass}`}
          >
            Drivers of Change
          </button>

          {/* 4. INDUSTRY OVERVIEW DROPDOWN */}
          <div className="relative group py-1">
            <button
              onClick={() => router.push(`/reports/${slug}/industry_overview`)}
              className={`flex items-center gap-1 cursor-pointer ${currentPage === "industry_overview" || currentPage === "industry_profile" || (isLocalGovernment && currentPage === "state_territory") ? activeNavClass : inactiveNavClass}`}
            >
              Industry Overview <span>▾</span>
            </button>
            <div className={`${dropdownClass} ${isLocalGovernment ? "min-w-64" : "min-w-56"}`}>
              <button
                onClick={() =>
                  router.push(`/reports/${slug}/industry_overview`)
                }
                className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors ${currentPage === "industry_overview" ? `${activeNavClass} bg-white/10` : `${inactiveNavClass} hover:bg-white/10`}`}
              >
                Industry-Sector Overview
              </button>
              {isLocalGovernment && (
                <button
                  onClick={() => router.push(`/reports/${slug}/state_territory`)}
                  aria-current={currentPage === "state_territory" ? "page" : undefined}
                  className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors text-accent hover:bg-white/10 ${currentPage === "state_territory" ? "font-bold bg-white/10" : "font-semibold"}`}
                >
                  State and Territory Workforce Profile
                </button>
              )}
              <button
                onClick={() => router.push(`/reports/${slug}/${isCorrectionalServices ? "industry_profile_presentation" : "industry_profile"}`)}
                className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors ${currentPage === "industry_profile" ? `${activeNavClass} bg-white/10` : `${inactiveNavClass} hover:bg-white/10`}`}
              >
                Industry Profile
              </button>
            </div>
          </div>
          {/* 5. WORKFORCE INSIGHTS DROPDOWN */}
          <div className="relative group py-1">
            <button
              onClick={() => router.push(`/reports/${slug}/workforce_insights`)}
              className={`flex items-center gap-1 cursor-pointer ${currentPage === "workforce_insights" || (isCorrectionalServices && currentPage === "workforce_insights_2026") || currentPage === "contextualisation_of_qualifications" || currentPage === "contextualisation" ? activeNavClass : inactiveNavClass}`}
            >
              Workforce Insights <span>▾</span>
            </button>
            <div className={`${dropdownClass} min-w-56 ${isCorrectionalServices ? "group-focus-within:block" : ""}`}>
              {isCorrectionalServices && (
                <button
                  onClick={() => router.push(`/reports/${slug}/workforce_insights`)}
                  aria-current={currentPage === "workforce_insights" ? "page" : undefined}
                  className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors ${currentPage === "workforce_insights" ? `${activeNavClass} bg-white/10` : `${inactiveNavClass} hover:bg-white/10`}`}
                >
                  Community Corrections Introduction
                </button>
              )}
              <button
                onClick={() =>
                  router.push(`/reports/${slug}/${isCorrectionalServices ? "workforce_insights_2026" : "workforce_insights"}`)
                }
                aria-current={isCorrectionalServices && currentPage === "workforce_insights_2026" ? "page" : undefined}
                className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors ${currentPage === (isCorrectionalServices ? "workforce_insights_2026" : "workforce_insights") ? `${activeNavClass} bg-white/10` : `${inactiveNavClass} hover:bg-white/10`}`}
              >
                Workforce Insights Overview
              </button>
            </div>
          </div>


          {/* 6. WORKFORCE STRATEGIES DROPDOWN */}
          <div className="relative group py-1">
            <button
              onClick={() =>
                router.push(`/reports/${slug}/workforce_strategies`)
              }
              className={`flex items-center gap-1 cursor-pointer ${currentPage === "workforce_strategies" || currentPage === "update_2024_strategies" || currentPage === "update_2024_demand_management" || currentPage === "update_2024_workforce_mobility" || currentPage === "update_2025_strategies" || currentPage === "update_2025_training_pathways" || currentPage === "update_2025_first_nations_participation" || currentPage === "existing_strategies" || currentPage === "industry_strategies" || currentPage === "federal_initiatives" || currentPage === "federal_government_initiatives" ? activeNavClass : inactiveNavClass}`}
            >
              Workforce Strategies <span>▾</span>
            </button>
            <div className={`${dropdownClass} min-w-64`}>
              <button
                onClick={() =>
                  router.push(`/reports/${slug}/workforce_strategies`)
                }
                className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors ${currentPage === "workforce_strategies" ? `${activeNavClass} bg-white/10` : `${inactiveNavClass} hover:bg-white/10`}`}
              >
                2026 Proposed Strategies
              </button>
              {isCorrectionalServices && (
                <button
                  onClick={() => router.push(`/reports/${slug}/update_2024_strategies`)}
                  className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors ${currentPage === "update_2024_strategies" || currentPage === "update_2024_demand_management" || currentPage === "update_2024_workforce_mobility" ? `${activeNavClass} bg-white/10` : `${inactiveNavClass} hover:bg-white/10`}`}
                >
                  Update on 2024 Strategies
                </button>
              )}
              <button
                onClick={() =>
                  router.push(`/reports/${slug}/update_2025_strategies`)
                }
                className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors ${currentPage === "update_2025_strategies" || currentPage === "update_2025_training_pathways" || currentPage === "update_2025_first_nations_participation" ? `${activeNavClass} bg-white/10` : `${inactiveNavClass} hover:bg-white/10`}`}
              >
                Update on 2025 Strategies
              </button>
              <button
                onClick={() =>
                  router.push(`/reports/${slug}/existing_strategies`)
                }
                className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors ${currentPage === "existing_strategies" || currentPage === "industry_strategies" ? `${activeNavClass} bg-white/10` : `${inactiveNavClass} hover:bg-white/10`}`}
              >
                Existing Industry-Sector Strategies
              </button>
              <button
                onClick={() =>
                  router.push(`/reports/${slug}/federal_initiatives`)
                }
                className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors ${currentPage === "federal_initiatives" || currentPage === "federal_government_initiatives" ? `${activeNavClass} bg-white/10` : `${inactiveNavClass} hover:bg-white/10`}`}
              >
                Federal Government Initiatives
              </button>
            </div>
          </div>


          {/* 7. LOOKING FORWARD (NO ARROW) */}
          <button
            onClick={() => router.push(`/reports/${slug}/looking_forward`)}
            className={`transition-colors cursor-pointer ${currentPage === "looking_forward" ? activeNavClass : inactiveNavClass}`}
          >
            Looking Forward
          </button>
            </>
          )}
        </nav>

        {/* 8. DOWNLOAD CTA + MOBILE HAMBURGER (LG CMS) */}
        <div className="shrink-0 flex items-center gap-2">
          <button
            onClick={() => router.push(`/reports/${slug}/downloads`)}
            className="text-white text-xs font-bold px-4 py-2 rounded-full flex items-center gap-2 transition-colors cursor-pointer"
            style={{ backgroundColor: isCorrectionalServices ? "#046D2A" : sector.theme.primaryColor }}
          >
            <span className="sr-only sm:not-sr-only">Download {yearLabel} PDF</span>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          {useDynamicLgNav && (
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg border border-white/20 text-white hover:bg-white/10 cursor-pointer"
              aria-label={mobileOpen ? "Close chapter navigation" : "Open chapter navigation"}
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {useDynamicLgNav && mobileOpen && (
        <div className="md:hidden border-t border-white/15 bg-[#161b01] px-4 py-3 space-y-1 max-h-[70vh] overflow-y-auto">
          {effectiveLgMenu.map((item) => {
            const subItems = item.children || [];
            const isActive = isNavPageActive(item.pageType);
            const hasTarget = Boolean(item.pageType || item.url?.trim());
            return (
              <div key={item.id} className="space-y-0.5">
                {hasTarget ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      handleNavTarget(item);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      isActive
                        ? "bg-white/15 text-[#8AC900] font-bold"
                        : "text-white/90 hover:bg-white/10"
                    }`}
                  >
                    {item.label}
                  </button>
                ) : (
                  <div className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-white/60">
                    {item.label}
                  </div>
                )}
                {subItems.length > 0 && (
                  <div className="pl-3 space-y-0.5 border-l border-white/15 ml-3">
                    {subItems.map((sub) => {
                      const subActive = isNavPageActive(sub.pageType);
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            setMobileOpen(false);
                            handleNavTarget(sub);
                          }}
                          className={`w-full text-left px-3 py-1.5 rounded-lg text-xs cursor-pointer ${
                            subActive
                              ? "bg-white/15 text-[#8AC900] font-bold"
                              : sub.highlight
                                ? "text-[#8AC900] font-semibold hover:bg-white/10"
                                : "text-white/80 hover:bg-white/10"
                          }`}
                        >
                          {sub.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </header>
  );
}
