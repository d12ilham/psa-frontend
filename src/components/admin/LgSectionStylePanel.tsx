"use client";

import React from "react";
import { RotateCcw } from "lucide-react";
import {
  FriendlyAppearancePanel,
  FriendlyThemeColorPicker,
} from "@/components/admin/LgVisualPickers";
import {
  getLgNationalKpiCards,
  getLgStateMapColors,
  type LgStateMapColors,
} from "@/lib/lgStateTerritoryHelpers";
import type { LgStyleProps } from "@/lib/lgStyleHelpers";

type JsonObj = Record<string, unknown>;

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function arr<T = JsonObj>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

export function pickLgStyleProps(obj?: JsonObj): LgStyleProps {
  if (!obj) return {};
  return {
    borderColor:
      typeof obj.borderColor === "string" && obj.borderColor
        ? obj.borderColor
        : undefined,
    borderWidth:
      typeof obj.borderWidth === "number" ? obj.borderWidth : undefined,
    borderSide:
      obj.borderSide === "all" ||
      obj.borderSide === "top" ||
      obj.borderSide === "left"
        ? obj.borderSide
        : undefined,
    headingColor:
      typeof obj.headingColor === "string" && obj.headingColor
        ? obj.headingColor
        : undefined,
    headingSize:
      typeof obj.headingSize === "string" && obj.headingSize
        ? obj.headingSize
        : undefined,
    textColor:
      typeof obj.textColor === "string" && obj.textColor
        ? obj.textColor
        : undefined,
    textSize:
      typeof obj.textSize === "string" && obj.textSize
        ? obj.textSize
        : undefined,
  };
}

export function applyLgStyleProps(obj: JsonObj, next: LgStyleProps): JsonObj {
  const out: JsonObj = { ...obj };
  if (next.borderColor !== undefined) out.borderColor = next.borderColor;
  else delete out.borderColor;
  if (next.borderWidth !== undefined) out.borderWidth = next.borderWidth;
  else delete out.borderWidth;
  if (next.borderSide !== undefined) out.borderSide = next.borderSide;
  else delete out.borderSide;
  if (next.headingColor !== undefined) out.headingColor = next.headingColor;
  else delete out.headingColor;
  if (next.headingSize !== undefined) out.headingSize = next.headingSize;
  else delete out.headingSize;
  if (next.textColor !== undefined) out.textColor = next.textColor;
  else delete out.textColor;
  if (next.textSize !== undefined) out.textSize = next.textSize;
  else delete out.textSize;
  return out;
}

function StyleCardItem({
  title,
  value,
  advancedMode,
  showBorder = true,
  onChange,
}: {
  title: string;
  value: JsonObj;
  advancedMode: boolean;
  showBorder?: boolean;
  onChange: (nextObj: JsonObj) => void;
}) {
  return (
    <FriendlyAppearancePanel
      title={title}
      value={pickLgStyleProps(value)}
      showBorder={showBorder}
      advancedMode={advancedMode}
      onChange={(nextStyle) => onChange(applyLgStyleProps(value, nextStyle))}
    />
  );
}

