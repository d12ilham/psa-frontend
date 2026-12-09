"use client";

import React from "react";
import { ExternalLink, FileText, Plus } from "lucide-react";
import { EditableBlock, useVisualEdit } from "@/components/cms/VisualEditContext";
import { useCmsBlockTheme } from "@/components/cms/CmsBlockThemeContext";
import {
  LgBuilderContentProvider,
  LgCustomSectionSlot,
} from "@/components/cms/LgCustomBlocksRenderer";
import {
  LgHeroActionButtons,
  LgRichInline,
} from "@/components/cms/LgHeroActionButtons";
import { getLgEyebrowColorStyle, resolveLgHeroButtons } from "@/lib/lgHeroButtons";
import {
  getLgBorderStyle,
  getLgHeadingStyle,
  getLgTextStyle,
  getSectionStyleObj,
} from "@/lib/lgStyleHelpers";
import { sanitizeHref, type PublicReportPageResponse } from "@/lib/cmsApi";

type JsonObj = Record<string, unknown>;

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

export function UniversalCustomPageView({
  data,
  content,
  onNavigate,
}: {
  data: PublicReportPageResponse;
  content: JsonObj;
  onNavigate: (pt: string) => void;
}) {
  const blockTheme = useCmsBlockTheme();
  const { enabled: visualEditEnabled, onSelectSection } = useVisualEdit();
  const heroStyle = getSectionStyleObj(content, "hero");
  const eyebrow = str(content.eyebrow);
  const title = str(content.title, data.page.title);
  const intro = str(content.intro);
  const heroButtons = resolveLgHeroButtons(content, []);
  const footnotes = data.page.footnotes || [];

  const eyebrowStyle = getLgEyebrowColorStyle(content) || {
    color: blockTheme.eyebrow,
  };

  return (
    <LgBuilderContentProvider content={content} onNavigate={onNavigate}>
      <div className="space-y-6">
        <LgCustomSectionSlot anchor="__top__" />

        <EditableBlock sectionId="hero" label="Page Header & Intro">
          <section
            data-report-surface="card"
            style={getLgBorderStyle(heroStyle, "all")}
            className="bg-white border border-gray200 rounded-2xl p-6 sm:p-8 space-y-4"
          >
            {eyebrow && (
              <span
                style={eyebrowStyle}
                className="text-xs font-semibold uppercase tracking-wider block"
              >
                {eyebrow}
              </span>
            )}
            <h1
              style={getLgHeadingStyle(heroStyle)}
              className="text-2xl sm:text-4xl font-bold text-gray800 leading-tight"
            >
              {title}
            </h1>
            {intro && (
              <p
                style={getLgTextStyle(heroStyle)}
                className="text-sm sm:text-base text-gray600 leading-relaxed max-w-4xl"
              >
                <LgRichInline text={intro} />
              </p>
            )}
            {heroButtons.length > 0 && (
              <LgHeroActionButtons
                buttons={heroButtons}
                onNavigate={onNavigate}
              />
            )}
          </section>
        </EditableBlock>

        <LgCustomSectionSlot
          anchor="hero"
          placement="after"
          showAddButton={false}
        />
        <LgCustomSectionSlot anchor="__bottom__" />

        {footnotes.length > 0 ? (
          <EditableBlock sectionId="footnotes" label="Sources & Footnotes">
            <section
              data-report-sources
              aria-label="Sources and Footnotes"
              className="bg-white border border-gray200 rounded-2xl p-6 sm:p-8 space-y-4"
            >
              <h3 className="font-bold text-xl text-gray800">Footnotes</h3>
              <div className="space-y-3 text-xs text-gray600 leading-relaxed">
                {footnotes.map((fn, idx) => (
                  <div
                    key={idx}
                    id={`footnote-${fn.number}`}
                    className="flex items-start gap-2.5 scroll-mt-24"
                  >
                    <span
                      className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1 rounded-full text-white text-[10px] font-bold shrink-0 mt-0.5"
                      style={{ backgroundColor: blockTheme.primary }}
                    >
                      {fn.number}
                    </span>
                    <div className="flex-1 min-w-0">
                      <em className="font-semibold italic text-gray800">
                        {fn.sourceName}
                      </em>
                      {fn.text ? <span> — {fn.text}</span> : null}
                      {fn.url && (
                        <>
                          {" "}
                          <a
                            href={sanitizeHref(fn.url)}
                            target={fn.openInNewTab === false ? "_self" : "_blank"}
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold underline"
                            style={{ color: blockTheme.eyebrow }}
                          >
                            <span>View source</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </EditableBlock>
        ) : (
          visualEditEnabled && (
            <EditableBlock sectionId="footnotes" label="Sources & Footnotes">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelectSection("footnotes");
                }}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-dashed border-[#D5D7DA] bg-white hover:bg-[#F7F8F0] text-xs font-semibold text-[#535862] cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Sources &amp; Footnotes (0)</span>
                <Plus className="w-3.5 h-3.5" />
              </button>
            </EditableBlock>
          )
        )}
      </div>
    </LgBuilderContentProvider>
  );
}
