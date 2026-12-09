"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Download,
  GripVertical,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { ConfirmModal } from "@/components/admin/AdminUiHelpers";
import { SITE_SETTINGS } from "@/config/reports/sectors";
import { buildDefaultSectorNavMenu } from "@/lib/lgNavMenu";
import type {
  CmsChapterPage,
  CmsNavMenuItem,
  CmsNavSubItem,
  CmsReport,
} from "@/lib/cmsApi";

function makeNavId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

function getDestMode(item: {
  pageType?: string;
  url?: string;
}): "none" | "chapter" | "url" {
  if (item.url && item.url.trim() !== "") return "url";
  if (item.pageType && item.pageType.trim() !== "") return "chapter";
  return "none";
}

export default function LgNavMenuEditor({
  report,
  pages,
  readOnly = false,
  saving = false,
  onChangeNavMenu,
  onSave,
}: {
  report: CmsReport;
  pages: CmsChapterPage[];
  readOnly?: boolean;
  saving?: boolean;
  onChangeNavMenu: (nextMenu: CmsNavMenuItem[]) => void;
  onSave: () => void;
}) {
  const linkablePages = useMemo(
    () => pages.filter((p) => p.pageType !== "transition"),
    [pages]
  );

  const defaultMenu = useMemo(
    () =>
      buildDefaultSectorNavMenu(
        linkablePages.filter((p) => p.isVisible),
        report.sector?.code,
        report.year
      ),
    [linkablePages, report.sector?.code, report.year]
  );

  const isCustomMenu =
    Array.isArray(report.navMenu) && report.navMenu.length > 0;
  const menuItems: CmsNavMenuItem[] = isCustomMenu
    ? (report.navMenu as CmsNavMenuItem[])
    : defaultMenu;

  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dropIdx, setDropIdx] = useState<number | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const firstChapterType = linkablePages[0]?.pageType || "introduction";

  const commit = (next: CmsNavMenuItem[]) => {
    if (readOnly) return;
    onChangeNavMenu(next);
  };

  const updateItem = (idx: number, patch: Partial<CmsNavMenuItem>) => {
    const next = menuItems.map((it, i) => (i === idx ? { ...it, ...patch } : it));
    commit(next);
  };

  const moveItem = (from: number, to: number) => {
    if (readOnly || to < 0 || to >= menuItems.length || from === to) return;
    const next = [...menuItems];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    commit(next);
  };

  const removeItem = (idx: number) => {
    commit(menuItems.filter((_, i) => i !== idx));
  };

  const addTopItem = () => {
    const newItem: CmsNavMenuItem = {
      id: makeNavId("nav"),
      label: "New Menu Item",
      pageType: firstChapterType,
      children: [],
    };
    commit([...menuItems, newItem]);
  };

  const addSubItem = (parentIdx: number) => {
    const parent = menuItems[parentIdx];
    const existing = parent.children || [];
    const fallbackPage =
      linkablePages[existing.length % Math.max(1, linkablePages.length)];
    const newSub: CmsNavSubItem = {
      id: makeNavId("sub"),
      label: fallbackPage?.title || "New Sub-Item",
      pageType: fallbackPage?.pageType || firstChapterType,
      highlight: false,
    };
    updateItem(parentIdx, { children: [...existing, newSub] });
    setCollapsedIds((prev) => ({ ...prev, [parent.id]: false }));
  };

  const updateSubItem = (
    parentIdx: number,
    subIdx: number,
    patch: Partial<CmsNavSubItem>
  ) => {
    const children = menuItems[parentIdx]?.children || [];
    const nextChildren = children.map((s, si) =>
      si === subIdx ? { ...s, ...patch } : s
    );
    updateItem(parentIdx, { children: nextChildren });
  };

  const moveSubItem = (parentIdx: number, from: number, to: number) => {
    const children = menuItems[parentIdx]?.children || [];
    if (to < 0 || to >= children.length || from === to) return;
    const nextChildren = [...children];
    const [moved] = nextChildren.splice(from, 1);
    nextChildren.splice(to, 0, moved);
    updateItem(parentIdx, { children: nextChildren });
  };

  const removeSubItem = (parentIdx: number, subIdx: number) => {
    const children = menuItems[parentIdx]?.children || [];
    updateItem(parentIdx, {
      children: children.filter((_, si) => si !== subIdx),
    });
  };

  return (
    <div className="space-y-5">
      {/* Live Interactive Header Preview */}
      <div className="bg-white rounded-2xl border border-[#E5E8DA] overflow-hidden shadow-xs">
        <div className="px-5 py-3 border-b border-[#E5E8DA] bg-[#F7F8F0] flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#598303]">
              Live Header Bar Preview
            </div>
            <p className="text-xs text-[#535862]">
              Hover items with a dropdown arrow (▾) to preview your sub-menu items.
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
              isCustomMenu
                ? "bg-[#F0F5DF] border-[#B2DB79] text-[#416102]"
                : "bg-white border-[#E5E8DA] text-[#535862]"
            }`}
          >
            {isCustomMenu
              ? "Custom Navigation Active"
              : "Using Default Auto-Menu — edit below to customize"}
          </span>
        </div>

        <div
          className="px-4 sm:px-6 py-3.5 text-white flex flex-wrap items-center justify-between gap-3"
          style={{
            backgroundColor: report.sector?.headerBg || "#252D02",
          }}
        >
          <div className="flex items-center gap-2.5 shrink-0">
            <img
              src={SITE_SETTINGS.logoLightUrl}
              alt="Public Skills Australia"
              className="h-7 w-auto object-contain"
            />
            <span className="text-xs font-bold text-white/90 hidden sm:inline">
              {report.year} Workforce Insights
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-4 text-xs font-semibold">
            {menuItems.map((item) => {
              const subs = item.children || [];
              if (subs.length > 0) {
                return (
                  <div key={item.id} className="relative group py-1">
                    <span className="inline-flex items-center gap-1 text-white/90 hover:text-white cursor-default">
                      <span>{item.label || "Untitled"}</span>
                      <span>▾</span>
                    </span>
                    <div className="absolute top-full left-0 hidden group-hover:block bg-[#161b01] border border-white/15 rounded-xl p-2 space-y-1 z-30 shadow-xl min-w-52">
                      {subs.map((sub) => (
                        <div
                          key={sub.id}
                          className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap ${
                            sub.highlight
                              ? "text-[#8AC900] font-semibold"
                              : "text-white/85"
                          }`}
                        >
                          {sub.label || "Untitled"}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }
              return (
                <span key={item.id} className="text-white/90 py-1">
                  {item.label || "Untitled"}
                </span>
              );
            })}
          </nav>

          <span
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-white shrink-0"
            style={{
              backgroundColor: report.sector?.primaryColor || "#046D2A",
            }}
          >
            <span>Download {report.year} PDF</span>
            <Download className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* Editor Card */}
      <div className="bg-white rounded-2xl border border-[#E5E8DA] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E8DA] pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#252D02]">
              Top Navigation Menu Builder ({menuItems.length} Items)
            </h2>
            <p className="text-xs text-[#535862]">
              Add, rename, reorder, or nest dropdown sub-items under any top-bar
              menu button.
            </p>
          </div>

          {!readOnly && (
            <div className="flex flex-wrap items-center gap-2">
              {isCustomMenu && (
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-xs font-bold text-[#535862] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to Default</span>
                </button>
              )}
              <button
                type="button"
                onClick={addTopItem}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#8AC900] hover:bg-[#77A60D] text-[#252D02] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Nav Item</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={onSave}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#046D2A] hover:bg-[#035822] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? "Saving..." : "Save Navigation Menu"}</span>
              </button>
            </div>
          )}
        </div>

        <fieldset disabled={readOnly} className="space-y-3 min-w-0 w-full max-w-full">
          {menuItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#B2DB79] bg-[#F7F8F0] p-8 text-center text-xs text-[#535862]">
              No navigation items yet. Click <strong>Add Nav Item</strong> to add
              your first top-bar link.
            </div>
          ) : (
            menuItems.map((item, idx) => {
              const children = item.children || [];
              const destMode = getDestMode(item);
              const isCollapsed = Boolean(collapsedIds[item.id]);
              return (
                <div
                  key={item.id}
                  draggable={!readOnly}
                  onDragStart={(e) => {
                    if (readOnly) return;
                    setDragIdx(idx);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => {
                    if (readOnly || dragIdx === null) return;
                    e.preventDefault();
                    if (dropIdx !== idx) setDropIdx(idx);
                  }}
                  onDrop={(e) => {
                    if (readOnly || dragIdx === null) return;
                    e.preventDefault();
                    moveItem(dragIdx, idx);
                    setDragIdx(null);
                    setDropIdx(null);
                  }}
                  onDragEnd={() => {
                    setDragIdx(null);
                    setDropIdx(null);
                  }}
                  className={`rounded-xl border transition-colors ${
                    dropIdx === idx && dragIdx !== idx
                      ? "border-[#046D2A] ring-2 ring-[#8AC900] bg-[#F0F5DF]/40"
                      : "border-[#E5E8DA] bg-white"
                  }`}
                >
                  {/* Card Header */}
                  <div className="px-4 py-3 bg-[#F7F8F0] rounded-t-xl border-b border-[#E5E8DA] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {!readOnly && (
                        <span
                          className="text-[#98A2B3] hover:text-[#252D02] cursor-grab active:cursor-grabbing shrink-0"
                          title="Drag to reorder"
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedIds((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#252D02] cursor-pointer min-w-0"
                      >
                        {isCollapsed ? (
                          <ChevronRight className="w-4 h-4 text-[#598303] shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[#598303] shrink-0" />
                        )}
                        <span className="truncate">
                          {item.label || "Untitled Menu Item"}
                        </span>
                      </button>
                      {children.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-white border border-[#E5E8DA] text-[10px] font-bold text-[#416102]">
                          {children.length} sub-item
                          {children.length === 1 ? "" : "s"}
                        </span>
                      )}
                    </div>

                    {!readOnly && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItem(idx, idx - 1)}
                          className="p-1.5 rounded-lg border border-[#E5E8DA] bg-white hover:bg-[#F0F5DF] text-[#252D02] disabled:opacity-30 cursor-pointer"
                          title="Move left / up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === menuItems.length - 1}
                          onClick={() => moveItem(idx, idx + 1)}
                          className="p-1.5 rounded-lg border border-[#E5E8DA] bg-white hover:bg-[#F0F5DF] text-[#252D02] disabled:opacity-30 cursor-pointer"
                          title="Move right / down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          className="p-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 cursor-pointer ml-1"
                          title="Remove menu item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {!isCollapsed && (
                    <div className="p-4 space-y-4">
                      {/* Label & Destination */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                        <div className="md:col-span-4">
                          <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                            Menu Label
                          </label>
                          <input
                            type="text"
                            value={item.label}
                            onChange={(e) =>
                              updateItem(idx, { label: e.target.value })
                            }
                            placeholder="e.g. Executive Summary"
                            className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] bg-white text-sm text-[#252D02] focus:outline-none focus:ring-2 focus:ring-[#8AC900]"
                          />
                        </div>

                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                            Click Action
                          </label>
                          <select
                            value={destMode}
                            onChange={(e) => {
                              const mode = e.target.value as
                                | "none"
                                | "chapter"
                                | "url";
                              if (mode === "none") {
                                updateItem(idx, {
                                  pageType: undefined,
                                  url: undefined,
                                  openInNewTab: false,
                                });
                              } else if (mode === "chapter") {
                                updateItem(idx, {
                                  pageType: item.pageType || firstChapterType,
                                  url: undefined,
                                  openInNewTab: false,
                                });
                              } else {
                                updateItem(idx, {
                                  pageType: undefined,
                                  url: item.url || "https://",
                                });
                              }
                            }}
                            className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] bg-white text-sm text-[#252D02]"
                          >
                            <option value="chapter">Link to Chapter</option>
                            <option value="url">Custom / External URL</option>
                            <option value="none">Dropdown Parent Only</option>
                          </select>
                        </div>

                        <div className="md:col-span-5">
                          {destMode === "chapter" && (
                            <>
                              <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                                Target Chapter Page
                              </label>
                              <select
                                value={item.pageType || ""}
                                onChange={(e) =>
                                  updateItem(idx, {
                                    pageType: e.target.value,
                                    url: undefined,
                                  })
                                }
                                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] bg-white text-sm text-[#252D02]"
                              >
                                {linkablePages.map((p) => (
                                  <option key={p.id} value={p.pageType}>
                                    {p.title}
                                    {!p.isVisible ? " (Hidden)" : ""}
                                  </option>
                                ))}
                              </select>
                            </>
                          )}
                          {destMode === "url" && (
                            <div className="space-y-1.5">
                              <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                                Destination URL
                              </label>
                              <input
                                type="text"
                                value={item.url || ""}
                                onChange={(e) =>
                                  updateItem(idx, {
                                    url: e.target.value,
                                    pageType: undefined,
                                  })
                                }
                                placeholder="https://... or /reports/..."
                                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] bg-white text-sm text-[#252D02]"
                              />
                              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#535862] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(item.openInNewTab)}
                                  onChange={(e) =>
                                    updateItem(idx, {
                                      openInNewTab: e.target.checked,
                                    })
                                  }
                                  className="accent-[#046D2A]"
                                />
                                <span>Open in new tab</span>
                              </label>
                            </div>
                          )}
                          {destMode === "none" && (
                            <div className="md:pt-6 text-xs text-[#535862]">
                              Opens the sub-menu dropdown when hovered or tapped.
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Sub-Items Builder */}
                      <div className="pt-3 border-t border-[#E5E8DA] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase text-[#535862]">
                            Dropdown Sub-Items ({children.length})
                          </span>
                          {!readOnly && (
                            <button
                              type="button"
                              onClick={() => addSubItem(idx)}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F7F8F0] hover:bg-[#F0F5DF] border border-[#B2DB79] text-[#416102] text-xs font-bold cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Add Sub-Item</span>
                            </button>
                          )}
                        </div>

                        {children.length > 0 && (
                          <div className="space-y-2">
                            {children.map((sub, si) => {
                              const subMode =
                                sub.url && sub.url.trim() !== ""
                                  ? "url"
                                  : "chapter";
                              return (
                                <div
                                  key={sub.id}
                                  className="p-3 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2.5"
                                >
                                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                                    <div className="md:col-span-4">
                                      <input
                                        type="text"
                                        value={sub.label}
                                        onChange={(e) =>
                                          updateSubItem(idx, si, {
                                            label: e.target.value,
                                          })
                                        }
                                        placeholder="Sub-item label"
                                        className="w-full px-3 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs text-[#252D02] font-semibold"
                                      />
                                    </div>

                                    <div className="md:col-span-3">
                                      <select
                                        value={subMode}
                                        onChange={(e) => {
                                          if (e.target.value === "url") {
                                            updateSubItem(idx, si, {
                                              pageType: undefined,
                                              url: sub.url || "https://",
                                            });
                                          } else {
                                            updateSubItem(idx, si, {
                                              url: undefined,
                                              openInNewTab: false,
                                              pageType:
                                                sub.pageType || firstChapterType,
                                            });
                                          }
                                        }}
                                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs text-[#252D02]"
                                      >
                                        <option value="chapter">
                                          Chapter Page
                                        </option>
                                        <option value="url">
                                          Custom / External URL
                                        </option>
                                      </select>
                                    </div>

                                    <div className="md:col-span-3">
                                      {subMode === "chapter" ? (
                                        <select
                                          value={sub.pageType || ""}
                                          onChange={(e) =>
                                            updateSubItem(idx, si, {
                                              pageType: e.target.value,
                                              url: undefined,
                                            })
                                          }
                                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs text-[#252D02]"
                                        >
                                          {linkablePages.map((p) => (
                                            <option key={p.id} value={p.pageType}>
                                              {p.title}
                                              {!p.isVisible ? " (Hidden)" : ""}
                                            </option>
                                          ))}
                                        </select>
                                      ) : (
                                        <input
                                          type="text"
                                          value={sub.url || ""}
                                          onChange={(e) =>
                                            updateSubItem(idx, si, {
                                              url: e.target.value,
                                              pageType: undefined,
                                            })
                                          }
                                          placeholder="https://... or /reports/..."
                                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs text-[#252D02]"
                                        />
                                      )}
                                    </div>

                                    <div className="md:col-span-2 flex items-center justify-end gap-1">
                                      {!readOnly && (
                                        <>
                                          <button
                                            type="button"
                                            disabled={si === 0}
                                            onClick={() =>
                                              moveSubItem(idx, si, si - 1)
                                            }
                                            className="p-1 rounded border border-[#E5E8DA] bg-white hover:bg-[#F0F5DF] text-[#252D02] disabled:opacity-30 cursor-pointer"
                                            title="Move up"
                                          >
                                            <ArrowUp className="w-3 h-3" />
                                          </button>
                                          <button
                                            type="button"
                                            disabled={si === children.length - 1}
                                            onClick={() =>
                                              moveSubItem(idx, si, si + 1)
                                            }
                                            className="p-1 rounded border border-[#E5E8DA] bg-white hover:bg-[#F0F5DF] text-[#252D02] disabled:opacity-30 cursor-pointer"
                                            title="Move down"
                                          >
                                            <ArrowDown className="w-3 h-3" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => removeSubItem(idx, si)}
                                            className="p-1 rounded border border-red-200 bg-white hover:bg-red-50 text-red-600 cursor-pointer"
                                            title="Remove sub-item"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#535862]">
                                    <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(sub.highlight)}
                                        onChange={(e) =>
                                          updateSubItem(idx, si, {
                                            highlight: e.target.checked,
                                          })
                                        }
                                        className="accent-[#046D2A]"
                                      />
                                      <span>Highlight item in accent green</span>
                                    </label>
                                    {subMode === "url" && (
                                      <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={Boolean(sub.openInNewTab)}
                                          onChange={(e) =>
                                            updateSubItem(idx, si, {
                                              openInNewTab: e.target.checked,
                                            })
                                          }
                                          className="accent-[#046D2A]"
                                        />
                                        <span>Open in new tab</span>
                                      </label>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </fieldset>
      </div>

      <ConfirmModal
        open={confirmResetOpen}
        title="Reset to Default Navigation Menu?"
        message="This clears custom menu labels, order, and added links so the header goes back to the automatic chapter navigation structure."
        confirmLabel="Reset Menu"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          onChangeNavMenu([]);
          setConfirmResetOpen(false);
        }}
      />
    </div>
  );
}