function StateTerritoryMapStyleControls({
  content,
  advancedMode,
  onChangeContent,
}: {
  content: JsonObj;
  advancedMode: boolean;
  onChangeContent: (nextContent: JsonObj) => void;
}) {
  const colors = getLgStateMapColors(content);
  const kpiCards = getLgNationalKpiCards(content);

  const updateMapColor = (key: keyof LgStateMapColors, hex?: string) => {
    const nextMap: JsonObj = {
      ...(content.mapColors && typeof content.mapColors === "object"
        ? (content.mapColors as JsonObj)
        : {}),
    };
    if (hex) {
      nextMap[key] = hex;
    } else {
      delete nextMap[key];
    }
    const nextContent = { ...content };
    if (Object.keys(nextMap).length === 0) {
      delete nextContent.mapColors;
    } else {
      nextContent.mapColors = nextMap;
    }
    onChangeContent(nextContent);
  };

  const resetMapColors = () => {
    const nextContent = { ...content };
    delete nextContent.mapColors;
    onChangeContent(nextContent);
  };

  const hasCustomMapColors = Object.values(colors).some(Boolean);

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-[#252D02]">
            Australia Map &amp; Card Colours
          </span>
          {hasCustomMapColors && (
            <button
              type="button"
              onClick={resetMapColors}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:underline bg-white px-2 py-0.5 rounded border border-red-200 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset Colours
            </button>
          )}
        </div>
        <FriendlyThemeColorPicker
          label="State Land Fill"
          value={colors.stateFill || "#9CAA54"}
          advancedMode={advancedMode}
          onChange={(hex) => updateMapColor("stateFill", hex)}
        />
        <FriendlyThemeColorPicker
          label="State Hover Fill"
          value={colors.hoverFill || "#8AC900"}
          advancedMode={advancedMode}
          onChange={(hex) => updateMapColor("hoverFill", hex)}
        />
        <FriendlyThemeColorPicker
          label="Zoomed Surrounding States Fill"
          value={colors.dimmedFill || "#D3DCBA"}
          advancedMode={advancedMode}
          onChange={(hex) => updateMapColor("dimmedFill", hex)}
        />
        <FriendlyThemeColorPicker
          label="State Code Badge Background"
          value={colors.badgeBg || "#046D2A"}
          advancedMode={advancedMode}
          onChange={(hex) => updateMapColor("badgeBg", hex)}
        />
        <FriendlyThemeColorPicker
          label="State Code Badge Text"
          value={colors.badgeText || "#FFFFFF"}
          advancedMode={advancedMode}
          onChange={(hex) => updateMapColor("badgeText", hex)}
        />
        <FriendlyThemeColorPicker
          label="State Name Label Colour"
          value={colors.labelColor || "#1F2937"}
          advancedMode={advancedMode}
          onChange={(hex) => updateMapColor("labelColor", hex)}
        />
        <FriendlyThemeColorPicker
          label="State Border Line Colour"
          value={colors.borderColor || "#FFFFFF"}
          advancedMode={advancedMode}
          onChange={(hex) => updateMapColor("borderColor", hex)}
        />
        <FriendlyThemeColorPicker
          label="Map Panel Background"
          value={colors.containerBg || "#F0F5DF"}
          advancedMode={advancedMode}
          onChange={(hex) => updateMapColor("containerBg", hex)}
        />
      </div>

      <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-3">
        <span className="block text-xs font-extrabold text-[#252D02]">
          Shortage Table Badge Colours (NS / R / S)
        </span>
        <div className="grid grid-cols-1 gap-2.5">
          <FriendlyThemeColorPicker
            label="NS (No Shortage) Background"
            value={colors.nsBg || "#B2DB79"}
            advancedMode={advancedMode}
            onChange={(hex) => updateMapColor("nsBg", hex)}
          />
          <FriendlyThemeColorPicker
            label="NS (No Shortage) Text"
            value={colors.nsText || "#1B240E"}
            advancedMode={advancedMode}
            onChange={(hex) => updateMapColor("nsText", hex)}
          />
          <FriendlyThemeColorPicker
            label="R (Regional Shortage) Background"
            value={colors.rBg || "#F4F26E"}
            advancedMode={advancedMode}
            onChange={(hex) => updateMapColor("rBg", hex)}
          />
          <FriendlyThemeColorPicker
            label="R (Regional Shortage) Text"
            value={colors.rText || "#1B240E"}
            advancedMode={advancedMode}
            onChange={(hex) => updateMapColor("rText", hex)}
          />
          <FriendlyThemeColorPicker
            label="S (Shortage) Background"
            value={colors.sBg || "#AF3800"}
            advancedMode={advancedMode}
            onChange={(hex) => updateMapColor("sBg", hex)}
          />
          <FriendlyThemeColorPicker
            label="S (Shortage) Text"
            value={colors.sText || "#FFFFFF"}
            advancedMode={advancedMode}
            onChange={(hex) => updateMapColor("sText", hex)}
          />
        </div>
      </div>

      <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-3">
        <span className="block text-xs font-extrabold text-[#252D02]">
          Compare Mode Sidebar &amp; Bar Chart Colours
        </span>
        <FriendlyThemeColorPicker
          label="Compare National Sidebar Card"
          value={colors.compareSidebarBg || "#046D2A"}
          advancedMode={advancedMode}
          onChange={(hex) => updateMapColor("compareSidebarBg", hex)}
        />
        <FriendlyThemeColorPicker
          label="Employees Chart Bar Colour"
          value={colors.employeesBarColor || "#9CAA54"}
          advancedMode={advancedMode}
          onChange={(hex) => updateMapColor("employeesBarColor", hex)}
        />
        <FriendlyThemeColorPicker
          label="Councils Chart Bar Colour"
          value={colors.councilsBarColor || "#0C582B"}
          advancedMode={advancedMode}
          onChange={(hex) => updateMapColor("councilsBarColor", hex)}
        />
      </div>

      {kpiCards.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#535862]">
            National KPI Card Styling ({kpiCards.length})
          </div>
          {kpiCards.map((card, idx) => (
            <StyleCardItem
              key={card.id || idx}
              title={`National KPI #${idx + 1} — ${card.label || card.value}`}
              value={card as unknown as JsonObj}
              advancedMode={advancedMode}
              onChange={(nextCard) => {
                const updated = [...kpiCards];
                updated[idx] = { ...card, ...nextCard };
                onChangeContent({ ...content, nationalKpiCards: updated });
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function LgSectionStylePanel({
  tpl,
  sectionId,
  content,
  advancedMode,
  hasSectionEyebrow,
  onChangeContent,
}: {
  tpl: string;
  sectionId: string;
  content: JsonObj;
  advancedMode: boolean;
  hasSectionEyebrow: boolean;
  onChangeContent: (nextContent: JsonObj) => void;
}) {
  const allSectionStyles = (content.sectionStyles || {}) as Record<
    string,
    JsonObj
  >;
  const secStyleObj = (allSectionStyles[sectionId] || {}) as JsonObj;
  const patch = (nextP: JsonObj) => onChangeContent({ ...content, ...nextP });

  const handleChangeSectionStyle = (nextStyle: LgStyleProps) => {
    const cleaned = applyLgStyleProps({}, nextStyle);
    const nextStyles = { ...allSectionStyles };
    if (Object.keys(cleaned).length === 0) {
      delete nextStyles[sectionId];
    } else {
      nextStyles[sectionId] = cleaned;
    }
    const nextContent: JsonObj = { ...content };
    if (Object.keys(nextStyles).length === 0) {
      delete nextContent.sectionStyles;
    } else {
      nextContent.sectionStyles = nextStyles;
    }
    if (hasSectionEyebrow) {
      if (nextStyle.eyebrowColor) {
        nextContent.eyebrowColor = nextStyle.eyebrowColor;
      } else {
        delete nextContent.eyebrowColor;
      }
    }
    onChangeContent(nextContent);
  };

  const renderPerCardStyles = (): React.ReactNode => {
    if (tpl === "introduction" && sectionId === "glance") {
      const cells = arr<JsonObj>(content.glanceCells);
      return cells.map((cell, ci) => (
        <StyleCardItem
          key={ci}
          title={`Stat Box #${ci + 1}`}
          value={cell}
          advancedMode={advancedMode}
          onChange={(nextCell) => {
            const copy = [...cells];
            copy[ci] = nextCell;
            patch({ glanceCells: copy });
          }}
        />
      ));
    }

    if (tpl === "introduction" && sectionId === "structure") {
      const cards = arr<JsonObj>(content.structureCards);
      return cards.map((card, ci) => (
        <StyleCardItem
          key={ci}
          title={`Card #${ci + 1}${str(card.title) ? ` — ${str(card.title)}` : ""}`}
          value={card}
          advancedMode={advancedMode}
          onChange={(nextCard) => {
            const copy = [...cards];
            copy[ci] = nextCard;
            patch({ structureCards: copy });
          }}
        />
      ));
    }

    if (tpl === "introduction" && sectionId === "banners") {
      const banners = arr<JsonObj>(content.featureBanners);
      return banners.map((b, bi) => (
        <StyleCardItem
          key={bi}
          title={`Banner #${bi + 1}${str(b.title) ? ` — ${str(b.title)}` : ""}`}
          value={b}
          advancedMode={advancedMode}
          onChange={(nextB) => {
            const copy = [...banners];
            copy[bi] = nextB;
            patch({ featureBanners: copy });
          }}
        />
      ));
    }

    if (tpl === "about" && sectionId === "hero") {
      const partnership = (content.partnership || {}) as JsonObj;
      return (
        <StyleCardItem
          title="Working in Partnership Callout"
          value={partnership}
          advancedMode={advancedMode}
          onChange={(nextP) => patch({ partnership: nextP })}
        />
      );
    }

    if (tpl === "about" && sectionId === "cards") {
      const cards = arr<JsonObj>(content.cards);
      return cards.map((c, ci) => (
        <StyleCardItem
          key={ci}
          title={`Pillar Card #${ci + 1}${str(c.title) ? ` — ${str(c.title)}` : ""}`}
          value={c}
          advancedMode={advancedMode}
          onChange={(nextC) => {
            const copy = [...cards];
            copy[ci] = nextC;
            patch({ cards: copy });
          }}
        />
      ));
    }

    if (tpl === "methodology" && sectionId === "hero") {
      const steps = arr<JsonObj>(content.steps);
      return steps.map((s, si) => (
        <StyleCardItem
          key={si}
          title={`Step #${si + 1}${str(s.title) ? ` — ${str(s.title)}` : ""}`}
          value={s}
          advancedMode={advancedMode}
          onChange={(nextS) => {
            const copy = [...steps];
            copy[si] = nextS;
            patch({ steps: copy });
          }}
        />
      ));
    }

    if (tpl === "methodology" && sectionId === "research") {
      const research = (content.researchSection || {}) as JsonObj;
      const stats = arr<JsonObj>(research.stats);
      return stats.map((st, si) => (
        <StyleCardItem
          key={si}
          title={`Engagement Stat #${si + 1}${str(st.label) ? ` — ${str(st.label)}` : ""}`}
          value={st}
          advancedMode={advancedMode}
          onChange={(nextSt) => {
            const copy = [...stats];
            copy[si] = nextSt;
            patch({ researchSection: { ...research, stats: copy } });
          }}
        />
      ));
    }

    if (tpl === "methodology" && sectionId === "governance") {
      const gov = (content.governanceSection || {}) as JsonObj;
      const stages = arr<JsonObj>(gov.stages);
      return stages.map((st, si) => (
        <StyleCardItem
          key={si}
          title={`Governance Stage #${si + 1}${str(st.title) ? ` — ${str(st.title)}` : ""}`}
          value={st}
          advancedMode={advancedMode}
          onChange={(nextSt) => {
            const copy = [...stages];
            copy[si] = nextSt;
            patch({ governanceSection: { ...gov, stages: copy } });
          }}
        />
      ));
    }

    if (tpl === "methodology" && sectionId === "bottom_cards") {
      const bottomCards = arr<JsonObj>(content.bottomCards);
      return bottomCards.map((bc, bi) => (
        <StyleCardItem
          key={bi}
          title={`Bottom Card #${bi + 1}${str(bc.title) ? ` — ${str(bc.title)}` : ""}`}
          value={bc}
          advancedMode={advancedMode}
          onChange={(nextBc) => {
            const copy = [...bottomCards];
            copy[bi] = nextBc;
            patch({ bottomCards: copy });
          }}
        />
      ));
    }

    if (
      (tpl === "executive_summary" || tpl === "workforce_insights") &&
      sectionId === "themes"
    ) {
      const themes = arr<JsonObj>(content.themes);
      return themes.map((th, ti) => {
        const insights = arr<JsonObj>(th.insights);
        return (
          <div key={ti} className="space-y-2">
            <StyleCardItem
              title={`Theme #${ti + 1}${str(th.title) ? ` — ${str(th.title)}` : ""}`}
              value={th}
              advancedMode={advancedMode}
              onChange={(nextTh) => {
                const copy = [...themes];
                copy[ti] = nextTh;
                patch({ themes: copy });
              }}
            />
            {insights.map((ins, ii) => (
              <div key={ii} className="pl-3 border-l-2 border-[#B2DB79]">
                <StyleCardItem
                  title={`Theme #${ti + 1} Insight #${ii + 1}`}
                  value={ins}
                  advancedMode={advancedMode}
                  onChange={(nextIns) => {
                    const nextInsights = [...insights];
                    nextInsights[ii] = nextIns;
                    const copy = [...themes];
                    copy[ti] = { ...th, insights: nextInsights };
                    patch({ themes: copy });
                  }}
                />
              </div>
            ))}
          </div>
        );
      });
    }

    if (
      (tpl === "executive_summary" || tpl === "workforce_strategies") &&
      sectionId === "strategies"
    ) {
      const strategies = arr<JsonObj>(content.strategies);
      return strategies.map((st, si) => (
        <StyleCardItem
          key={si}
          title={`Strategy Card #${si + 1}${str(st.title) ? ` — ${str(st.title)}` : ""}`}
          value={st}
          advancedMode={advancedMode}
          onChange={(nextSt) => {
            const copy = [...strategies];
            copy[si] = nextSt;
            patch({ strategies: copy });
          }}
        />
      ));
    }

    if (tpl === "drivers_of_change" && sectionId === "drivers") {
      const drivers = arr<JsonObj>(content.drivers);
      return drivers.map((d, di) => (
        <StyleCardItem
          key={di}
          title={`Driver #${di + 1}${str(d.title) ? ` — ${str(d.title)}` : ""}`}
          value={d}
          advancedMode={advancedMode}
          onChange={(nextD) => {
            const copy = [...drivers];
            copy[di] = nextD;
            patch({ drivers: copy });
          }}
        />
      ));
    }

    if (tpl === "drivers_of_change" && sectionId === "megatrends") {
      const megatrends = arr<JsonObj>(content.megatrends);
      return megatrends.map((m, mi) => (
        <StyleCardItem
          key={mi}
          title={`Megatrend #${mi + 1}${str(m.title) ? ` — ${str(m.title)}` : ""}`}
          value={m}
          advancedMode={advancedMode}
          onChange={(nextM) => {
            const copy = [...megatrends];
            copy[mi] = nextM;
            patch({ megatrends: copy });
          }}
        />
      ));
    }

    if (tpl === "industry_overview" && sectionId === "stats") {
      const stats = arr<JsonObj>(content.stats);
      return stats.map((st, si) => (
        <StyleCardItem
          key={si}
          title={`Stat Box #${si + 1}`}
          value={st}
          advancedMode={advancedMode}
          onChange={(nextSt) => {
            const copy = [...stats];
            copy[si] = nextSt;
            patch({ stats: copy });
          }}
        />
      ));
    }

    if (tpl === "industry_overview" && sectionId === "callouts") {
      const callouts = arr<JsonObj>(content.callouts);
      return callouts.map((co, ci) => (
        <StyleCardItem
          key={ci}
          title={`Callout #${ci + 1}${str(co.title) ? ` — ${str(co.title)}` : ""}`}
          value={co}
          advancedMode={advancedMode}
          onChange={(nextCo) => {
            const copy = [...callouts];
            copy[ci] = nextCo;
            patch({ callouts: copy });
          }}
        />
      ));
    }

    if (tpl === "industry_profile" && sectionId === "assets") {
      const assetSec = (content.assetSection || {}) as JsonObj;
      const assetCards = arr<JsonObj>(assetSec.cards);
      return assetCards.map((ac, ai) => (
        <StyleCardItem
          key={ai}
          title={`Asset Card #${ai + 1}${str(ac.topLabel) ? ` — ${str(ac.topLabel)}` : ""}`}
          value={ac}
          advancedMode={advancedMode}
          onChange={(nextAc) => {
            const copy = [...assetCards];
            copy[ai] = nextAc;
            patch({ assetSection: { ...assetSec, cards: copy } });
          }}
        />
      ));
    }

    if (tpl === "insight_detail" && sectionId === "left_content") {
      const leftCard = content.leftCard as JsonObj | undefined;
      const topLeftCard = content.topLeftCard as JsonObj | undefined;
      const leftCards = arr<JsonObj>(content.leftCards);
      const bottomCards = arr<JsonObj>(content.bottomCards);
      return (
        <div className="space-y-2">
          {leftCard && (
            <StyleCardItem
              title={`Main Detail Card${str(leftCard.title) ? ` — ${str(leftCard.title)}` : ""}`}
              value={leftCard}
              advancedMode={advancedMode}
              onChange={(nextLc) => patch({ leftCard: nextLc })}
            />
          )}
          {topLeftCard && (
            <StyleCardItem
              title={`Top Left Card${str(topLeftCard.title) ? ` — ${str(topLeftCard.title)}` : ""}`}
              value={topLeftCard}
              advancedMode={advancedMode}
              onChange={(nextTl) => patch({ topLeftCard: nextTl })}
            />
          )}
          {leftCards.map((lc, li) => (
            <StyleCardItem
              key={li}
              title={`Left Card #${li + 1}${str(lc.title) ? ` — ${str(lc.title)}` : ""}`}
              value={lc}
              advancedMode={advancedMode}
              onChange={(nextLc) => {
                const copy = [...leftCards];
                copy[li] = nextLc;
                patch({ leftCards: copy });
              }}
            />
          ))}
          {bottomCards.map((bc, bi) => (
            <StyleCardItem
              key={`b-${bi}`}
              title={`Bottom Card #${bi + 1}${str(bc.title) ? ` — ${str(bc.title)}` : ""}`}
              value={bc}
              advancedMode={advancedMode}
              onChange={(nextBc) => {
                const copy = [...bottomCards];
                copy[bi] = nextBc;
                patch({ bottomCards: copy });
              }}
            />
          ))}
        </div>
      );
    }

    if (tpl === "insight_detail" && sectionId === "right_content") {
      const rightInsight = content.rightInsightCard as JsonObj | undefined;
      const topRightInsight = content.topRightInsightCard as
        | JsonObj
        | undefined;
      const rightInsights = arr<JsonObj>(content.rightInsightCards);
      const sp = content.shortagePanel as JsonObj | undefined;
      const rs = content.rightSection as JsonObj | undefined;
      const k = rightInsight ? "rightInsightCard" : "topRightInsightCard";
      const singleObj = rightInsight || topRightInsight;
      return (
        <div className="space-y-2">
          {singleObj && (
            <StyleCardItem
              title={`Insight Card${str(singleObj.title) ? ` — ${str(singleObj.title)}` : ""}`}
              value={singleObj}
              advancedMode={advancedMode}
              onChange={(nextObj) => patch({ [k]: nextObj })}
            />
          )}
          {rightInsights.map((rc, ri) => (
            <StyleCardItem
              key={ri}
              title={`Insight Box #${ri + 1}${str(rc.title) ? ` — ${str(rc.title)}` : ""}`}
              value={rc}
              advancedMode={advancedMode}
              onChange={(nextRc) => {
                const copy = [...rightInsights];
                copy[ri] = nextRc;
                patch({ rightInsightCards: copy });
              }}
            />
          ))}
          {sp && (
            <>
              <StyleCardItem
                title="Shortage Panel Container"
                value={sp}
                advancedMode={advancedMode}
                onChange={(nextSp) => patch({ shortagePanel: nextSp })}
              />
              {arr<JsonObj>(sp.states).map((st, si) => (
                <div key={si} className="pl-3 border-l-2 border-[#B2DB79]">
                  <StyleCardItem
                    title={`Shortage State Box #${si + 1}${str(st.name) ? ` — ${str(st.name)}` : ""}`}
                    value={st}
                    advancedMode={advancedMode}
                    onChange={(nextSt) => {
                      const states = [...arr<JsonObj>(sp.states)];
                      states[si] = nextSt;
                      patch({ shortagePanel: { ...sp, states } });
                    }}
                  />
                </div>
              ))}
            </>
          )}
          {rs?.insightCard && typeof rs.insightCard === "object" ? (
            <StyleCardItem
              title="Embedded Insight Card"
              value={rs.insightCard as JsonObj}
              advancedMode={advancedMode}
              onChange={(nextIc) =>
                patch({ rightSection: { ...rs, insightCard: nextIc } })
              }
            />
          ) : null}
        </div>
      );
    }

    if (tpl === "update_2025_strategies" && sectionId === "hero") {
      const challengeCards = arr<JsonObj>(content.challengeCards);
      return challengeCards.map((c, ci) => (
        <StyleCardItem
          key={ci}
          title={`Challenge Card #${ci + 1}${str(c.title) ? ` — ${str(c.title)}` : ""}`}
          value={c}
          advancedMode={advancedMode}
          onChange={(nextC) => {
            const copy = [...challengeCards];
            copy[ci] = nextC;
            patch({ challengeCards: copy });
          }}
        />
      ));
    }

    if (tpl === "update_2025_strategies" && sectionId === "projects") {
      const projects = arr<JsonObj>(content.projects);
      return projects.map((p, pi) => (
        <StyleCardItem
          key={pi}
          title={`Project Card #${pi + 1}${str(p.title) ? ` — ${str(p.title)}` : ""}`}
          value={p}
          advancedMode={advancedMode}
          onChange={(nextP) => {
            const copy = [...projects];
            copy[pi] = nextP;
            patch({ projects: copy });
          }}
        />
      ));
    }

    if (tpl === "existing_strategies" && sectionId === "strategies") {
      const items = arr<JsonObj>(content.strategies);
      return items.map((it, ii) => {
        const impacts = arr<JsonObj>(it.impactItems);
        return (
          <div key={ii} className="space-y-2">
            <StyleCardItem
              title={`Strategy #${ii + 1}${str(it.title) ? ` — ${str(it.title)}` : ""}`}
              value={it}
              advancedMode={advancedMode}
              onChange={(nextIt) => {
                const copy = [...items];
                copy[ii] = nextIt;
                patch({ strategies: copy });
              }}
            />
            {impacts.map((imp, imi) => (
              <div key={imi} className="pl-3 border-l-2 border-[#B2DB79]">
                <StyleCardItem
                  title={`Impact Card #${imi + 1}${str(imp.title) ? ` — ${str(imp.title)}` : ""}`}
                  value={imp}
                  advancedMode={advancedMode}
                  onChange={(nextImp) => {
                    const nextImpacts = [...impacts];
                    nextImpacts[imi] = nextImp;
                    const copy = [...items];
                    copy[ii] = { ...it, impactItems: nextImpacts };
                    patch({ strategies: copy });
                  }}
                />
              </div>
            ))}
          </div>
        );
      });
    }

    if (tpl === "federal_initiatives" && sectionId === "initiatives") {
      const items = arr<JsonObj>(content.initiatives);
      return items.map((it, ii) => (
        <StyleCardItem
          key={ii}
          title={`Initiative #${ii + 1}${str(it.title) ? ` — ${str(it.title)}` : ""}`}
          value={it}
          advancedMode={advancedMode}
          onChange={(nextIt) => {
            const copy = [...items];
            copy[ii] = nextIt;
            patch({ initiatives: copy });
          }}
        />
      ));
    }

    if (tpl === "looking_forward" && sectionId === "cards") {
      const cards = arr<JsonObj>(content.cards);
      return cards.map((c, ci) => (
        <StyleCardItem
          key={ci}
          title={`Inquiry Card #${ci + 1}${str(c.title) ? ` — ${str(c.title)}` : ""}`}
          value={c}
          advancedMode={advancedMode}
          onChange={(nextC) => {
            const copy = [...cards];
            copy[ci] = nextC;
            patch({ cards: copy });
          }}
        />
      ));
    }

    if (tpl === "downloads" && sectionId === "previous_reports") {
      const prev = arr<JsonObj>(content.previousReports);
      return prev.map((pr, pi) => (
        <StyleCardItem
          key={pi}
          title={`Link Card #${pi + 1}${str(pr.year) ? ` — ${str(pr.year)}` : ""}`}
          value={pr}
          advancedMode={advancedMode}
          onChange={(nextPr) => {
            const copy = [...prev];
            copy[pi] = nextPr;
            patch({ previousReports: copy });
          }}
        />
      ));
    }

    return null;
  };

  const perCardNodes = renderPerCardStyles();
  const hasCardNodes =
    Array.isArray(perCardNodes) ? perCardNodes.length > 0 : Boolean(perCardNodes);

  return (
    <div className="space-y-4">
      <FriendlyAppearancePanel
        title="Section Border, Colour & Font Sizes"
        defaultOpen
        showEyebrowColor={hasSectionEyebrow}
        value={{
          ...pickLgStyleProps(secStyleObj),
          ...(hasSectionEyebrow
            ? { eyebrowColor: str(content.eyebrowColor) || undefined }
            : {}),
        }}
        advancedMode={advancedMode}
        onChange={handleChangeSectionStyle}
      />

      {tpl === "state_territory" && sectionId === "states" && (
        <StateTerritoryMapStyleControls
          content={content}
          advancedMode={advancedMode}
          onChangeContent={onChangeContent}
        />
      )}

      {hasCardNodes && (
        <div className="space-y-2 pt-2 border-t border-[#E5E8DA]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#535862]">
            Individual Cards &amp; Items Styling
          </div>
          <div className="space-y-2">{perCardNodes}</div>
        </div>
      )}
    </div>
  );
}
