"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bold,
  CheckCircle2,
  Info,
  Italic,
  Link2,
  RemoveFormatting,
  Superscript,
  Trash2,
  X,
} from "lucide-react";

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

interface EnclosingSpan {
  openStart: number;
  contentStart: number;
  contentEnd: number;
  closeEnd: number;
}

interface EnclosingLink {
  start: number;
  end: number;
  label: string;
  url: string;
}

interface EnclosingFootnote {
  start: number;
  end: number;
  raw: string;
  numberText: string;
}

function countStarsAround(text: string, start: number, end: number) {
  let left = 0;
  while (start - left - 1 >= 0 && text[start - left - 1] === "*") left++;
  let right = 0;
  while (end + right < text.length && text[end + right] === "*") right++;
  const selected = text.slice(start, end);
  let innerLeft = 0;
  while (innerLeft < selected.length && selected[innerLeft] === "*") innerLeft++;
  let innerRight = 0;
  while (
    innerRight < selected.length - innerLeft &&
    selected[selected.length - 1 - innerRight] === "*"
  ) {
    innerRight++;
  }
  return { left, right, innerLeft, innerRight };
}

function findEnclosingSpan(
  text: string,
  start: number,
  end: number,
  kind: "bold" | "italic"
): EnclosingSpan | null {
  const lineStart = text.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
  const nlAfter = text.indexOf("\n", end);
  const lineEnd = nlAfter === -1 ? text.length : nlAfter;
  const line = text.slice(lineStart, lineEnd);
  const relStart = start - lineStart;
  const relEnd = end - lineStart;

  // Match ***...***, **...**, or *...* without lookbehind assertions
  const re =
    kind === "bold"
      ? /\*\*\*([^*\n]+?)\*\*\*|\*\*((?:[^*\n]|\*(?!\*))+?)\*\*/g
      : /\*\*\*([^*\n]+?)\*\*\*|(?:^|[^*])(\*(?!\*)([^*\n]+?)\*(?!\*))/g;

  let m: RegExpExecArray | null;
  while ((m = re.exec(line)) !== null) {
    let openStart = m.index;
    let matchText = m[0];
    if (kind === "italic" && m[2]) {
      // Shift past the leading non-* character captured by (?:^|[^*])
      const offset = matchText.indexOf(m[2]);
      openStart += offset;
      matchText = m[2];
    }
    const closeEnd = openStart + matchText.length;
    const markerLen = kind === "bold" ? 2 : 1;
    const contentStart = openStart + markerLen;
    const contentEnd = closeEnd - markerLen;

    // Exclude collapsed cursor resting strictly before openStart or after closeEnd
    const hits =
      relStart === relEnd
        ? relStart > openStart && relStart < closeEnd
        : relStart >= openStart && relEnd <= closeEnd;
    if (hits) {
      return {
        openStart: lineStart + openStart,
        contentStart: lineStart + contentStart,
        contentEnd: lineStart + contentEnd,
        closeEnd: lineStart + closeEnd,
      };
    }
  }
  return null;
}

function findEnclosingLink(text: string, start: number, end: number): EnclosingLink | null {
  const re = /\[([^\]]+)\]\(([^)]*)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const mStart = m.index;
    const mEnd = mStart + m[0].length;
    const overlaps =
      start === end
        ? start > mStart && start < mEnd
        : start < mEnd && end > mStart;
    if (overlaps) {
      return { start: mStart, end: mEnd, label: m[1], url: m[2] };
    }
  }
  return null;
}

function findEnclosingFootnote(
  text: string,
  start: number,
  end: number
): EnclosingFootnote | null {
  const re = /\[{2,}([^\]]*)\]{2,}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const mStart = m.index;
    const mEnd = mStart + m[0].length;
    const overlaps =
      start === end
        ? start >= mStart && start <= mEnd
        : start < mEnd && end > mStart;
    if (overlaps) {
      return { start: mStart, end: mEnd, raw: m[0], numberText: m[1] };
    }
  }
  return null;
}

