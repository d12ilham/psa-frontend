"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { AlertTriangle, Bold, CheckCircle2, Info, Italic, Link2, Superscript, X } from "lucide-react";

export interface RichTextFootnoteItem {
  number: number;
  sourceName?: string;
  text?: string;
}

export const RichTextFootnotesContext = createContext<RichTextFootnoteItem[]>([]);

export function ConfirmModal({
  open,
  title,
  message,
  details,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "primary",
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  details?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "primary";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        onCancel();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="bg-white rounded-2xl border border-[#E5E8DA] shadow-2xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                variant === "danger"
                  ? "bg-red-50 text-red-600"
                  : "bg-[#F0F5DF] text-[#046D2A]"
              }`}
            >
              {variant === "danger" ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <Info className="w-5 h-5" />
              )}
            </div>
            <div className="space-y-1">
              <h3
                id="confirm-modal-title"
                className="text-base font-extrabold text-[#252D02]"
              >
                {title}
              </h3>
              <p className="text-xs text-[#535862] leading-relaxed">{message}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="w-7 h-7 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] flex items-center justify-center text-[#535862] cursor-pointer shrink-0"
            aria-label="Close dialog"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {details && details.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 max-h-40 overflow-y-auto space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
              Referenced Locations ({details.length})
            </div>
            <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-amber-900">
              {details.map((d, idx) => (
                <li key={idx}>{d}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-xs font-bold text-[#252D02] cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-5 py-2 rounded-full text-xs font-bold cursor-pointer disabled:opacity-60 ${
              variant === "danger"
                ? "bg-red-600 hover:bg-red-700 text-white"
                : "bg-[#046D2A] hover:bg-[#035822] text-white"
            }`}
          >
            {loading ? "Working..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: { message: string; type?: "success" | "error" | "info" } | null;
  onDismiss?: () => void;
}) {
  if (!toast || !toast.message) return null;
  const type = toast.type || "info";
  const cls =
    type === "error"
      ? "bg-red-50 border-red-200 text-red-800"
      : type === "success"
        ? "bg-[#F0F5DF] border-[#B2DB79] text-[#416102]"
        : "bg-white border-[#E5E8DA] text-[#252D02]";

  return (
    <div
      className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between gap-3 ${cls}`}
      role="status"
    >
      <div className="flex items-center gap-2">
        {type === "error" ? (
          <AlertTriangle className="w-4 h-4 shrink-0" />
        ) : type === "success" ? (
          <CheckCircle2 className="w-4 h-4 shrink-0" />
        ) : (
          <Info className="w-4 h-4 shrink-0" />
        )}
        <span>{toast.message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          aria-label="Dismiss message"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export function RichTextArea({
  value,
  onChange,
  rows = 3,
  placeholder,
  className = "",
  disabled = false,
  footnotes,
}: {
  value: string;
  onChange: (next: string) => void;
  rows?: number;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  footnotes?: RichTextFootnoteItem[];
}) {
  const ref = useRef<HTMLTextAreaElement | null>(null);
  const contextFootnotes = useContext(RichTextFootnotesContext);
  const availableFootnotes = footnotes ?? contextFootnotes;
  const [fnPickerOpen, setFnPickerOpen] = useState(false);

  const wrapSelection = (before: string, after: string, fallback: string) => {
    if (disabled) return;
    const el = ref.current;
    if (!el) {
      onChange(`${value}${before}${fallback}${after}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || fallback;
    const next =
      value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      if (!ref.current) return;
      ref.current.focus();
      const cursorStart = start + before.length;
      const cursorEnd = cursorStart + selected.length;
      ref.current.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const insertAtCursor = (snippet: string) => {
    if (disabled) return;
    const el = ref.current;
    if (!el) {
      onChange(`${value}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + snippet + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      if (!ref.current) return;
      ref.current.focus();
      const pos = start + snippet.length;
      ref.current.setSelectionRange(pos, pos);
    });
  };

  return (
    <div className="space-y-1 relative">
      {!disabled && (
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => wrapSelection("**", "**", "highlighted text")}
            title="Highlight text in green (**text**)"
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E5E8DA] bg-white hover:bg-[#F0F5DF] text-[10px] font-bold text-[#252D02] cursor-pointer"
          >
            <Bold className="w-2.5 h-2.5" />
            <span>Highlight</span>
          </button>
          <button
            type="button"
            onClick={() => wrapSelection("*", "*", "italic text")}
            title="Italic (*text*)"
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E5E8DA] bg-white hover:bg-[#F0F5DF] text-[10px] font-bold text-[#252D02] cursor-pointer"
          >
            <Italic className="w-2.5 h-2.5" />
            <span>Italic</span>
          </button>
          <button
            type="button"
            onClick={() => wrapSelection("[", "](https://)", "link label")}
            title="Insert external link ([label](https://...))"
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E5E8DA] bg-white hover:bg-[#F0F5DF] text-[10px] font-bold text-[#252D02] cursor-pointer"
          >
            <Link2 className="w-2.5 h-2.5" />
            <span>Link</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (availableFootnotes.length > 0) {
                setFnPickerOpen((o) => !o);
              } else {
                wrapSelection("[[", "]]", "1");
              }
            }}
            title="Insert footnote reference ([[N]])"
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E5E8DA] bg-white hover:bg-[#F0F5DF] text-[10px] font-bold text-[#252D02] cursor-pointer"
          >
            <Superscript className="w-2.5 h-2.5" />
            <span>Footnote</span>
          </button>
        </div>
      )}
      {fnPickerOpen && availableFootnotes.length > 0 && (
        <div className="z-30 rounded-xl border border-[#B2DB79] bg-white shadow-lg p-2 space-y-1 max-h-44 overflow-y-auto">
          <div className="flex items-center justify-between px-1.5 pb-1 border-b border-[#E5E8DA]">
            <span className="text-[10px] font-bold uppercase text-[#535862]">
              Pick Footnote to Insert
            </span>
            <button
              type="button"
              onClick={() => setFnPickerOpen(false)}
              className="text-[#535862] hover:text-[#252D02] cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          {availableFootnotes.map((fn) => (
            <button
              key={fn.number}
              type="button"
              onClick={() => {
                insertAtCursor(`[[${fn.number}]]`);
                setFnPickerOpen(false);
              }}
              className="w-full text-left px-2 py-1 rounded-lg hover:bg-[#F0F5DF] text-[11px] text-[#252D02] flex items-start gap-2 cursor-pointer"
            >
              <span className="px-1.5 py-0.5 rounded bg-[#046D2A] text-white text-[10px] font-bold shrink-0">
                {fn.number}
              </span>
              <span className="truncate">
                {fn.sourceName || fn.text || `Footnote ${fn.number}`}
              </span>
            </button>
          ))}
        </div>
      )}
      <textarea
        ref={ref}
        rows={rows}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={
          className ||
          "w-full px-3 py-2 rounded-xl border border-[#E5E8DA] text-xs bg-white disabled:bg-gray-50 disabled:text-[#535862]"
        }
      />
    </div>
  );
}
