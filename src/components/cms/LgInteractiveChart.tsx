"use client";

import React, { useState } from "react";
import { useCmsBlockTheme } from "@/components/cms/CmsBlockThemeContext";
import type { LgChartStatItem, LgChartType } from "@/lib/lgCustomBlocks";

function formatStat(val: number, suffix = ""): string {
  const numStr = Number.isFinite(val) ? val.toLocaleString("en-AU") : "0";
  return `${numStr}${suffix}`;
}

export function LgInteractiveChart({
  chartType,
  items,
  defaultColor,
  palette,
  unitSuffix = "",
  showValues = true,
}: {
  chartType: LgChartType;
  items: LgChartStatItem[];
  defaultColor?: string;
  palette?: string[];
  unitSuffix?: string;
  showValues?: boolean;
}) {
  const blockTheme = useCmsBlockTheme();
  const activePalette =
    palette && palette.length > 0 ? palette : blockTheme.chartPalette;
  const resolvedDefaultColor = defaultColor || activePalette[0] || blockTheme.accent;
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (!items || items.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-gray600 border border-dashed border-gray200 rounded-xl">
        No chart data items yet. Add stats to populate this chart.
      </div>
    );
  }

  const getColor = (item: LgChartStatItem, idx: number) =>
    item.color ||
    (chartType === "donut"
      ? activePalette[idx % activePalette.length]
      : defaultColor || activePalette[idx % activePalette.length]);

  const values = items.map((it) => Number(it.value) || 0);
  const maxVal = Math.max(1, ...values);
  const totalVal = values.reduce((acc, v) => acc + Math.max(0, v), 0);

  if (chartType === "horizontal_bar") {
    return (
      <div className="space-y-3 py-2">
        {items.map((item, idx) => {
          const val = Number(item.value) || 0;
          const pct = Math.max(0, Math.min(100, (val / maxVal) * 100));
          const col = getColor(item, idx);
          const isActive = activeIdx === idx;
          return (
            <div
              key={idx}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              className="space-y-1 cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-gray800 gap-3">
                <span className="truncate">{item.label}</span>
                {showValues && (
                  <span className="font-bold shrink-0" style={{ color: col }}>
                    {formatStat(val, unitSuffix)}
                  </span>
                )}
              </div>
              <div
                className="w-full h-4 rounded-full overflow-hidden"
                style={{ backgroundColor: blockTheme.surfaceTint }}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(pct, 2)}%`,
                    backgroundColor: col,
                    opacity: activeIdx !== null && !isActive ? 0.55 : 1,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (chartType === "donut") {
    const cx = 110;
    const cy = 110;
    const radius = 78;
    const circumference = 2 * Math.PI * radius;
    const safeTotal = totalVal > 0 ? totalVal : 1;

    let cumulative = 0;
    const segments = items.map((item, idx) => {
      const val = Math.max(0, Number(item.value) || 0);
      const frac = val / safeTotal;
      const dashLen = frac * circumference;
      const offset = -cumulative * circumference;
      cumulative += frac;
      return {
        item,
        val,
        frac,
        dashLen,
        offset,
        color: getColor(item, idx),
        idx,
      };
    });

    const activeSeg = activeIdx !== null ? segments[activeIdx] : null;

    return (
      <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
        <div className="relative w-[220px] h-[220px] shrink-0">
          <svg viewBox="0 0 220 220" className="w-full h-full -rotate-90">
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#E5E8DA"
              strokeWidth={32}
            />
            {segments.map((seg) => (
              <circle
                key={seg.idx}
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={activeIdx === seg.idx ? 36 : 32}
                strokeDasharray={`${seg.dashLen} ${circumference}`}
                strokeDashoffset={seg.offset}
                style={{
                  transition: "all 0.3s ease",
                  opacity:
                    activeIdx !== null && activeIdx !== seg.idx ? 0.45 : 1,
                  cursor: "pointer",
                }}
                onMouseEnter={() => setActiveIdx(seg.idx)}
                onMouseLeave={() => setActiveIdx(null)}
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
            <span className="text-[11px] font-bold uppercase text-notes truncate max-w-full">
              {activeSeg ? activeSeg.item.label : "Total"}
            </span>
            <span className="text-xl font-extrabold text-gray800">
              {activeSeg
                ? formatStat(activeSeg.val, unitSuffix)
                : formatStat(totalVal, unitSuffix)}
            </span>
            {activeSeg && (
              <span className="text-[11px] font-semibold text-gray600">
                {Math.round(activeSeg.frac * 100)}%
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 w-full space-y-2">
          {segments.map((seg) => (
            <div
              key={seg.idx}
              onMouseEnter={() => setActiveIdx(seg.idx)}
              onMouseLeave={() => setActiveIdx(null)}
              className={`flex items-center justify-between gap-3 px-3 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                activeIdx === seg.idx ? "" : "bg-white border-gray200"
              }`}
              style={
                activeIdx === seg.idx
                  ? {
                      backgroundColor: blockTheme.surfaceTint,
                      borderColor: blockTheme.accent,
                    }
                  : undefined
              }
            >
              <span className="flex items-center gap-2 font-semibold text-gray800 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate">{seg.item.label}</span>
              </span>
              {showValues && (
                <span className="font-bold text-gray600 shrink-0">
                  {formatStat(seg.val, unitSuffix)} (
                  {Math.round(seg.frac * 100)}%)
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // SVG Vertical Bar or Line Chart
  const width = 620;
  const height = 250;
  const padLeft = 24;
  const padRight = 24;
  const padTop = 36;
  const padBottom = 38;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const slotW = chartW / Math.max(1, items.length);

  if (chartType === "line") {
    const lineCol = resolvedDefaultColor;
    const pts = items.map((item, idx) => {
      const val = Math.max(0, Number(item.value) || 0);
      const x =
        items.length === 1
          ? padLeft + chartW / 2
          : padLeft + (idx / (items.length - 1)) * chartW;
      const y = padTop + chartH - (val / maxVal) * chartH;
      return { x, y, val, item, color: item.color || lineCol, idx };
    });

    const linePath = pts
      .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`)
      .join(" ");
    const areaPath =
      pts.length > 0
        ? `${linePath} L ${pts[pts.length - 1].x} ${padTop + chartH} L ${pts[0].x} ${padTop + chartH} Z`
        : "";

    return (
      <div className="w-full">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
          {[0, 0.25, 0.5, 0.75, 1].map((t, gi) => {
            const y = padTop + chartH * (1 - t);
            return (
              <line
                key={gi}
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#E5E8DA"
                strokeWidth="1"
              />
            );
          })}
          {areaPath && (
            <path d={areaPath} fill={lineCol} fillOpacity={0.14} />
          )}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke={lineCol}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {pts.map((p) => {
            const isActive = activeIdx === p.idx;
            return (
              <g
                key={p.idx}
                onMouseEnter={() => setActiveIdx(p.idx)}
                onMouseLeave={() => setActiveIdx(null)}
                style={{ cursor: "pointer" }}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isActive ? 7 : 5}
                  fill={p.color}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                {(showValues || isActive) && (
                  <text
                    x={p.x}
                    y={Math.max(16, p.y - 12)}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="#252D02"
                  >
                    {formatStat(p.val, unitSuffix)}
                  </text>
                )}
                <text
                  x={p.x}
                  y={height - 12}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="#535862"
                >
                  {p.item.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  // Vertical Bar Chart
  const barWidth = Math.min(56, Math.max(18, slotW * 0.58));

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        {[0, 0.25, 0.5, 0.75, 1].map((t, gi) => {
          const y = padTop + chartH * (1 - t);
          return (
            <line
              key={gi}
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="#E5E8DA"
              strokeWidth="1"
            />
          );
        })}
        {items.map((item, idx) => {
          const val = Math.max(0, Number(item.value) || 0);
          const barH = Math.max(4, (val / maxVal) * chartH);
          const x = padLeft + idx * slotW + (slotW - barWidth) / 2;
          const y = padTop + chartH - barH;
          const col = getColor(item, idx);
          const isActive = activeIdx === idx;
          return (
            <g
              key={idx}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              style={{ cursor: "pointer" }}
            >
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barH}
                rx={6}
                fill={col}
                opacity={activeIdx !== null && !isActive ? 0.6 : 1}
              />
              {(showValues || isActive) && (
                <text
                  x={x + barWidth / 2}
                  y={Math.max(16, y - 8)}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#252D02"
                >
                  {formatStat(val, unitSuffix)}
                </text>
              )}
              <text
                x={x + barWidth / 2}
                y={height - 12}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#535862"
              >
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