function getNextFootnoteNumber(
  text: string,
  availableFootnotes: RichTextFootnoteItem[]
): number {
  let max = 0;
  const re = /\[\[(\d+)\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const n = parseInt(m[1], 10);
    if (n > max) max = n;
  }
  if (max > 0) return max + 1;
  return availableFootnotes[0]?.number ?? 1;
}

function stripInlineFormatting(snippet: string): string {
  return snippet
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\[{2,}[^\]]*\]{2,}/g, "")
    .replace(/\*+/g, "");
}

function normalizeLinkUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (
    /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed)
  ) {
    return trimmed;
  }
  return `https://${trimmed}`;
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

  const [sel, setSel] = useState<{ start: number; end: number }>({ start: 0, end: 0 });
  const [fnPickerOpen, setFnPickerOpen] = useState(false);
  const [fnRange, setFnRange] = useState<{
    start: number;
    end: number;
    existing: EnclosingFootnote | null;
  } | null>(null);
  const [customFnNum, setCustomFnNum] = useState("1");

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkRange, setLinkRange] = useState<{
    start: number;
    end: number;
    isEdit: boolean;
  } | null>(null);
  const [linkLabel, setLinkLabel] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState("");

  const syncSelection = () => {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? start;
    setSel((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  };

  const focusRange = (start: number, end: number) => {
    setSel({ start, end });
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(start, end);
    });
  };

  const stars = countStarsAround(value, sel.start, sel.end);
  const selLen = sel.end - sel.start;
  const isBoldActive =
    (stars.left >= 2 && stars.right >= 2) ||
    (stars.innerLeft >= 2 && stars.innerRight >= 2 && selLen > 4) ||
    Boolean(findEnclosingSpan(value, sel.start, sel.end, "bold"));
  const isItalicActive =
    (stars.left % 2 === 1 && stars.right % 2 === 1 && stars.left > 0 && stars.right > 0) ||
    (stars.innerLeft % 2 === 1 &&
      stars.innerRight % 2 === 1 &&
      stars.innerLeft > 0 &&
      stars.innerRight > 0 &&
      selLen > 2) ||
    Boolean(findEnclosingSpan(value, sel.start, sel.end, "italic"));
  const activeLink = findEnclosingLink(value, sel.start, sel.end);
  const activeFootnote = findEnclosingFootnote(value, sel.start, sel.end);

  const toggleFormat = (kind: "bold" | "italic") => {
    if (disabled) return;
    setLinkOpen(false);
    setFnPickerOpen(false);
    const el = ref.current;
    if (!el) return;

    let start = el.selectionStart ?? value.length;
    let end = el.selectionEnd ?? value.length;
    const marker = kind === "bold" ? "**" : "*";
    const markerLen = marker.length;
    const fallback = kind === "bold" ? "highlighted text" : "italic text";

    // Trim leading/trailing whitespace inside non-empty selection so markers sit tightly on words
    if (end > start) {
      const rawSel = value.slice(start, end);
      if (!rawSel.trim()) {
        start = end;
      } else {
        const leadSpaces = rawSel.length - rawSel.trimStart().length;
        const trailSpaces = rawSel.length - rawSel.trimEnd().length;
        start += leadSpaces;
        end -= trailSpaces;
      }
    }

    const selected = value.slice(start, end);
    const { left, right, innerLeft, innerRight } = countStarsAround(value, start, end);

    // Case 1: markers wrap immediately outside [start, end]
    if (
      (kind === "bold" && left >= 2 && right >= 2) ||
      (kind === "italic" && left % 2 === 1 && right % 2 === 1 && left > 0 && right > 0)
    ) {
      const next =
        value.slice(0, start - markerLen) +
        selected +
        value.slice(end + markerLen);
      onChange(next);
      focusRange(start - markerLen, end - markerLen);
      return;
    }

    // Case 2: selected text itself includes outer markers
    if (
      (kind === "bold" && innerLeft >= 2 && innerRight >= 2 && selected.length > 4) ||
      (kind === "italic" &&
        innerLeft % 2 === 1 &&
        innerRight % 2 === 1 &&
        innerLeft > 0 &&
        innerRight > 0 &&
        selected.length > 2)
    ) {
      const unwrapped = selected.slice(markerLen, selected.length - markerLen);
      const next = value.slice(0, start) + unwrapped + value.slice(end);
      onChange(next);
      focusRange(start, start + unwrapped.length);
      return;
    }

    // Case 3: cursor or sub-selection sits inside an enclosing span of this kind
    const enclosing = findEnclosingSpan(value, start, end, kind);
    if (enclosing) {
      const next =
        value.slice(0, enclosing.openStart) +
        value.slice(enclosing.openStart + markerLen, enclosing.closeEnd - markerLen) +
        value.slice(enclosing.closeEnd);
      const maxCursor = enclosing.closeEnd - 2 * markerLen;
      const nextStart = Math.max(enclosing.openStart, Math.min(maxCursor, start - markerLen));
      const nextEnd = Math.max(nextStart, Math.min(maxCursor, end - markerLen));
      onChange(next);
      focusRange(nextStart, nextEnd);
      return;
    }

    // Case 4: Wrap selection (or insert fallback) cleanly without double-nesting stars
    if (start === end) {
      const next =
        value.slice(0, start) + marker + fallback + marker + value.slice(end);
      onChange(next);
      focusRange(start + markerLen, start + markerLen + fallback.length);
      return;
    }

    const cleaned =
      kind === "bold"
        ? selected.replace(/\*\*/g, "")
        : selected.replace(/\*\*/g, "__DBL__").replace(/\*/g, "").replace(/__DBL__/g, "**");
    const body = cleaned || fallback;
    const next = value.slice(0, start) + marker + body + marker + value.slice(end);
    onChange(next);
    focusRange(start + markerLen, start + markerLen + body.length);
  };

  const openLinkPopover = () => {
    if (disabled) return;
    setFnPickerOpen(false);
    if (linkOpen) {
      setLinkOpen(false);
      return;
    }
    const el = ref.current;
    let start = el?.selectionStart ?? value.length;
    let end = el?.selectionEnd ?? value.length;
    const existing = findEnclosingLink(value, start, end);
    if (existing) {
      setLinkRange({ start: existing.start, end: existing.end, isEdit: true });
      setLinkLabel(existing.label);
      setLinkUrl(existing.url);
    } else {
      if (end > start) {
        const rawSel = value.slice(start, end);
        if (!rawSel.trim()) {
          start = end;
        } else {
          start += rawSel.length - rawSel.trimStart().length;
          end -= rawSel.length - rawSel.trimEnd().length;
        }
      }
      setLinkRange({ start, end, isEdit: false });
      setLinkLabel(value.slice(start, end).trim());
      setLinkUrl("");
    }
    setLinkError("");
    setLinkOpen(true);
  };

  const applyLink = () => {
    if (disabled || !linkRange) return;
    const normalizedUrl = normalizeLinkUrl(linkUrl);
    if (!normalizedUrl || normalizedUrl === "https://" || normalizedUrl === "http://") {
      setLinkError("Enter a valid URL (e.g. https://example.com or /reports/...)");
      return;
    }
    const cleanLabel = (linkLabel.trim() || normalizedUrl).replace(/[\[\]]/g, "");
    const snippet = `[${cleanLabel}](${normalizedUrl})`;
    const next =
      value.slice(0, linkRange.start) + snippet + value.slice(linkRange.end);
    onChange(next);
    setLinkOpen(false);
    setLinkError("");
    const cursorPos = linkRange.start + snippet.length;
    focusRange(cursorPos, cursorPos);
  };

  const removeLink = () => {
    if (disabled || !linkRange) return;
    const cleanLabel = linkLabel.trim();
    const next =
      value.slice(0, linkRange.start) + cleanLabel + value.slice(linkRange.end);
    onChange(next);
    setLinkOpen(false);
    setLinkError("");
    focusRange(linkRange.start, linkRange.start + cleanLabel.length);
  };

  const openFootnotePopover = () => {
    if (disabled) return;
    setLinkOpen(false);
    if (fnPickerOpen) {
      setFnPickerOpen(false);
      return;
    }
    const el = ref.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const existing = findEnclosingFootnote(value, start, end);
    if (existing) {
      setFnRange({ start: existing.start, end: existing.end, existing });
      const digits = existing.numberText.replace(/[^\d]/g, "");
      setCustomFnNum(digits || "1");
    } else {
      // Never wrap selected words in [[...]] — always insert right AFTER the selected word
      setFnRange({ start: end, end, existing: null });
      setCustomFnNum(String(getNextFootnoteNumber(value, availableFootnotes)));
    }
    setFnPickerOpen(true);
  };

  const applyFootnoteNumber = (rawNum: number | string) => {
    if (disabled) return;
    const num = Math.max(1, parseInt(String(rawNum), 10) || 1);
    const snippet = `[[${num}]]`;
    const targetStart = fnRange ? fnRange.start : sel.end;
    const targetEnd = fnRange ? fnRange.end : sel.end;
    const next = value.slice(0, targetStart) + snippet + value.slice(targetEnd);
    onChange(next);
    setFnPickerOpen(false);
    const pos = targetStart + snippet.length;
    focusRange(pos, pos);
  };

  const removeActiveFootnote = () => {
    if (disabled || !fnRange?.existing) return;
    const { start, end } = fnRange.existing;
    const next = value.slice(0, start) + value.slice(end);
    onChange(next);
    setFnPickerOpen(false);
    focusRange(start, start);
  };

  const clearFormatting = () => {
    if (disabled) return;
    setLinkOpen(false);
    setFnPickerOpen(false);
    const el = ref.current;
    const start = el?.selectionStart ?? sel.start;
    const end = el?.selectionEnd ?? sel.end;

    if (end > start) {
      const stripped = stripInlineFormatting(value.slice(start, end));
      const next = value.slice(0, start) + stripped + value.slice(end);
      onChange(next);
      focusRange(start, start + stripped.length);
      return;
    }

    if (activeFootnote) {
      const next = value.slice(0, activeFootnote.start) + value.slice(activeFootnote.end);
      onChange(next);
      focusRange(activeFootnote.start, activeFootnote.start);
      return;
    }
    if (activeLink) {
      const next =
        value.slice(0, activeLink.start) + activeLink.label + value.slice(activeLink.end);
      onChange(next);
      focusRange(activeLink.start, activeLink.start + activeLink.label.length);
      return;
    }
    const boldSpan = findEnclosingSpan(value, start, end, "bold");
    if (boldSpan) {
      const inner = value.slice(boldSpan.openStart + 2, boldSpan.closeEnd - 2);
      const next = value.slice(0, boldSpan.openStart) + inner + value.slice(boldSpan.closeEnd);
      onChange(next);
      focusRange(boldSpan.openStart, boldSpan.openStart + inner.length);
      return;
    }
    const italicSpan = findEnclosingSpan(value, start, end, "italic");
    if (italicSpan) {
      const inner = value.slice(italicSpan.openStart + 1, italicSpan.closeEnd - 1);
      const next =
        value.slice(0, italicSpan.openStart) + inner + value.slice(italicSpan.closeEnd);
      onChange(next);
      focusRange(italicSpan.openStart, italicSpan.openStart + inner.length);
    }
  };

  const hasClearable =
    selLen > 0 ||
    isBoldActive ||
    isItalicActive ||
    Boolean(activeLink) ||
    Boolean(activeFootnote);

  const btnCls = (active: boolean) =>
    active
      ? "inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#046D2A] bg-[#E8F2CE] text-[10px] font-bold text-[#046D2A] cursor-pointer"
      : "inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E5E8DA] bg-white hover:bg-[#F0F5DF] text-[10px] font-bold text-[#252D02] cursor-pointer";

  return (
    <div className="space-y-1.5 relative">
      {!disabled && (
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => toggleFormat("bold")}
            title="Toggle green highlight (**text**) — click again to remove (Ctrl+B)"
            className={btnCls(isBoldActive)}
          >
            <Bold className="w-2.5 h-2.5" />
            <span>Highlight</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => toggleFormat("italic")}
            title="Toggle italic (*text*) — click again to remove (Ctrl+I)"
            className={btnCls(isItalicActive)}
          >
            <Italic className="w-2.5 h-2.5" />
            <span>Italic</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={openLinkPopover}
            title="Insert, edit, or remove link (Ctrl+K)"
            className={btnCls(linkOpen || Boolean(activeLink))}
          >
            <Link2 className="w-2.5 h-2.5" />
            <span>{activeLink ? "Edit Link" : "Link"}</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={openFootnotePopover}
            title="Insert or remove footnote reference ([[N]])"
            className={btnCls(fnPickerOpen || Boolean(activeFootnote))}
          >
            <Superscript className="w-2.5 h-2.5" />
            <span>Footnote</span>
          </button>
          {hasClearable && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={clearFormatting}
              title="Strip **highlight**, *italic*, [link], and [[footnote]] formatting from selection"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E5E8DA] bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-[10px] font-bold text-[#535862] cursor-pointer"
            >
              <RemoveFormatting className="w-2.5 h-2.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
      )}

      {linkOpen && !disabled && (
        <div className="z-30 rounded-xl border border-[#B2DB79] bg-white shadow-lg p-2.5 space-y-2">
          <div className="flex items-center justify-between pb-1 border-b border-[#E5E8DA]">
            <span className="text-[10px] font-bold uppercase text-[#535862]">
              {linkRange?.isEdit ? "Edit Link" : "Insert Link"}
            </span>
            <button
              type="button"
              onClick={() => setLinkOpen(false)}
              className="text-[#535862] hover:text-[#252D02] cursor-pointer"
              aria-label="Close link editor"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <div>
              <label className="block text-[9px] font-bold uppercase text-[#535862] mb-0.5">
                Link Text
              </label>
              <input
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyLink();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    setLinkOpen(false);
                  }
                }}
                placeholder="e.g. Public Skills Australia"
                className="w-full px-2 py-1 rounded-lg border border-[#E5E8DA] text-[11px] bg-white focus:outline-none focus:border-[#046D2A]"
              />
            </div>
            <div>
              <label className="block text-[9px] font-bold uppercase text-[#535862] mb-0.5">
                URL
              </label>
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => {
                  setLinkUrl(e.target.value);
                  if (linkError) setLinkError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyLink();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    setLinkOpen(false);
                  }
                }}
                placeholder="https://example.com or /reports/..."
                autoFocus
                className="w-full px-2 py-1 rounded-lg border border-[#E5E8DA] text-[11px] bg-white focus:outline-none focus:border-[#046D2A]"
              />
            </div>
          </div>
          {linkError && (
            <p className="text-[10px] font-semibold text-red-600">{linkError}</p>
          )}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            {linkRange?.isEdit ? (
              <button
                type="button"
                onClick={removeLink}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-[10px] font-bold text-red-600 cursor-pointer"
              >
                <Trash2 className="w-2.5 h-2.5" />
                <span>Remove Link</span>
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLinkOpen(false)}
                className="px-2.5 py-1 rounded-lg border border-[#E5E8DA] bg-white hover:bg-gray-50 text-[10px] font-bold text-[#535862] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyLink}
                className="px-2.5 py-1 rounded-lg bg-[#046D2A] hover:bg-[#1B240E] text-white text-[10px] font-bold cursor-pointer"
              >
                {linkRange?.isEdit ? "Update Link" : "Insert Link"}
              </button>
            </div>
          </div>
        </div>
      )}

      {fnPickerOpen && !disabled && (
        <div className="z-30 rounded-xl border border-[#B2DB79] bg-white shadow-lg p-2.5 space-y-2 max-h-56 overflow-y-auto">
          <div className="flex items-center justify-between pb-1 border-b border-[#E5E8DA]">
            <span className="text-[10px] font-bold uppercase text-[#535862]">
              {fnRange?.existing ? "Edit / Remove Footnote" : "Insert Footnote Reference"}
            </span>
            <button
              type="button"
              onClick={() => setFnPickerOpen(false)}
              className="text-[#535862] hover:text-[#252D02] cursor-pointer"
              aria-label="Close footnote picker"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          {fnRange?.existing && (
            <button
              type="button"
              onClick={removeActiveFootnote}
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-[10px] font-bold text-red-700 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Remove Footnote ({fnRange.existing.raw})</span>
            </button>
          )}
          {availableFootnotes.length > 0 ? (
            <div className="space-y-1">
              {availableFootnotes.map((fn) => (
                <button
                  key={fn.number}
                  type="button"
                  onClick={() => applyFootnoteNumber(fn.number)}
                  className="w-full text-left px-2 py-1 rounded-lg bg-white hover:bg-[#F0F5DF] text-[11px] text-[#252D02] flex items-start gap-2 cursor-pointer"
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
          ) : (
            <p className="text-[10px] text-[#535862] px-0.5">
              Inserts a superscript number right after your cursor. Add citation text in the page&apos;s Footnotes block.
            </p>
          )}
          <div className="flex items-center gap-1.5 pt-1 border-t border-[#E5E8DA]">
            <label className="text-[10px] font-bold text-[#535862] shrink-0">
              Footnote #
            </label>
            <input
              type="number"
              min={1}
              value={customFnNum}
              onChange={(e) => setCustomFnNum(e.target.value.replace(/[^\d]/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyFootnoteNumber(customFnNum);
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  setFnPickerOpen(false);
                }
              }}
              className="w-16 px-2 py-1 rounded-lg border border-[#E5E8DA] text-[11px] bg-white focus:outline-none focus:border-[#046D2A]"
            />
            <button
              type="button"
              onClick={() => applyFootnoteNumber(customFnNum)}
              className="px-2.5 py-1 rounded-lg bg-[#046D2A] hover:bg-[#1B240E] text-white text-[10px] font-bold cursor-pointer"
            >
              {fnRange?.existing ? `Replace with [[${Math.max(1, parseInt(customFnNum, 10) || 1)}]]` : `Insert [[${Math.max(1, parseInt(customFnNum, 10) || 1)}]]`}
            </button>
          </div>
        </div>
      )}

      <textarea
        ref={ref}
        rows={rows}
        disabled={disabled}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setSel({
            start: e.target.selectionStart ?? e.target.value.length,
            end: e.target.selectionEnd ?? e.target.value.length,
          });
        }}
        onSelect={syncSelection}
        onKeyUp={syncSelection}
        onMouseUp={syncSelection}
        onFocus={syncSelection}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && !disabled) {
            const key = e.key.toLowerCase();
            if (key === "b") {
              e.preventDefault();
              toggleFormat("bold");
            } else if (key === "i") {
              e.preventDefault();
              toggleFormat("italic");
            } else if (key === "k") {
              e.preventDefault();
              openLinkPopover();
            }
          }
        }}
        placeholder={placeholder}
        className={
          className ||
          "w-full px-3 py-2 rounded-xl border border-[#E5E8DA] text-xs bg-white disabled:bg-gray-50 disabled:text-[#535862]"
        }
      />
    </div>
  );
}
