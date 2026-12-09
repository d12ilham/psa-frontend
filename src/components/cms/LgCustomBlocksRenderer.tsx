"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { EditableBlock, useVisualEdit } from "@/components/cms/VisualEditContext";
import {
  LgBuilderProvider,
  useLgBuilderContent,
} from "@/components/cms/LgBuilderContext";
import {
  LgHeroActionButtons,
  LgRichInline,
} from "@/components/cms/LgHeroActionButtons";
import { useCmsBlockTheme } from "@/components/cms/CmsBlockThemeContext";
import { resolveCmsAssetUrl, sanitizeHref } from "@/lib/cmsApi";
import { LgInteractiveChart } from "@/components/cms/LgInteractiveChart";
import {
  getCustomSections,
  getSectionColumns,
  getSectionExtras,
  type LgCustomSection,
  type LgSectionColumnLayout,
  type LgSectionElement,
} from "@/lib/lgCustomBlocks";
import {
  getLgBorderStyle,
  getLgHeadingStyle,
  getLgTextStyle,
  mergeStyleProps,
  type LgStyleProps,
} from "@/lib/lgStyleHelpers";

function gridColsClass(cols?: number): string {
  if (cols === 1) return "grid-cols-1";
  if (cols === 4) return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";
  if (cols === 3) return "grid-cols-1 md:grid-cols-3";
  return "grid-cols-1 md:grid-cols-2";
}

