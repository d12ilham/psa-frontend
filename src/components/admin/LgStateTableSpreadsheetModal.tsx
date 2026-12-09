"use client";

import React, { useMemo, useState } from "react";
import {
  Download,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";

type JsonObj = Record<string, unknown>;
type TableMode = "national" | "osl" | "compare";

const FULL_RATING_CYCLE = ["-", "S", "R", "NS"] as const;
const BADGE_CYCLE = ["S", "R", "NS"] as const;

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function cycleFullRating(cur: string): string {
  const norm = cur.toUpperCase();
  const idx = FULL_RATING_CYCLE.indexOf(
    norm as (typeof FULL_RATING_CYCLE)[number]
  );
  return FULL_RATING_CYCLE[(idx + 1) % FULL_RATING_CYCLE.length];
}

function cycleBadgeType(cur: string): string {
  const norm = cur.toUpperCase();
  const idx = BADGE_CYCLE.indexOf(norm as (typeof BADGE_CYCLE)[number]);
  return BADGE_CYCLE[(idx + 1) % BADGE_CYCLE.length];
}

function ratingPillClass(val: string): string {
  switch (val.toUpperCase()) {
    case "S":
      return "bg-[#9A3412] text-white border-[#9A3412]";
    case "R":
      return "bg-[#EAB308] text-[#1B240E] border-[#CA8A04]";
    case "NS":
      return "bg-[#8AC900] text-[#1B240E] border-[#77A60D]";
    default:
      return "bg-[#F7F8F0] text-[#667085] border-[#E5E8DA] hover:bg-[#F0F5DF]";
  }
}

export function LgStateTableSpreadsheetModal({
  mode,
  stateOrder,
  activeStateCode,
  nationalRows,
  oslRows,
  compareRows,
  onChangeNational,
  onChangeOsl,
  onChangeCompare,
  onExportCsv,
  onOpenImportCsv,
  onClose,
}: {
  mode: TableMode | null;
  stateOrder: string[];
  activeStateCode: string;
  nationalRows: JsonObj[];
  oslRows: JsonObj[];
  compareRows: JsonObj[];
  onChangeNational: (rows: JsonObj[]) => void;
  onChangeOsl: (rows: JsonObj[]) => void;
  onChangeCompare: (rows: JsonObj[]) => void;
  onExportCsv: () => void;
  onOpenImportCsv: () => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");

  const filteredNational = useMemo(() => {
    const q = search.trim().toLowerCase();
    return nationalRows
      .map((row, idx) => ({ row, idx }))
      .filter(({ row }) => !q || str(row.name).toLowerCase().includes(q));
  }, [nationalRows, search]);

  const filteredOsl = useMemo(() => {
    const q = search.trim().toLowerCase();
    return oslRows
      .map((row, idx) => ({ row, idx }))
      .filter(({ row }) => !q || str(row.occupation).toLowerCase().includes(q));
  }, [oslRows, search]);

  const filteredCompare = useMemo(() => {
    const q = search.trim().toLowerCase();
    return compareRows
      .map((row, idx) => ({ row, idx }))
      .filter(({ row }) => !q || str(row.name).toLowerCase().includes(q));
  }, [compareRows, search]);

  if (!mode) return null;

  const modalTitle =
    mode === "national"
      ? "National Occupation Shortage Table (Full-Screen)"
      : mode === "osl"
        ? `${activeStateCode} Occupation Shortage (OSL Validation)`
        : "Compare All States & Territories Table";

  const handleAddRow = () => {
    if (mode === "national") {
      const row: JsonObj = {
        name: "New Occupation",
        lgSpecific: "",
        aus: "-",
      };
      stateOrder.forEach((c) => {
        row[c.toLowerCase()] = "-";
      });
      onChangeNational([row, ...nationalRows]);
    } else if (mode === "osl") {
      onChangeOsl([
        {
          occupation: "New Occupation",
          stateShortage: "-",
          nationalShortage: "-",
        },
        ...oslRows,
      ]);
    } else {
      const row: JsonObj = { name: "New Occupation", aus: "-" };
      stateOrder.forEach((c) => {
        row[c.toLowerCase()] = "-";
      });
      onChangeCompare([row, ...compareRows]);
    }
  };

  return (
    <div
      data-admin-ui="true"
      className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={modalTitle}
    >
      <div className="bg-white rounded-2xl border border-[#E5E8DA] shadow-2xl max-w-6xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="px-5 py-4 border-b border-[#E5E8DA] bg-[#F7F8F0] space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#252D02]">
                {modalTitle}
              </h3>
              <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] font-semibold text-[#535862]">
                <span>Click any badge to cycle rating:</span>
                <span className="inline-flex items-center gap-1">
                  <span className="px-1.5 py-0.5 rounded-full bg-[#9A3412] text-white text-[10px] font-bold">
                    S
                  </span>
                  <span>Shortage</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="px-1.5 py-0.5 rounded-full bg-[#EAB308] text-[#1B240E] text-[10px] font-bold">
                    R
                  </span>
                  <span>Regional</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="px-1.5 py-0.5 rounded-full bg-[#8AC900] text-[#1B240E] text-[10px] font-bold">
                    NS
                  </span>
                  <span>No Shortage</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="px-1.5 py-0.5 rounded-full bg-white border border-[#E5E8DA] text-[#667085] text-[10px] font-bold">
                    -
                  </span>
                  <span>Not Listed</span>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F0F5DF] text-xs font-bold text-[#252D02] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={onOpenImportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#B2DB79] bg-white hover:bg-[#F0F5DF] text-xs font-bold text-[#046D2A] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import CSV</span>
              </button>
              <button
                type="button"
                onClick={handleAddRow}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#8AC900] hover:bg-[#77A60D] text-xs font-bold text-[#252D02] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Row</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#046D2A] hover:bg-[#035822] text-xs font-bold text-white cursor-pointer"
              >
                <span>Done</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F0F5DF] text-[#535862] cursor-pointer"
                aria-label="Close full-screen table editor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="relative max-w-sm">
            <Search className="w-3.5 h-3.5 text-[#535862] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search occupations..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs text-[#252D02] focus:outline-none focus:ring-2 focus:ring-[#8AC900]"
            />
          </div>
        </div>

        {/* Scrollable Spreadsheet Table */}
        <div className="flex-1 overflow-auto">
          {mode === "national" && (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-[#F0F5DF] border-b border-[#E5E8DA] text-[11px] font-extrabold uppercase text-[#252D02]">
                <tr>
                  <th className="py-2.5 px-3 min-w-[240px]">Occupation</th>
                  <th className="py-2.5 px-2 text-center w-20">AUS</th>
                  {stateOrder.map((code) => (
                    <th key={code} className="py-2.5 px-2 text-center w-20">
                      {code}
                    </th>
                  ))}
                  <th className="py-2.5 px-3 w-14 text-right">Del</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E8DA]">
                {filteredNational.map(({ row, idx }) => {
                  const updateRow = (nextR: JsonObj) => {
                    const copy = [...nationalRows];
                    copy[idx] = nextR;
                    onChangeNational(copy);
                  };
                  const ausVal = str(row.aus, "-");
                  return (
                    <tr key={idx} className="hover:bg-[#F7F8F0]/60">
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={str(row.name)}
                          onChange={(e) =>
                            updateRow({ ...row, name: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs font-semibold text-[#252D02]"
                        />
                      </td>
                      <td className="py-2 px-2 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updateRow({ ...row, aus: cycleFullRating(ausVal) })
                          }
                          className={`min-w-[40px] px-2 py-1 rounded-full border text-[11px] font-extrabold cursor-pointer transition-colors ${ratingPillClass(
                            ausVal
                          )}`}
                          title="Click to cycle rating"
                        >
                          {ausVal}
                        </button>
                      </td>
                      {stateOrder.map((code) => {
                        const key = code.toLowerCase();
                        const val = str(row[key], "-");
                        return (
                          <td key={key} className="py-2 px-2 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                updateRow({
                                  ...row,
                                  [key]: cycleFullRating(val),
                                })
                              }
                              className={`min-w-[40px] px-2 py-1 rounded-full border text-[11px] font-extrabold cursor-pointer transition-colors ${ratingPillClass(
                                val
                              )}`}
                              title={`${code}: click to cycle rating`}
                            >
                              {val}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeNational(
                              nationalRows.filter((_, i) => i !== idx)
                            )
                          }
                          className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Delete row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {mode === "osl" && (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-[#F0F5DF] border-b border-[#E5E8DA] text-[11px] font-extrabold uppercase text-[#252D02]">
                <tr>
                  <th className="py-2.5 px-3">Occupation</th>
                  <th className="py-2.5 px-3 text-center w-36">
                    {activeStateCode} Rating
                  </th>
                  <th className="py-2.5 px-3 text-center w-36">
                    National Rating
                  </th>
                  <th className="py-2.5 px-3 w-14 text-right">Del</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E8DA]">
                {filteredOsl.map(({ row, idx }) => {
                  const updateRow = (nextR: JsonObj) => {
                    const copy = [...oslRows];
                    copy[idx] = nextR;
                    onChangeOsl(copy);
                  };
                  const stVal = str(row.stateShortage, "-");
                  const natVal = str(row.nationalShortage, "-");
                  return (
                    <tr key={idx} className="hover:bg-[#F7F8F0]/60">
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={str(row.occupation)}
                          onChange={(e) =>
                            updateRow({ ...row, occupation: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs font-semibold text-[#252D02]"
                        />
                      </td>
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updateRow({
                              ...row,
                              stateShortage: cycleFullRating(stVal),
                            })
                          }
                          className={`min-w-[46px] px-2.5 py-1 rounded-full border text-[11px] font-extrabold cursor-pointer transition-colors ${ratingPillClass(
                            stVal
                          )}`}
                        >
                          {stVal}
                        </button>
                      </td>
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updateRow({
                              ...row,
                              nationalShortage: cycleFullRating(natVal),
                            })
                          }
                          className={`min-w-[46px] px-2.5 py-1 rounded-full border text-[11px] font-extrabold cursor-pointer transition-colors ${ratingPillClass(
                            natVal
                          )}`}
                        >
                          {natVal}
                        </button>
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeOsl(oslRows.filter((_, i) => i !== idx))
                          }
                          className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Delete row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {mode === "compare" && (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-[#F0F5DF] border-b border-[#E5E8DA] text-[11px] font-extrabold uppercase text-[#252D02]">
                <tr>
                  <th className="py-2.5 px-3 min-w-[220px]">Occupation</th>
                  <th className="py-2.5 px-2 text-center w-20">AUS</th>
                  {stateOrder.map((code) => (
                    <th key={code} className="py-2.5 px-2 text-center min-w-[96px]">
                      {code} Rank / Badge
                    </th>
                  ))}
                  <th className="py-2.5 px-3 w-14 text-right">Del</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E8DA]">
                {filteredCompare.map(({ row, idx }) => {
                  const updateRow = (nextR: JsonObj) => {
                    const copy = [...compareRows];
                    copy[idx] = nextR;
                    onChangeCompare(copy);
                  };
                  const ausVal = str(row.aus, "-");
                  return (
                    <tr key={idx} className="hover:bg-[#F7F8F0]/60">
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={str(row.name)}
                          onChange={(e) =>
                            updateRow({ ...row, name: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs font-semibold text-[#252D02]"
                        />
                      </td>
                      <td className="py-2 px-2 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updateRow({ ...row, aus: cycleFullRating(ausVal) })
                          }
                          className={`min-w-[40px] px-2 py-1 rounded-full border text-[11px] font-extrabold cursor-pointer transition-colors ${ratingPillClass(
                            ausVal
                          )}`}
                        >
                          {ausVal}
                        </button>
                      </td>
                      {stateOrder.map((code) => {
                        const key = code.toLowerCase();
                        const rawCell = row[key];
                        const isObj =
                          rawCell &&
                          typeof rawCell === "object" &&
                          !Array.isArray(rawCell);
                        const rawVal = isObj
                          ? str((rawCell as JsonObj).val, "")
                          : str(rawCell, "");
                        const displayRank = rawVal === "-" ? "" : rawVal;
                        const cellType = isObj
                          ? str((rawCell as JsonObj).type, "S")
                          : "S";
                        return (
                          <td key={key} className="py-2 px-2">
                            <div className="flex items-center justify-center gap-1">
                              <input
                                type="text"
                                value={displayRank}
                                placeholder="-"
                                onChange={(e) => {
                                  const v = e.target.value.trim();
                                  if (!v || v === "-") {
                                    updateRow({ ...row, [key]: "-" });
                                  } else {
                                    updateRow({
                                      ...row,
                                      [key]: { val: v, type: cellType },
                                    });
                                  }
                                }}
                                className="w-10 px-1.5 py-1 rounded-lg border border-[#E5E8DA] bg-white text-xs text-center font-bold text-[#252D02]"
                              />
                              {displayRank !== "" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateRow({
                                      ...row,
                                      [key]: {
                                        val: displayRank,
                                        type: cycleBadgeType(cellType),
                                      },
                                    })
                                  }
                                  className={`min-w-[34px] px-1.5 py-1 rounded-full border text-[10px] font-extrabold cursor-pointer ${ratingPillClass(
                                    cellType
                                  )}`}
                                  title="Click to cycle S / R / NS badge"
                                >
                                  {cellType}
                                </button>
                              )}
                            </div>
                          </td>
                        );
                      })}
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeCompare(
                              compareRows.filter((_, i) => i !== idx)
                            )
                          }
                          className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Delete row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
