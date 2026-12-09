"use client";

import React, { useEffect, useRef, useState } from "react";
import mapData from "@/data/australia_map_data.json";
import { sanitizeHref } from "@/lib/cmsApi";
import { LgRichInline } from "@/components/cms/LgHeroActionButtons";

export interface CsBarSeries {
  label: string;
  color: string;
}

export interface CsBarGroup {
  label: string;
  detail?: string;
  values: number[];
}

export interface CsWideGroupedChartProps {
  subtitle?: string;
  groups: CsBarGroup[];
  series: CsBarSeries[];
  yMax: number;
  yTicks: number[];
  yAxisLabel?: string;
  valueSuffix?: string;
  decimals?: number;
  defaultPrompt?: string;
  caption?: string;
  sourceUrl?: string;
  sourceLabel?: string;
}

/**
 * Interactive SVG grouped vertical bar chart (ROGS Prison Capacity / ABS Imprisonment Rates).
 */
export function CsWideGroupedBarChart({
  subtitle,
  groups,
  series,
  yMax,
  yTicks,
  yAxisLabel,
  valueSuffix = "",
  decimals = 1,
  defaultPrompt = "Hover over or focus a bar to view its exact figure.",
  caption,
  sourceUrl,
  sourceLabel,
}: CsWideGroupedChartProps) {
  const [highlight, setHighlight] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, [groups.length, series.length]);

  const slotCount = Math.max(1, groups.length);
  const plotW = 800;
  const slotW = plotW / slotCount;
  const seriesCount = Math.max(1, series.length);
  const barGap = seriesCount > 3 ? 2 : 3;
  const barW = Math.min(24, Math.max(10, Math.floor((slotW - 18) / seriesCount) - barGap));
  const groupW = seriesCount * barW + (seriesCount - 1) * barGap;

  return (
    <figure className="mt-2">
      {subtitle && <p className="text-[11px] text-[#667085]">{subtitle}</p>}
      <div role="status" className="mt-3 min-h-8 text-sm font-semibold text-[#424996]">
        {highlight ?? defaultPrompt}
      </div>
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 900 490"
          className="min-w-[620px] w-full"
          role="group"
          aria-label={subtitle || "Grouped bar chart"}
        >
          {yAxisLabel && (
            <text
              x="20"
              y="240"
              transform="rotate(-90 20 240)"
              textAnchor="middle"
              fill="#252D02"
              fontSize="13"
            >
              {yAxisLabel}
            </text>
          )}
          {yTicks.map((tick) => {
            const safeMax = yMax > 0 ? yMax : 100;
            const y = 42 + ((safeMax - tick) / safeMax) * 390;
            return (
              <g key={tick}>
                <line x1="82" x2="882" y1={y} y2={y} stroke="#E5E7EB" />
                <text
                  x="72"
                  y={y + 5}
                  textAnchor="end"
                  fill="#252D02"
                  fontSize="15"
                >
                  {tick.toLocaleString("en-AU")}
                  {valueSuffix === "%" ? "%" : ""}
                </text>
              </g>
            );
          })}
          {groups.map((grp, index) => {
            const slotStartX = 82 + index * slotW;
            const startBarX = slotStartX + (slotW - groupW) / 2;
            const safeMax = yMax > 0 ? yMax : 100;
            return (
              <g key={grp.label || index}>
                {series.map((ser, sIdx) => {
                  const val = Number(grp.values?.[sIdx]) || 0;
                  const h = Math.max(0, (val / safeMax) * 390);
                  const y = 432 - h;
                  const x = startBarX + sIdx * (barW + barGap);
                  const formatted = val.toLocaleString("en-AU", {
                    minimumFractionDigits: decimals,
                    maximumFractionDigits: decimals,
                  });
                  const statusLabel = `${grp.label} · ${ser.label}: ${formatted}${
                    valueSuffix === "%" ? "%" : valueSuffix ? ` ${valueSuffix}` : ""
                  }`;
                  return (
                    <rect
                      key={`${ser.label}-${sIdx}`}
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      fill={ser.color || "#424996"}
                      tabIndex={0}
                      role="img"
                      aria-label={statusLabel}
                      onMouseEnter={() => setHighlight(statusLabel)}
                      onMouseLeave={() => setHighlight(null)}
                      onFocus={() => setHighlight(statusLabel)}
                      onBlur={() => setHighlight(null)}
                      className="origin-bottom cursor-default transition-[transform,filter] duration-700 ease-out hover:brightness-90 focus:brightness-90 focus:outline focus:outline-2 focus:outline-[#424996] motion-reduce:transform-none motion-reduce:transition-none"
                      style={{
                        transformBox: "fill-box",
                        transform: visible ? "scaleY(1)" : "scaleY(0)",
                        transitionDelay: `${index * 55 + sIdx * 40}ms`,
                      }}
                    >
                      <title>{statusLabel}</title>
                    </rect>
                  );
                })}
                <text
                  x={slotStartX + slotW / 2}
                  y="463"
                  textAnchor="middle"
                  fill="#252D02"
                  fontSize="14"
                >
                  {grp.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-[#535862]">
        {series.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-2">
            <i className="size-3" style={{ backgroundColor: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      {(caption || sourceLabel) && (
        <figcaption className="mt-3 text-[11px] leading-5 text-[#68723E]">
          {sourceUrl && sourceLabel ? (
            <>
              Source:{" "}
              <a
                href={sanitizeHref(sourceUrl)}
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-[#424996]"
              >
                {sourceLabel}
              </a>
              {caption ? `. ${caption}` : null}
            </>
          ) : (
            <LgRichInline text={caption || ""} />
          )}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * Compact responsive CSS grouped column chart (Data Story 1 & Insight 2 Cert III/IV charts).
 */
export function CsCompactGroupedColumns({
  groups,
  series,
  max,
  tickStep,
  axisLabel,
  decimals = 0,
  chartHeightPx = 282,
  variant = "indigo",
}: {
  groups: CsBarGroup[];
  series: CsBarSeries[];
  max: number;
  tickStep: number;
  axisLabel?: string;
  decimals?: number;
  chartHeightPx?: number;
  variant?: "indigo" | "navy";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) {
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
      { threshold: 0.1 }
    );
    observer.observe(node);
    const fallback = window.setTimeout(() => setVisible(true), 250);
    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, []);

  const safeMax = max > 0 ? max : 100;
  const safeStep = tickStep > 0 ? tickStep : safeMax / 5;
  const tickCount = Math.max(1, Math.round(safeMax / safeStep));
  const fmt = (v: number) =>
    decimals > 0 ? v.toFixed(decimals) : Math.round(v).toLocaleString("en-AU");

  const borderCol = variant === "navy" ? "#3B4C77" : "#424996";
  const labelTextCol = variant === "navy" ? "#68769A" : "#667085";
  const valueCol = variant === "navy" ? "#12224F" : "#424996";

  return (
    <div ref={ref} className="mt-5 overflow-x-auto">
      <div className="min-w-[580px] pt-6">
        <div className="grid grid-cols-[84px_minmax(0,1fr)]">
          <div
            className="relative border-r"
            style={{ height: `${chartHeightPx}px`, borderColor: borderCol }}
          >
            {axisLabel && (
              <span
                className="absolute left-0 top-1/2 -translate-y-1/2 text-xs font-semibold [writing-mode:vertical-rl] rotate-180"
                style={{ color: variant === "navy" ? "#68769A" : "#424996" }}
              >
                {axisLabel}
              </span>
            )}
            {Array.from({ length: tickCount + 1 }, (_, i) => i * safeStep).map(
              (tick) => (
                <span
                  key={tick}
                  className="absolute right-2 translate-y-1/2 text-[11px] tabular-nums"
                  style={{
                    bottom: `${(tick / safeMax) * 100}%`,
                    color: labelTextCol,
                  }}
                >
                  {fmt(tick)}
                </span>
              )
            )}
          </div>
          <div
            className="relative border-b"
            style={{ height: `${chartHeightPx}px`, borderColor: borderCol }}
          >
            {Array.from({ length: tickCount }, (_, i) => (i + 1) * safeStep).map(
              (tick) => (
                <div
                  key={tick}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 border-t border-[#E9EAEB]"
                  style={{ bottom: `${(tick / safeMax) * 100}%` }}
                />
              )
            )}
            <div
              className="relative grid h-full items-end px-1"
              style={{
                gridTemplateColumns: `repeat(${Math.max(1, groups.length)}, minmax(0, 1fr))`,
              }}
            >
              {groups.map((grp, gIdx) => (
                <div
                  key={grp.label || gIdx}
                  className="flex h-full items-end justify-center gap-1.5 px-1 sm:gap-2.5"
                >
                  {series.map((ser, sIdx) => {
                    const val = Number(grp.values?.[sIdx]) || 0;
                    return (
                      <div
                        key={`${ser.label}-${sIdx}`}
                        title={`${grp.label}: ${ser.label} ${fmt(val)}`}
                        className="relative w-8 max-w-14 rounded-t-[3px] transition-[height,filter] duration-700 ease-out hover:brightness-110 sm:w-12"
                        style={{
                          height: visible ? `${(val / safeMax) * 100}%` : "0%",
                          backgroundColor: ser.color || "#424996",
                          transitionDelay: `${gIdx * 90 + sIdx * 70}ms`,
                        }}
                      >
                        <span
                          className="absolute bottom-full left-1/2 -translate-x-1/2 whitespace-nowrap pb-1 text-base sm:text-lg font-bold leading-6 tabular-nums"
                          style={{ color: valueCol }}
                        >
                          {fmt(val)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <div
            className="col-start-2 grid gap-1 pt-2 text-center text-xs leading-4 text-[#252D02]"
            style={{
              gridTemplateColumns: `repeat(${Math.max(1, groups.length)}, minmax(0, 1fr))`,
            }}
          >
            {groups.map((grp) => (
              <div key={grp.label}>
                <span className="block">{grp.label}</span>
                {grp.detail && <span className="block">{grp.detail}</span>}
              </div>
            ))}
          </div>
        </div>
        <div
          className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs"
          style={{ color: variant === "navy" ? "#68769A" : "#424996" }}
        >
          {series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-2">
              <i
                className="size-3 rounded-sm"
                style={{ backgroundColor: s.color }}
              />
              {s.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export interface CsHorizontalRow {
  label: string;
  value?: number;
  display?: string;
  values?: number[];
}

/**
 * Single-series or multi-series horizontal bar chart.
 */
export function CsHorizontalBarChart({
  rows,
  series,
  max,
  ticks,
  yAxisLabel,
  valueSuffix = "",
  decimals = 0,
  barColor = "#424996",
  valueColor = "#424996",
  extraLegendItems,
}: {
  rows: CsHorizontalRow[];
  series?: CsBarSeries[];
  max: number;
  ticks?: number[];
  yAxisLabel?: string;
  valueSuffix?: string;
  decimals?: number;
  barColor?: string;
  valueColor?: string;
  extraLegendItems?: CsBarSeries[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) {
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
      { threshold: 0.1 }
    );
    observer.observe(node);
    const fallback = window.setTimeout(() => setVisible(true), 200);
    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, [rows.length]);

  const safeMax = max > 0 ? max : 100;
  const resolvedTicks =
    ticks && ticks.length > 0
      ? ticks
      : [0, safeMax * 0.25, safeMax * 0.5, safeMax * 0.75, safeMax].map((n) =>
          Math.round(n)
        );
  const isMulti = Boolean(series && series.length > 0);
  const fmt = (v: number) =>
    decimals > 0 ? v.toFixed(decimals) : v.toLocaleString("en-AU");

  return (
    <div ref={ref} className="mt-6 overflow-x-auto">
      <div className={`relative min-w-[610px] ${yAxisLabel ? "pl-7" : ""}`}>
        {yAxisLabel && (
          <span className="absolute bottom-10 left-0 top-0 flex items-center justify-center text-xs font-semibold text-[#424996] [writing-mode:vertical-rl] rotate-180">
            {yAxisLabel}
          </span>
        )}
        <div className={isMulti ? "space-y-4" : "space-y-3"}>
          {rows.map((row, rIdx) => {
            if (isMulti && series) {
              return (
                <div
                  key={row.label}
                  className="grid grid-cols-[140px_minmax(0,1fr)] sm:grid-cols-[172px_minmax(0,1fr)] items-center gap-4 border-b border-[#D9DCE2]/60 pb-2.5 last:border-b-0"
                >
                  <strong className="text-xs font-semibold leading-4 text-[#424996]">
                    {row.label}
                  </strong>
                  <div className="space-y-1.5 mr-20">
                    {series.map((ser, sIdx) => {
                      const v = Number(row.values?.[sIdx]) || 0;
                      const pct = Math.max(0, Math.min(100, (v / safeMax) * 100));
                      return (
                        <div
                          key={`${ser.label}-${sIdx}`}
                          className="relative h-6"
                          title={`${row.label} · ${ser.label}: ${fmt(v)}${valueSuffix}`}
                        >
                          <div
                            className="h-full rounded-r-[3px] transition-[width,filter] duration-700 ease-out hover:brightness-110"
                            style={{
                              width: visible ? `${pct}%` : "0%",
                              backgroundColor: ser.color || barColor,
                              transitionDelay: `${rIdx * 90 + sIdx * 45}ms`,
                            }}
                          />
                          <span
                            className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap pl-2 text-base sm:text-lg font-semibold leading-6 tabular-nums"
                            style={{ left: `${pct}%`, color: valueColor }}
                          >
                            {fmt(v)}
                            {valueSuffix}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            const val = Number(row.value) || 0;
            const pct = Math.max(0, Math.min(100, (val / safeMax) * 100));
            return (
              <div
                key={row.label}
                className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-4"
              >
                <span className="text-right text-xs font-semibold text-[#252D02]">
                  {row.label}
                </span>
                <div className="relative mr-20 h-7">
                  <div
                    className="h-full rounded-r-[3px] transition-[width,filter] duration-700 ease-out hover:brightness-115"
                    style={{
                      width: visible ? `${pct}%` : "0%",
                      backgroundColor: barColor,
                      transitionDelay: `${rIdx * 55}ms`,
                    }}
                    title={`${row.label}: ${row.display ?? `${fmt(val)}${valueSuffix}`}`}
                  />
                  <span
                    className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap pl-2.5 text-lg font-semibold leading-6 tabular-nums"
                    style={{ left: `${pct}%`, color: valueColor }}
                  >
                    {row.display ?? `${fmt(val)}${valueSuffix}`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div
          className={`mt-4 flex justify-between border-t border-[#E4E7EC] pt-2 text-[11px] tabular-nums text-[#667085] mr-20 ${
            isMulti ? "ml-[156px] sm:ml-[188px]" : "ml-[112px]"
          }`}
        >
          {resolvedTicks.map((tick) => (
            <span key={tick}>
              {tick.toLocaleString("en-AU")}
              {valueSuffix}
            </span>
          ))}
        </div>

        {(series || extraLegendItems) && (
          <div
            className={`mt-4 flex flex-wrap gap-x-8 gap-y-2 text-[11px] text-[#535862] ${
              isMulti ? "sm:ml-[188px]" : ""
            }`}
          >
            {(series || []).map((s) => (
              <span key={s.label} className="inline-flex items-center gap-2">
                <i className="size-3 shrink-0" style={{ backgroundColor: s.color }} />
                {s.label}
              </span>
            ))}
            {(extraLegendItems || []).map((s) => (
              <span key={s.label} className="inline-flex items-center gap-2">
                <i className="size-3 shrink-0" style={{ backgroundColor: s.color }} />
                {s.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Animated SVG polyline chart (Average Daily Imprisonment Rate / Offender-to-Staff Ratio).
 */
export function CsLineChart({
  points,
  yMin,
  yMax,
  yTicks,
  yAxisLabel,
  strokeColor = "#424996",
  dotColor,
  decimals = 1,
  pointBelowIndices = [],
}: {
  points: Array<{ label: string; value: number }>;
  yMin: number;
  yMax: number;
  yTicks: number[];
  yAxisLabel?: string;
  strokeColor?: string;
  dotColor?: string;
  decimals?: number;
  pointBelowIndices?: number[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) {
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
      { threshold: 0.1 }
    );
    observer.observe(node);
    const fallback = window.setTimeout(() => setVisible(true), 200);
    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, [points.length]);

  const width = 940;
  const height = 400;
  const left = 72;
  const right = 28;
  const top = 38;
  const bottom = 60;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const spanY = Math.max(0.1, yMax - yMin);

  const getX = (idx: number) =>
    points.length <= 1
      ? left + plotW / 2
      : left + (idx / (points.length - 1)) * plotW;
  const getY = (v: number) => top + ((yMax - v) / spanY) * plotH;

  const pathD = points
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${getX(idx)} ${getY(p.value)}`)
    .join(" ");

  return (
    <div ref={ref} className="mt-5 w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="min-w-[680px] w-full"
        role="img"
        aria-label={yAxisLabel || "Line trend chart"}
      >
        {yAxisLabel && (
          <text
            x="18"
            y={top + plotH / 2}
            transform={`rotate(-90 18 ${top + plotH / 2})`}
            textAnchor="middle"
            fill="#252D02"
            fontSize="12"
          >
            {yAxisLabel}
          </text>
        )}
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={left}
                x2={width - right}
                y1={y}
                y2={y}
                stroke="#E5E7EB"
                strokeWidth="1"
              />
              <text
                x={left - 12}
                y={y + 4}
                textAnchor="end"
                fill="#252D02"
                fontSize="13"
              >
                {decimals > 0 ? tick.toFixed(decimals) : tick}
              </text>
            </g>
          );
        })}
        {pathD && (
          <path
            d={pathD}
            fill="none"
            stroke={strokeColor}
            strokeWidth="4"
            strokeLinejoin="round"
            strokeLinecap="round"
            pathLength="1"
            className="transition-[stroke-dashoffset] duration-1000 ease-out motion-reduce:transition-none"
            style={{ strokeDasharray: 1, strokeDashoffset: visible ? 0 : 1 }}
          />
        )}
        {points.map((pt, index) => {
          const x = getX(index);
          const y = getY(pt.value);
          const below = pointBelowIndices.includes(index);
          return (
            <g
              key={pt.label}
              className="transition-opacity duration-500 motion-reduce:transition-none"
              style={{
                opacity: visible ? 1 : 0,
                transitionDelay: `${index * 80 + 250}ms`,
              }}
            >
              <circle
                cx={x}
                cy={y}
                r="6"
                fill={dotColor || strokeColor}
              >
                <title>
                  {pt.label}: {pt.value.toFixed(decimals)}
                </title>
              </circle>
              <text
                x={x}
                y={y + (below ? 26 : -14)}
                textAnchor="middle"
                fill="#252D02"
                fontSize="20"
                fontWeight="600"
              >
                {pt.value.toFixed(decimals)}
              </text>
              <text
                x={x}
                y={height - 20}
                textAnchor="middle"
                fill="#252D02"
                fontSize="13"
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export interface CsFacilityJurisdiction {
  code: string;
  name: string;
  employees: number;
  government: number;
  privateCount: number;
  transition: number;
  court: number;
  total: number;
}

const CS_FACILITIES_MAP_LABELS: Record<string, [number, number]> = {
  WA: [215, 312],
  NT: [404, 205],
  SA: [427, 385],
  QLD: [572, 258],
  NSW: [602, 435],
  VIC: [710, 535],
  TAS: [710, 590],
};

/**
 * Interactive Correctional Facilities + Employee Counts Map.
 */
export function CsFacilitiesMap({
  jurisdictions,
  defaultSelected = "ACT",
  caption,
}: {
  jurisdictions: CsFacilityJurisdiction[];
  defaultSelected?: string;
  caption?: string;
}) {
  const [selected, setSelected] = useState<string>(defaultSelected || "ACT");
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapVisible, setMapVisible] = useState(false);

  useEffect(() => {
    const node = mapRef.current;
    if (!node) {
      setMapVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMapVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(node);
    const fallback = window.setTimeout(() => setMapVisible(true), 250);
    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, []);

  const current = jurisdictions.find((j) => j.code === selected);

  const totals = jurisdictions.reduce(
    (acc, j) => ({
      employees: acc.employees + (Number(j.employees) || 0),
      government: acc.government + (Number(j.government) || 0),
      privateCount: acc.privateCount + (Number(j.privateCount) || 0),
      transition: acc.transition + (Number(j.transition) || 0),
      court: acc.court + (Number(j.court) || 0),
      total: acc.total + (Number(j.total) || 0),
    }),
    { employees: 0, government: 0, privateCount: 0, transition: 0, court: 0, total: 0 }
  );

  const detail = current ?? { name: "All jurisdictions", ...totals };
  const counts: Array<[string, number]> = [
    ["Government", detail.government],
    ["Private", detail.privateCount],
    ["Transition Centres", detail.transition],
    ["24-hour Court Cells", detail.court],
    ["Total", detail.total],
  ];

  const statesDict = mapData.states as Record<
    string,
    { code: string; name: string; d: string; center: number[] }
  >;

  return (
    <>
      <p className="mt-2 text-xs font-medium text-[#598303]">
        Choose a State or Territory to see the numbers
      </p>
      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Choose a jurisdiction">
        {jurisdictions.map((j) => (
          <button
            data-report-action={selected === j.code ? "primary" : undefined}
            key={j.code}
            type="button"
            onClick={() => setSelected(j.code)}
            aria-pressed={selected === j.code}
            className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
              selected === j.code
                ? "bg-[#8AC900] text-[#252D02]"
                : "bg-white text-[#252D02] hover:bg-[#DBE8B5]"
            }`}
          >
            {j.name}
          </button>
        ))}
        <button
          data-report-action={selected === "ALL" ? "primary" : undefined}
          type="button"
          onClick={() => setSelected("ALL")}
          aria-pressed={selected === "ALL"}
          className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            selected === "ALL"
              ? "bg-[#8AC900] text-[#252D02]"
              : "bg-white text-[#252D02] hover:bg-[#DBE8B5]"
          }`}
        >
          Show All
        </button>
      </div>

      <div ref={mapRef} className="relative mt-4 min-h-[300px] sm:min-h-[440px]">
        <svg
          viewBox="55 20 780 605"
          role="img"
          aria-label="Map of Australian correctional services employment by jurisdiction"
          className={`block w-full motion-reduce:opacity-100 motion-reduce:animate-none sm:w-[73%] ${
            mapVisible ? "animate-zoom-in" : "opacity-0"
          }`}
        >
          {Object.values(statesDict).map((state) => (
            <path
              key={state.code}
              d={state.d}
              fill={selected === state.code ? "#858FC5" : "#A7B0D7"}
              stroke="#F7F8F9"
              strokeWidth="1.5"
              strokeLinejoin="round"
              className="cursor-pointer transition-colors duration-300 hover:fill-[#858FC5]"
              onClick={() => setSelected(state.code)}
            >
              <title>
                {state.name}:{" "}
                {jurisdictions.find((item) => item.code === state.code)?.total ?? 0}{" "}
                facilities
              </title>
            </path>
          ))}
          {jurisdictions
            .filter((j) => j.code !== "ACT")
            .map((j, idx) => {
              const [x, y] = CS_FACILITIES_MAP_LABELS[j.code] ?? [0, 0];
              const badgeOffset = j.code === "VIC" || j.code === "TAS" ? 0 : 12;
              const center = statesDict[j.code]?.center || [x, y];
              return (
                <g
                  key={j.code}
                  className={`pointer-events-none motion-reduce:opacity-100 motion-reduce:animate-none ${
                    mapVisible ? "animate-profile-operation-text" : "opacity-0"
                  }`}
                  style={
                    mapVisible ? { animationDelay: `${0.35 + idx * 0.08}s` } : undefined
                  }
                >
                  {(j.code === "VIC" || j.code === "TAS") && (
                    <>
                      <circle cx={center[0]} cy={center[1]} r="3" fill="#424996" />
                      <path
                        d={`M${center.join(" ")}L${x - 60} ${y - 7.5}H${x - 22}`}
                        fill="none"
                        stroke="#424996"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </>
                  )}
                  <rect
                    x={x - 22}
                    y={y - 20 - badgeOffset}
                    width="44"
                    height="25"
                    rx="12.5"
                    fill="#424996"
                  />
                  <text
                    x={x}
                    y={y - 3 - badgeOffset}
                    textAnchor="middle"
                    fill="white"
                    fontSize="11"
                    fontWeight="700"
                  >
                    {j.code}
                  </text>
                  <text
                    x={x}
                    y={y + (j.code === "VIC" || j.code === "TAS" ? 26 : 20)}
                    textAnchor="middle"
                    fill="#252D02"
                    fontSize="22"
                    fontWeight="600"
                  >
                    <tspan fontSize="9">Employees: </tspan>
                    {(Number(j.employees) || 0).toLocaleString()}
                  </text>
                </g>
              );
            })}
          {(() => {
            const act = jurisdictions.find((j) => j.code === "ACT");
            const actCenter = statesDict.ACT?.center || [636, 466];
            return (
              <g
                className={`motion-reduce:opacity-100 motion-reduce:animate-none ${
                  mapVisible ? "animate-profile-operation-text" : "opacity-0"
                }`}
                style={mapVisible ? { animationDelay: "0.91s" } : undefined}
              >
                <path
                  d={`M${actCenter.join(" ")}L670 443H728`}
                  fill="none"
                  stroke="#424996"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pointerEvents="none"
                />
                <circle
                  cx={actCenter[0]}
                  cy={actCenter[1]}
                  r="5"
                  fill={selected === "ACT" ? "#424996" : "#A7B0D7"}
                  stroke="#F7F8F9"
                  strokeWidth="1.5"
                  role="button"
                  tabIndex={0}
                  aria-label="Select Australian Capital Territory on the map"
                  onClick={() => setSelected("ACT")}
                  className="cursor-pointer"
                />
                <rect x="728" y="431" width="45" height="24" rx="12" fill="#424996" />
                <text
                  x="750"
                  y="448"
                  textAnchor="middle"
                  fill="white"
                  fontSize="11"
                  fontWeight="700"
                >
                  ACT
                </text>
                <text
                  x="750"
                  y="481"
                  textAnchor="middle"
                  fill="#252D02"
                  fontSize="22"
                  fontWeight="600"
                >
                  <tspan fontSize="9">Employees: </tspan>
                  {(act?.employees ?? 568).toLocaleString()}
                </text>
              </g>
            );
          })()}
        </svg>

        <div
          data-report-surface="neutral"
          className="relative mx-auto mt-2 w-full max-w-[250px] rounded-md bg-[#424996] p-3 sm:absolute sm:right-0 sm:top-[14%] sm:mt-0 sm:w-[28%]"
          aria-live="polite"
        >
          <h3 className="mb-2 text-xs font-semibold leading-4 text-white">
            {detail.name}
          </h3>
          <div className="space-y-1.5">
            {counts
              .filter(([label, value]) => value > 0 || label === "Total")
              .map(([label, value]) => (
                <div key={label} className="rounded-sm bg-white px-3 py-2 text-[#252D02]">
                  <strong className="block text-xl leading-7 tabular-nums text-[#424996]">
                    {value}
                  </strong>
                  <span className="text-[10px] leading-4">{label}</span>
                </div>
              ))}
          </div>
        </div>
      </div>

      {caption && (
        <p className="mt-3 text-[10px] leading-4 text-[#598303]">
          <LgRichInline text={caption} />
        </p>
      )}
    </>
  );
}

const CS_EXPENDITURE_LABELS: Record<string, [number, number]> = {
  WA: [215, 340],
  NT: [405, 220],
  QLD: [575, 275],
  SA: [426.9, 370],
  NSW: [595, 410],
  VIC: [735, 530],
  TAS: [735, 590],
  ACT: [735, 465],
};

/**
 * Operating Expenditure Australia Map ($6.38B banner + jurisdiction figures).
 */
export function CsExpenditureMap({
  nationalTotalLabel = "Australia",
  nationalTotalValue = "$6.38 billion",
  items,
  caption,
}: {
  nationalTotalLabel?: string;
  nationalTotalValue?: string;
  items: Array<{ label: string; value?: number; display: string }>;
  caption?: string;
}) {
  const statesDict = mapData.states as Record<
    string,
    { code: string; name: string; d: string; center: number[] }
  >;

  return (
    <div className="mt-6">
      <div
        data-report-surface="neutral"
        className="flex min-h-20 items-center justify-between gap-4 rounded-md bg-[#424996] px-5 py-4 text-white"
      >
        <span className="text-xs font-medium uppercase">
          {nationalTotalLabel}
        </span>
        <strong className="text-right text-2xl font-semibold tabular-nums sm:text-3xl">
          {nationalTotalValue}
        </strong>
      </div>
      <div className="mx-auto max-w-[680px] overflow-x-auto">
        <svg
          viewBox="0 0 860 630"
          className="min-w-[640px] w-full lg:min-w-0 lg:max-h-[480px]"
          role="img"
          aria-label="Map of prisons and community corrections operating expenditure by state and territory"
        >
          <g>
            {Object.values(statesDict).map((state) => (
              <path
                key={state.code}
                d={state.d}
                fill="white"
                stroke="#424996"
                strokeWidth="1.5"
                strokeLinejoin="round"
                className="transition-colors duration-200 hover:fill-[#F2F3FA]"
              >
                <title>
                  {state.name}:{" "}
                  {items.find((it) => it.label === state.code)?.display || ""}
                </title>
              </path>
            ))}
          </g>
          {items.map(({ label, display }) => {
            const coords = CS_EXPENDITURE_LABELS[label];
            if (!coords) return null;
            const [x, y] = coords;
            const calloutCode =
              label === "ACT" || label === "TAS" || label === "VIC"
                ? label
                : undefined;
            const center = calloutCode ? statesDict[calloutCode]?.center : undefined;
            return (
              <g key={label}>
                {calloutCode && center && (
                  <>
                    <circle cx={center[0]} cy={center[1]} r="3" fill="#424996" />
                    <path
                      d={`M${center.join(" ")}L${x - 100} ${y + 7}H${x - 75}`}
                      fill="none"
                      stroke="#424996"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                )}
                <text
                  x={x}
                  y={y}
                  textAnchor="middle"
                  fill="#727DB1"
                  fontSize="20"
                  fontWeight="500"
                >
                  {label}
                </text>
                <text
                  x={x}
                  y={y + 24}
                  textAnchor="middle"
                  fill="#252D02"
                  fontSize="22"
                  fontWeight="600"
                >
                  {display}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {caption && (
        <p className="mt-2 text-[11px] leading-5 text-[#68723E]">
          <LgRichInline text={caption} />
        </p>
      )}
    </div>
  );
}

/**
 * Circular cropped insight illustration matching CorrectionalServicesInsightArtwork.
 */
export function CsInsightArtwork({
  insight = 1,
  customImageUrl,
}: {
  insight?: 1 | 2 | 3;
  customImageUrl?: string;
}) {
  if (customImageUrl) {
    return (
      <div className="size-[180px] shrink-0 overflow-hidden rounded-full bg-white shadow-sm xl:size-[220px] flex items-center justify-center animate-zoom-in motion-reduce:animate-none">
        <img
          src={customImageUrl}
          alt=""
          className="h-full w-full object-cover"
        />
      </div>
    );
  }
  const position =
    insight === 1
      ? "object-left"
      : insight === 2
        ? "object-center"
        : "object-right";
  return (
    <div className="size-[180px] shrink-0 overflow-hidden rounded-full bg-white shadow-sm xl:size-[220px] animate-zoom-in motion-reduce:animate-none">
      <img
        src="/images/reports/correctional-workforce-insights-frame-436.svg"
        alt=""
        className={`h-full w-full object-cover ${position}`}
      />
    </div>
  );
}