export function LgSectionElementsRenderer({
  elements,
  onNavigate,
  parentStyle,
}: {
  elements: LgSectionElement[];
  onNavigate: (pt: string) => void;
  parentStyle?: LgStyleProps;
}) {
  const blockTheme = useCmsBlockTheme();
  const isNonLg = blockTheme.sectorCode !== "local-government";
  if (!elements || elements.length === 0) return null;

  return (
    <div className="space-y-4">
      {elements.map((el, idx) => {
        switch (el.type) {
          case "heading": {
            const Tag = el.level || "h2";
            const baseCls =
              Tag === "h4"
                ? "text-base sm:text-lg font-bold text-gray800 leading-snug"
                : Tag === "h3"
                  ? "text-xl sm:text-2xl font-bold text-gray800 leading-snug"
                  : "text-2xl sm:text-3xl font-bold text-gray800 leading-tight";
            const style = {
              ...getLgHeadingStyle(parentStyle || {}),
              ...(el.color ? { color: el.color } : {}),
              ...(el.fontSize ? { fontSize: el.fontSize } : {}),
            };
            const eyebrowCol =
              el.eyebrowColor || (isNonLg ? blockTheme.eyebrow : undefined);
            return (
              <div key={idx} className="space-y-1">
                {el.eyebrow && (
                  <span
                    className="text-xs font-semibold uppercase tracking-wider text-notes block"
                    style={eyebrowCol ? { color: eyebrowCol } : undefined}
                  >
                    {el.eyebrow}
                  </span>
                )}
                <Tag
                  className={baseCls}
                  style={Object.keys(style).length ? style : undefined}
                >
                  {el.text}
                </Tag>
              </div>
            );
          }

          case "paragraph": {
            const style = {
              ...getLgTextStyle(parentStyle || {}),
              ...(el.color ? { color: el.color } : {}),
              ...(el.fontSize ? { fontSize: el.fontSize } : {}),
            };
            return (
              <p
                key={idx}
                className="text-xs sm:text-sm text-gray600 leading-relaxed font-normal"
                style={Object.keys(style).length ? style : undefined}
              >
                <LgRichInline text={el.text} />
              </p>
            );
          }

          case "list": {
            const style = {
              ...getLgTextStyle(parentStyle || {}),
              ...(el.color ? { color: el.color } : {}),
              ...(el.fontSize ? { fontSize: el.fontSize } : {}),
            };
            return (
              <div key={idx} className="space-y-2">
                {el.title && (
                  <h4
                    className="text-sm font-bold text-gray800"
                    style={getLgHeadingStyle(parentStyle || {})}
                  >
                    {el.title}
                  </h4>
                )}
                <ul
                  className="space-y-1.5 pl-5 list-disc text-xs sm:text-sm text-gray600 leading-relaxed"
                  style={Object.keys(style).length ? style : undefined}
                >
                  {(el.items || []).map((it, i) => (
                    <li
                      key={i}
                      style={
                        el.bulletColor
                          ? { accentColor: el.bulletColor }
                          : undefined
                      }
                    >
                      <LgRichInline text={it} />
                    </li>
                  ))}
                </ul>
              </div>
            );
          }

          case "stats":
            return (
              <div
                key={idx}
                className={`grid ${gridColsClass(el.columns || 3)} gap-4`}
              >
                {(el.items || []).map((st, si) => {
                  const sStyle = mergeStyleProps(
                    parentStyle,
                    st as unknown as Record<string, unknown>
                  );
                  return (
                    <div
                      key={si}
                      style={getLgBorderStyle(sStyle, "all")}
                      className="bg-white border border-gray200 rounded-xl p-4 flex items-start gap-3.5"
                    >
                      {st.icon && (
                        <img
                          src={st.icon}
                          alt=""
                          className="w-12 h-12 shrink-0 object-contain"
                        />
                      )}
                      <div className="space-y-1">
                        <span
                          style={{
                            ...(isNonLg ? { color: blockTheme.accent } : {}),
                            ...(getLgHeadingStyle(sStyle) || {}),
                          }}
                          className="text-2xl font-bold text-[#8AC900] block leading-none"
                        >
                          {st.prefix || ""}
                          {st.value}
                          {st.suffix || ""}
                        </span>
                        <p
                          style={getLgTextStyle(sStyle)}
                          className="text-xs text-gray600 leading-normal"
                        >
                          {st.label}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            );

          case "chart": {
            const hStyle = {
              ...getLgHeadingStyle(parentStyle || {}),
              ...(el.headingColor ? { color: el.headingColor } : {}),
              ...(el.headingSize ? { fontSize: el.headingSize } : {}),
            };
            const tStyle = {
              ...getLgTextStyle(parentStyle || {}),
              ...(el.textColor ? { color: el.textColor } : {}),
              ...(el.textSize ? { fontSize: el.textSize } : {}),
            };
            return (
              <div
                key={idx}
                className="bg-white border border-gray200 rounded-2xl p-5 space-y-4"
              >
                {el.title && (
                  <h3
                    className="font-bold text-lg text-gray800"
                    style={Object.keys(hStyle).length ? hStyle : undefined}
                  >
                    {el.title}
                  </h3>
                )}
                <LgInteractiveChart
                  chartType={el.chartType || "bar"}
                  items={el.items || []}
                  defaultColor={el.defaultColor || blockTheme.accent}
                  palette={blockTheme.chartPalette}
                  unitSuffix={el.unitSuffix || ""}
                  showValues={el.showValues !== false}
                />
                {el.sourceText && (
                  <p
                    className="text-xs text-notes border-t border-gray200 pt-3 leading-relaxed"
                    style={Object.keys(tStyle).length ? tStyle : undefined}
                  >
                    <LgRichInline text={el.sourceText} />
                  </p>
                )}
              </div>
            );
          }

          case "cards":
            return (
              <div
                key={idx}
                className={`grid ${gridColsClass(el.columns || 2)} gap-5 items-stretch`}
              >
                {(el.items || []).map((c, ci) => {
                  const cStyle = mergeStyleProps(
                    parentStyle,
                    c as unknown as Record<string, unknown>
                  );
                  return (
                    <div
                      key={ci}
                      style={{
                        ...(c.borderColor
                          ? { borderTopColor: c.borderColor }
                          : isNonLg
                            ? { borderTopColor: blockTheme.primary }
                            : {}),
                        ...getLgBorderStyle(cStyle, "top"),
                      }}
                      className="bg-white rounded-2xl border border-gray200 border-t-8 p-5 flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1 flex-1 min-w-0">
                            {c.eyebrow && (
                              <span
                                className="text-[11px] font-bold uppercase text-notes block"
                                style={isNonLg ? { color: blockTheme.eyebrow } : undefined}
                              >
                                {c.eyebrow}
                              </span>
                            )}
                            <h3
                              style={getLgHeadingStyle(cStyle)}
                              className="text-base sm:text-lg font-bold text-gray800 leading-snug"
                            >
                              {c.title}
                            </h3>
                          </div>
                          {c.icon && (
                            <div
                              className="w-11 h-11 rounded-full bg-[#F0F5DF] flex items-center justify-center shrink-0"
                              style={isNonLg ? { backgroundColor: blockTheme.surfaceTint } : undefined}
                            >
                              <img
                                src={c.icon}
                                alt=""
                                className="w-6 h-6 object-contain"
                              />
                            </div>
                          )}
                        </div>
                        {c.description && (
                          <p
                            style={getLgTextStyle(cStyle)}
                            className="text-xs text-gray600 leading-relaxed"
                          >
                            <LgRichInline text={c.description} />
                          </p>
                        )}
                      </div>

                      {c.buttonLabel && (
                        <div>
                          {c.linkType === "url" ? (
                            <Link
                              href={sanitizeHref(c.href || "#")}
                              target={c.openInNewTab ? "_blank" : undefined}
                              rel={
                                c.openInNewTab
                                  ? "noopener noreferrer"
                                  : undefined
                              }
                              data-report-action="primary"
                              style={
                                isNonLg
                                  ? {
                                      backgroundColor: blockTheme.buttonPrimaryBg,
                                      color: blockTheme.buttonPrimaryText,
                                    }
                                  : undefined
                              }
                              className="bg-[#8AC900] hover:bg-[#77A60D] text-[#1B240E] font-bold text-xs px-4 py-2 rounded-full inline-flex items-center gap-1.5 no-underline cursor-pointer"
                            >
                              <span>{c.buttonLabel}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          ) : (
                            <button
                              type="button"
                              data-report-action="primary"
                              style={
                                isNonLg
                                  ? {
                                      backgroundColor: blockTheme.buttonPrimaryBg,
                                      color: blockTheme.buttonPrimaryText,
                                    }
                                  : undefined
                              }
                              onClick={() =>
                                onNavigate(c.pageType || "introduction")
                              }
                              className="bg-[#8AC900] hover:bg-[#77A60D] text-[#1B240E] font-bold text-xs px-4 py-2 rounded-full inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <span>{c.buttonLabel}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );

          case "buttons":
            return (
              <LgHeroActionButtons
                key={idx}
                buttons={el.buttons || []}
                align={el.align || "left"}
                onNavigate={onNavigate}
              />
            );

          case "image": {
            const sizeCls =
              el.size === "sm"
                ? "max-w-xs"
                : el.size === "lg"
                  ? "max-w-3xl"
                  : "max-w-md";
            const alignCls =
              el.align === "right"
                ? "ml-auto text-right"
                : el.align === "center"
                  ? "mx-auto text-center"
                  : "text-left";
            return (
              <figure key={idx} className={`space-y-1.5 ${sizeCls} ${alignCls}`}>
                <img
                  src={
                    resolveCmsAssetUrl(el.src) ||
                    "/images/reports/workforce-insights.png"
                  }
                  alt={el.alt || ""}
                  className="w-full h-auto rounded-xl object-contain"
                />
                {el.caption && (
                  <figcaption className="text-xs text-gray600">
                    {el.caption}
                  </figcaption>
                )}
              </figure>
            );
          }

          case "callout": {
            const cStyle = mergeStyleProps(
              parentStyle,
              el as unknown as Record<string, unknown>
            );
            return (
              <div
                key={idx}
                data-report-surface="neutral"
                style={{
                  backgroundColor: el.bgColor || blockTheme.surfaceTint,
                  borderLeftColor: el.borderColor || blockTheme.secondary,
                  ...getLgBorderStyle(cStyle, "left"),
                }}
                className="rounded-2xl border border-gray200 border-l-8 p-5 flex items-start gap-4"
              >
                {el.icon && (
                  <img
                    src={el.icon}
                    alt=""
                    className="w-12 h-12 shrink-0 object-contain"
                  />
                )}
                <div className="space-y-1.5 flex-1">
                  {el.title && (
                    <h4
                      style={getLgHeadingStyle(cStyle)}
                      className="text-sm sm:text-base font-bold text-gray800"
                    >
                      {el.title}
                    </h4>
                  )}
                  <p
                    style={getLgTextStyle(cStyle)}
                    className="text-xs sm:text-sm text-gray600 leading-relaxed"
                  >
                    <LgRichInline text={el.text} />
                  </p>
                </div>
              </div>
            );
          }

          case "divider":
            return (
              <hr
                key={idx}
                className="border-t border-gray200 my-2"
                style={el.color ? { borderColor: el.color } : undefined}
              />
            );
        }
      })}
    </div>
  );
}

function sectionGridContainerClass(
  layout?: LgSectionColumnLayout,
  align?: "top" | "center" | "stretch"
): string {
  const alignCls =
    align === "center"
      ? "items-center"
      : align === "stretch"
        ? "items-stretch"
        : "items-start";
  if (layout === "2_left" || layout === "2_right") {
    return `grid grid-cols-1 lg:grid-cols-12 gap-6 ${alignCls}`;
  }
  if (layout === "3") {
    return `grid grid-cols-1 md:grid-cols-3 gap-6 ${alignCls}`;
  }
  if (layout === "4") {
    return `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 ${alignCls}`;
  }
  return `grid grid-cols-1 lg:grid-cols-2 gap-6 ${alignCls}`;
}

function sectionColumnSpanClass(
  layout: LgSectionColumnLayout | undefined,
  colIdx: number
): string {
  if (layout === "2_left") {
    return colIdx === 0 ? "lg:col-span-8 min-w-0" : "lg:col-span-4 min-w-0";
  }
  if (layout === "2_right") {
    return colIdx === 0 ? "lg:col-span-4 min-w-0" : "lg:col-span-8 min-w-0";
  }
  return "min-w-0";
}

function CustomSectionCard({
  section,
  onNavigate,
}: {
  section: LgCustomSection;
  onNavigate: (pt: string) => void;
}) {
  const {
    enabled: visualEditEnabled,
    onSelectSection,
    onRequestAddElement,
  } = useVisualEdit();
  const style = section.style || {};
  const cols = getSectionColumns(section);
  const isMultiCol =
    cols.length > 1 ||
    Boolean(section.columnLayout && section.columnLayout !== "1");

  return (
    <EditableBlock
      sectionId={section.id}
      label={section.label || "Custom Section"}
      interactive
    >
      <div
        className="bg-white border border-gray200 rounded-2xl p-6 space-y-5"
        style={{
          ...(section.backgroundColor
            ? { backgroundColor: section.backgroundColor }
            : {}),
          ...getLgBorderStyle(style, "all"),
        }}
      >
        {isMultiCol ? (
          <div
            className={sectionGridContainerClass(
              section.columnLayout,
              section.columnAlign
            )}
          >
            {cols.map((col, ci) => {
              const colStyle = Array.isArray(section.columnStyles)
                ? section.columnStyles[ci] || {}
                : {};
              const mergedColStyle = mergeStyleProps(style, colStyle);
              const hasColBox = Boolean(
                colStyle.bgColor ||
                  colStyle.borderColor ||
                  (colStyle.borderWidth && colStyle.borderWidth > 0)
              );
              return (
                <div
                  key={col.id || ci}
                  style={{
                    ...(colStyle.bgColor
                      ? { backgroundColor: colStyle.bgColor }
                      : {}),
                    ...getLgBorderStyle(colStyle, "all"),
                  }}
                  className={`${sectionColumnSpanClass(section.columnLayout, ci)} ${
                    hasColBox
                      ? "rounded-xl p-4 border border-gray200/70 space-y-4"
                      : "space-y-4"
                  }`}
                >
                  {col.elements.length > 0 ? (
                    <LgSectionElementsRenderer
                      elements={col.elements}
                      onNavigate={onNavigate}
                      parentStyle={mergedColStyle}
                    />
                  ) : (
                    visualEditEnabled && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (onRequestAddElement) {
                            onRequestAddElement(section.id, ci);
                          } else {
                            onSelectSection(section.id);
                          }
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 border border-dashed border-[#B2DB79] rounded-xl p-5 text-center text-xs font-semibold text-[#598303] bg-[#F7F8F0] hover:bg-[#F0F5DF] hover:border-[#046D2A] hover:text-[#252D02] transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Column {ci + 1} — Click to add elements</span>
                      </button>
                    )
                  )}
                </div>
              );
            })}
          </div>
        ) : cols[0]?.elements.length ? (
          <LgSectionElementsRenderer
            elements={cols[0].elements}
            onNavigate={onNavigate}
            parentStyle={style}
          />
        ) : (
          visualEditEnabled && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (onRequestAddElement) {
                  onRequestAddElement(section.id, 0);
                } else {
                  onSelectSection(section.id);
                }
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 border border-dashed border-[#B2DB79] rounded-xl p-5 text-center text-xs font-semibold text-[#598303] bg-[#F7F8F0] hover:bg-[#F0F5DF] hover:border-[#046D2A] hover:text-[#252D02] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Blank Section — Click to add elements</span>
            </button>
          )
        )}
      </div>
    </EditableBlock>
  );
}

function InlineAddSectionDivider({ onClick }: { onClick: () => void }) {
  return (
    <div className="group/addslot flex items-center gap-2 py-0.5 opacity-60 hover:opacity-100 transition-opacity">
      <div className="flex-1 border-t border-dashed border-[#B2DB79]" />
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onClick();
        }}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#B2DB79] bg-white hover:bg-[#8AC900] text-[#416102] hover:text-[#252D02] text-[10px] font-bold shadow-2xs cursor-pointer transition-colors"
      >
        <Plus className="w-3 h-3" />
        <span>Add Section Here</span>
      </button>
      <div className="flex-1 border-t border-dashed border-[#B2DB79]" />
    </div>
  );
}

export function LgCustomSectionSlot({
  anchor,
  placement = "after",
  showAddButton = true,
}: {
  anchor: string;
  placement?: "before" | "after";
  showAddButton?: boolean;
}) {
  const { content, onNavigate } = useLgBuilderContent();
  const { enabled: visualEditEnabled, onRequestAddSection } = useVisualEdit();
  const customSections = getCustomSections(content);
  const matches = customSections.filter((s) => {
    if (anchor === "__top__" || anchor === "__bottom__") {
      return s.anchorSectionId === anchor;
    }
    return s.anchorSectionId === anchor && (s.placement || "after") === placement;
  });

  const canAdd = visualEditEnabled && Boolean(onRequestAddSection);
  const slotPlacement: "before" | "after" =
    anchor === "__top__" ? "before" : anchor === "__bottom__" ? "after" : placement;
  const isPrimarySlot =
    showAddButton &&
    (placement === "after" || anchor === "__top__" || anchor === "__bottom__");
  const isBeforeSlot = placement === "before" && anchor !== "__top__";

  if (matches.length === 0 && !(canAdd && isPrimarySlot)) return null;

  if (matches.length === 0) {
    return (
      <InlineAddSectionDivider
        onClick={() => onRequestAddSection?.(anchor, slotPlacement)}
      />
    );
  }

  if (isBeforeSlot) {
    return (
      <>
        {matches.map((sec, idx) => (
          <React.Fragment key={sec.id}>
            <CustomSectionCard section={sec} onNavigate={onNavigate} />
            {canAdd && (
              <InlineAddSectionDivider
                onClick={() =>
                  onRequestAddSection?.(anchor, "before", matches[idx + 1]?.id)
                }
              />
            )}
          </React.Fragment>
        ))}
      </>
    );
  }

  return (
    <>
      {matches.map((sec) => (
        <React.Fragment key={sec.id}>
          {canAdd && (
            <InlineAddSectionDivider
              onClick={() => onRequestAddSection?.(anchor, slotPlacement, sec.id)}
            />
          )}
          <CustomSectionCard section={sec} onNavigate={onNavigate} />
        </React.Fragment>
      ))}
      {canAdd && isPrimarySlot && (
        <InlineAddSectionDivider
          onClick={() => onRequestAddSection?.(anchor, slotPlacement)}
        />
      )}
    </>
  );
}

export function LgBuilderContentProvider({
  content,
  onNavigate,
  children,
}: {
  content: Record<string, unknown>;
  onNavigate: (pt: string) => void;
  children: React.ReactNode;
}) {
  return (
    <LgBuilderProvider
      value={{
        content,
        onNavigate,
        renderSectionExtras: (sectionId) => {
          const extras = getSectionExtras(content, sectionId);
          if (extras.length === 0) return null;
          return (
            <div className="mt-4">
              <LgSectionElementsRenderer
                elements={extras}
                onNavigate={onNavigate}
              />
            </div>
          );
        },
      }}
    >
      {children}
    </LgBuilderProvider>
  );
}
