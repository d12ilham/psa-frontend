"use client";

import React, { useMemo, useState } from "react";
import { FileSpreadsheet, Upload, X } from "lucide-react";
import { parseCsvText } from "@/lib/csvHelpers";

export function CsvTableImportModal({
  open,
  title,
  description,
  expectedColumnsHint,
  sampleCsv,
  onImportRows,
  onClose,
}: {
  open: boolean;
  title: string;
  description?: string;
  expectedColumnsHint?: string;
  sampleCsv?: string;
  onImportRows: (rows: string[][]) => void;
  onClose: () => void;
}) {
  const [rawCsv, setRawCsv] = useState("");
  const [hasHeaderRow, setHasHeaderRow] = useState(true);
  const [error, setError] = useState("");

  const parsedRows = useMemo(() => parseCsvText(rawCsv), [rawCsv]);
  const dataRows = useMemo(
    () => (hasHeaderRow && parsedRows.length > 0 ? parsedRows.slice(1) : parsedRows),
    [parsedRows, hasHeaderRow]
  );

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const text = await file.text();
      setRawCsv(text);
    } catch {
      setError("Could not read CSV file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleApply = () => {
    if (dataRows.length === 0) {
      setError("Paste CSV text or upload a CSV file with at least one row.");
      return;
    }
    onImportRows(dataRows);
    setRawCsv("");
    setError("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl border border-[#E5E8DA] shadow-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#F0F5DF] text-[#046D2A] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#252D02]">
                {title}
              </h3>
              {description && (
                <p className="text-xs text-[#535862] mt-0.5">{description}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] flex items-center justify-center text-[#535862] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {expectedColumnsHint && (
          <div className="rounded-xl bg-[#F7F8F0] border border-[#E5E8DA] px-3 py-2 text-[11px] text-[#416102]">
            <strong>Expected columns:</strong> {expectedColumnsHint}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#B2DB79] bg-white hover:bg-[#F0F5DF] text-xs font-bold text-[#046D2A] cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Choose .csv file</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
          {sampleCsv && (
            <button
              type="button"
              onClick={() => setRawCsv(sampleCsv)}
              className="px-3 py-1.5 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-[11px] font-bold text-[#252D02] cursor-pointer"
            >
              Load Sample CSV
            </button>
          )}
        </div>

        <textarea
          rows={6}
          value={rawCsv}
          onChange={(e) => {
            setRawCsv(e.target.value);
            setError("");
          }}
          placeholder={sampleCsv || "Paste CSV lines here..."}
          className="w-full px-3 py-2 rounded-xl border border-[#E5E8DA] font-mono text-xs bg-white"
        />

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#252D02] cursor-pointer">
          <input
            type="checkbox"
            checked={hasHeaderRow}
            onChange={(e) => setHasHeaderRow(e.target.checked)}
            className="rounded border-[#E5E8DA]"
          />
          <span>First row is a header row (skip during import)</span>
        </label>

        {dataRows.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#535862]">
              Preview ({dataRows.length} data rows detected)
            </div>
            <div className="border border-[#E5E8DA] rounded-xl overflow-x-auto max-h-40">
              <table className="w-full text-left text-[11px]">
                <tbody>
                  {dataRows.slice(0, 6).map((row, ri) => (
                    <tr
                      key={ri}
                      className="border-b border-[#E5E8DA] last:border-b-0"
                    >
                      {row.map((cell, ci) => (
                        <td
                          key={ci}
                          className="px-2.5 py-1.5 whitespace-nowrap text-[#252D02]"
                        >
                          {cell || "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {error && (
          <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-xs font-bold text-[#252D02] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="px-5 py-2 rounded-full bg-[#046D2A] hover:bg-[#035822] text-white text-xs font-bold cursor-pointer"
          >
            Import {dataRows.length > 0 ? `${dataRows.length} Rows` : "CSV"}
          </button>
        </div>
      </div>
    </div>
  );
}
