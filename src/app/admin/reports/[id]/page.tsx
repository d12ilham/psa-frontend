"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { ConfirmModal, ToastBanner } from "@/components/admin/AdminUiHelpers";
import TemplateEditor from "@/components/admin/TemplateEditors";
import LgVisualPageEditor from "@/components/admin/LgVisualPageEditor";
import FootnotesSourcesEditor from "@/components/admin/FootnotesSourcesEditor";
import {
  createChapterPage,
  createReportPreviewToken,
  deleteChapterPage,
  getAdminReport,
  getCmsUser,
  getPublicSiteSettings,
  reorderChapterPages,
  updateAdminReport,
  updateChapterPage,
  type CmsChapterPage,
  type CmsFootnote,
  type CmsReport,
  type CmsSiteSettings,
} from "@/lib/cmsApi";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Save,
  Settings,
  Share2,
  Trash2,
  ExternalLink,
} from "lucide-react";

export default function EditReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [report, setReport] = useState<CmsReport | null>(null);
  const [pages, setPages] = useState<CmsChapterPage[]>([]);
  const [siteSettings, setSiteSettings] = useState<CmsSiteSettings | null>(null);
  const [selectedTab, setSelectedTab] = useState<"settings" | string>("settings");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [dirtyPageIds, setDirtyPageIds] = useState<Set<string>>(() => new Set());
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sharingPreview, setSharingPreview] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type?: "success" | "error" | "info";
  } | null>(null);
  const [error, setError] = useState("");
  const [deletePageTarget, setDeletePageTarget] =
    useState<CmsChapterPage | null>(null);
  const [deletingPage, setDeletingPage] = useState(false);
  const [dragChapterIdx, setDragChapterIdx] = useState<number | null>(null);
  const [dropChapterIdx, setDropChapterIdx] = useState<number | null>(null);

  // New page modal
  const [showAddPage, setShowAddPage] = useState(false);
  const [newPageType, setNewPageType] = useState("custom_page");
  const [newPageTitle, setNewPageTitle] = useState("");

  const isReviewer = getCmsUser()?.role === "REVIEWER";

  const load = async () => {
    try {
      const [data, settings] = await Promise.all([
        getAdminReport(id),
        getPublicSiteSettings().catch(() => null),
      ]);
      setReport(data);
      setPages(data.pages || []);
      setNewPageType(
        data.sector?.code === "local-government" ? "custom_page" : "one_off_page"
      );
      setDirtyPageIds(new Set());
      setSettingsDirty(false);
      if (settings) setSiteSettings(settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load report");
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Warn before closing tab or navigating away with unsaved edits
  const hasUnsavedChanges = dirtyPageIds.size > 0 || settingsDirty;
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedChanges]);

  const showToast = (
    message: string,
    type: "success" | "error" | "info" = "success"
  ) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const selectedPage = pages.find((p) => p.id === selectedTab) || null;
  const isLgVisualEditable = Boolean(
    report?.sector?.code === "local-government" &&
      selectedPage &&
      (selectedPage.pageType === "transition" ||
        selectedPage.content?.renderMode === "lg_static_template")
  );

  const updateReportSettings = (patch: Partial<CmsReport>) => {
    if (isReviewer) return;
    setReport((prev) => (prev ? { ...prev, ...patch } : prev));
    setSettingsDirty(true);
  };

  const handleSaveSettings = async () => {
    if (!report || isReviewer) return;
    setSaving(true);
    try {
      const updated = await updateAdminReport(report.id, {
        title: report.title,
        year: report.year,
        slug: report.slug,
        shortDescription: report.shortDescription,
        pdfFileUrl: report.pdfFileUrl,
        previousPdfs: report.previousPdfs,
        psaSectorPageUrl: report.psaSectorPageUrl,
        contactUrl: report.contactUrl,
        landingIntroDesc: report.landingIntroDesc,
        landingExecDesc: report.landingExecDesc,
        status: report.status,
        isFeatured: report.isFeatured,
      });
      setReport((prev) => (prev ? { ...prev, ...updated } : updated));
      setSettingsDirty(false);
      showToast("Report settings saved!");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save settings",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSavePage = async () => {
    if (!selectedPage || isReviewer) return;
    setSaving(true);
    try {
      const updated = await updateChapterPage(selectedPage.id, {
        title: selectedPage.title,
        isVisible: selectedPage.isVisible,
        paletteMode: selectedPage.paletteMode,
        subSectorCode: selectedPage.subSectorCode,
        content: selectedPage.content,
        footnotes: selectedPage.footnotes,
      });
      setPages((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setDirtyPageIds((prev) => {
        const next = new Set(prev);
        next.delete(updated.id);
        return next;
      });
      showToast(`Saved "${updated.title}"`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save page",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAllUnsaved = async () => {
    if (!report || isReviewer) return;
    setSaving(true);
    let savedCount = 0;
    try {
      if (settingsDirty) {
        const updated = await updateAdminReport(report.id, {
          title: report.title,
          year: report.year,
          slug: report.slug,
          shortDescription: report.shortDescription,
          pdfFileUrl: report.pdfFileUrl,
          previousPdfs: report.previousPdfs,
          psaSectorPageUrl: report.psaSectorPageUrl,
          contactUrl: report.contactUrl,
          landingIntroDesc: report.landingIntroDesc,
          landingExecDesc: report.landingExecDesc,
          status: report.status,
          isFeatured: report.isFeatured,
        });
        setReport((prev) => (prev ? { ...prev, ...updated } : updated));
        setSettingsDirty(false);
        savedCount += 1;
      }

      const dirtyPages = pages.filter((p) => dirtyPageIds.has(p.id));
      for (const dp of dirtyPages) {
        const updated = await updateChapterPage(dp.id, {
          title: dp.title,
          isVisible: dp.isVisible,
          paletteMode: dp.paletteMode,
          subSectorCode: dp.subSectorCode,
          content: dp.content,
          footnotes: dp.footnotes,
        });
        setPages((prev) =>
          prev.map((p) => (p.id === updated.id ? updated : p))
        );
        setDirtyPageIds((prev) => {
          const next = new Set(prev);
          next.delete(updated.id);
          return next;
        });
        savedCount += 1;
      }
      showToast(`Saved all unsaved changes (${savedCount} item(s))`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed saving all changes",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSharePreview = async () => {
    if (!report) return;
    setSharingPreview(true);
    try {
      const { token } = await createReportPreviewToken(report.id);
      const chapterSegment =
        selectedPage && selectedPage.pageType !== "transition"
          ? `/${selectedPage.pageType}`
          : "";
      const shareUrl = `${window.location.origin}/reports/cms/${report.slug}${chapterSegment}?preview=1&previewToken=${encodeURIComponent(token)}`;
      await navigator.clipboard.writeText(shareUrl);
      showToast("Copied 24h Share Preview link to clipboard!");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not generate preview link",
        "error"
      );
    } finally {
      setSharingPreview(false);
    }
  };

  const reorderChapters = async (fromIdx: number, toIdx: number) => {
    if (!report || isReviewer || fromIdx === toIdx) return;
    if (toIdx < 0 || toIdx >= pages.length) return;
    const prevOrder = pages;
    const next = [...pages];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setPages(next);
    try {
      await reorderChapterPages(
        report.id,
        next.map((p) => p.id)
      );
    } catch (err) {
      setPages(prevOrder);
      showToast(
        err instanceof Error ? err.message : "Failed to reorder chapters",
        "error"
      );
    }
  };

  const handleMovePage = (index: number, dir: -1 | 1) =>
    reorderChapters(index, index + dir);

  const handleAddPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!report || isReviewer) return;
    try {
      const created = await createChapterPage(report.id, {
        pageType: newPageType,
        title: newPageTitle || "New Custom Page",
        paletteMode: "SECTOR",
      });
      setPages((prev) => [...prev, created]);
      setSelectedTab(created.id);
      setShowAddPage(false);
      setNewPageTitle("");
      showToast(`Added "${created.title}"`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to add page",
        "error"
      );
    }
  };

  const handleConfirmDeletePage = async () => {
    if (!deletePageTarget || isReviewer) return;
    setDeletingPage(true);
    try {
      await deleteChapterPage(deletePageTarget.id);
      setPages((prev) => prev.filter((p) => p.id !== deletePageTarget.id));
      setDirtyPageIds((prev) => {
        const next = new Set(prev);
        next.delete(deletePageTarget.id);
        return next;
      });
      if (selectedTab === deletePageTarget.id) {
        setSelectedTab("settings");
      }
      showToast(`Removed "${deletePageTarget.title}"`);
      setDeletePageTarget(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete page",
        "error"
      );
    } finally {
      setDeletingPage(false);
    }
  };

  const updateSelectedPage = (patch: Partial<CmsChapterPage>) => {
    if (!selectedPage || isReviewer) return;
    setPages((prev) =>
      prev.map((p) => (p.id === selectedPage.id ? { ...p, ...patch } : p))
    );
    setDirtyPageIds((prev) => {
      const next = new Set(prev);
      next.add(selectedPage.id);
      return next;
    });
  };

  return (
    <AdminShell
      fullWidth={isLgVisualEditable}
      title={report ? report.title : "Edit Report"}
      subtitle={
        report
          ? `${report.year} · ${report.sector?.name} · Status: ${report.status}`
          : "Loading..."
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {!isReviewer && hasUnsavedChanges && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAllUnsaved}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#046D2A] hover:bg-[#035822] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                Save All Unsaved ({dirtyPageIds.size + (settingsDirty ? 1 : 0)})
              </span>
            </button>
          )}
          {report && (
            <>
              <button
                type="button"
                disabled={sharingPreview}
                onClick={handleSharePreview}
                title="Copy signed 24-hour preview link for reviewers"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-[#252D02] text-xs font-bold cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-[#598303]" />
                <span>Share Preview</span>
              </button>
              <Link
                href={
                  selectedPage && selectedPage.pageType !== "transition"
                    ? `/reports/cms/${report.slug}/${selectedPage.pageType}?preview=1`
                    : `/reports/cms/${report.slug}?preview=1`
                }
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#B2DB79] bg-[#F0F5DF] text-[#416102] text-xs font-bold no-underline"
              >
                <span>Preview Page</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </>
          )}
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-[#E5E8DA] bg-white text-xs font-bold text-[#252D02] no-underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Reports
          </Link>
        </div>
      }
    >
      <div className="mb-3">
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {error}
        </div>
      )}

      {report && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Chapter List Sidebar */}
          {!(sidebarCollapsed && isLgVisualEditable) && (
            <div className="lg:col-span-4 xl:col-span-3 space-y-3 lg:sticky lg:top-24 lg:self-start">
              <button
                type="button"
                onClick={() => setSelectedTab("settings")}
                className={`w-full flex items-center gap-2.5 px-3.5 py-3 rounded-xl border text-left text-sm font-bold cursor-pointer ${
                  selectedTab === "settings"
                    ? "bg-[#252D02] text-white border-[#252D02]"
                    : "bg-white text-[#252D02] border-[#E5E8DA] hover:bg-[#FAFAF0]"
                }`}
              >
                <Settings className="w-4 h-4" />
                <span>Report Settings &amp; PDFs</span>
                {settingsDirty && (
                  <span
                    className="w-2 h-2 rounded-full bg-amber-500 ml-auto"
                    title="Unsaved settings"
                  />
                )}
              </button>

              <div className="bg-white rounded-xl border border-[#E5E8DA] p-3 space-y-1.5">
                <div className="flex items-center justify-between px-1 pb-2 border-b border-[#E5E8DA]">
                  <span className="text-xs font-extrabold uppercase text-[#535862]">
                    Chapters ({pages.length})
                  </span>
                  {!isReviewer && (
                    <button
                      type="button"
                      onClick={() => setShowAddPage(true)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#598303] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Page
                    </button>
                  )}
                </div>

                <div className="space-y-1 max-h-[calc(100vh-14rem)] overflow-y-auto pr-1">
                  {pages.map((p, idx) => (
                    <div
                      key={p.id}
                      draggable={!isReviewer}
                      onDragStart={(e) => {
                        if (isReviewer) return;
                        setDragChapterIdx(idx);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragOver={(e) => {
                        if (isReviewer || dragChapterIdx === null) return;
                        e.preventDefault();
                        if (dropChapterIdx !== idx) setDropChapterIdx(idx);
                      }}
                      onDrop={(e) => {
                        if (isReviewer || dragChapterIdx === null) return;
                        e.preventDefault();
                        reorderChapters(dragChapterIdx, idx);
                        setDragChapterIdx(null);
                        setDropChapterIdx(null);
                      }}
                      onDragEnd={() => {
                        setDragChapterIdx(null);
                        setDropChapterIdx(null);
                      }}
                      className={`group flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs border transition-colors ${
                        dropChapterIdx === idx && dragChapterIdx !== idx
                          ? "border-[#046D2A] ring-2 ring-[#8AC900] bg-[#F0F5DF]"
                          : selectedTab === p.id
                            ? "bg-[#F0F5DF] border-[#8AC900] font-bold text-[#252D02]"
                            : "bg-white border-transparent hover:bg-[#FAFAF0] text-[#535862]"
                      }`}
                    >
                      {!isReviewer && (
                        <span
                          className="text-[#98A2B3] hover:text-[#252D02] cursor-grab active:cursor-grabbing shrink-0"
                          title="Drag to reorder chapter"
                        >
                          <GripVertical className="w-3.5 h-3.5" />
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedTab(p.id)}
                        className="flex-1 text-left truncate cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="truncate">{p.title}</span>
                          {dirtyPageIds.has(p.id) && (
                            <span
                              className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                              title="Unsaved changes"
                            />
                          )}
                        </div>
                        <div className="text-[10px] opacity-75">
                          {p.pageType} · {p.paletteMode}
                        </div>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        {!isReviewer && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleMovePage(idx, -1)}
                              disabled={idx === 0}
                              className="p-1 opacity-50 hover:opacity-100 disabled:opacity-20 cursor-pointer"
                              title="Move up"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMovePage(idx, 1)}
                              disabled={idx === pages.length - 1}
                              className="p-1 opacity-50 hover:opacity-100 disabled:opacity-20 cursor-pointer"
                              title="Move down"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </>
                        )}
                        {!p.isVisible && <EyeOff className="w-3 h-3 text-amber-600" />}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Main Editor Area */}
          <div
            className={
              sidebarCollapsed && isLgVisualEditable
                ? "lg:col-span-12"
                : "lg:col-span-8 xl:col-span-9"
            }
          >
            {selectedTab === "settings" ? (
              <div className="bg-white rounded-2xl border border-[#E5E8DA] p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-[#E5E8DA] pb-4">
                  <h2 className="text-lg font-extrabold text-[#252D02]">
                    Report Metadata &amp; PDF Archive
                  </h2>
                  {!isReviewer && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveSettings}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#8AC900] hover:bg-[#699A05] hover:text-white text-[#252D02] text-xs font-bold cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>{saving ? "Saving..." : "Save Settings"}</span>
                    </button>
                  )}
                </div>

                <fieldset disabled={isReviewer} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                      Report Title
                    </label>
                    <input
                      type="text"
                      value={report.title}
                      onChange={(e) => updateReportSettings({ title: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                      Year
                    </label>
                    <input
                      type="number"
                      value={report.year}
                      onChange={(e) =>
                        updateReportSettings({ year: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                      URL Slug
                    </label>
                    <input
                      type="text"
                      value={report.slug}
                      onChange={(e) => updateReportSettings({ slug: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                      Publication Status
                    </label>
                    <select
                      value={report.status}
                      onChange={(e) =>
                        updateReportSettings({
                          status: e.target.value as CmsReport["status"],
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm bg-white"
                    >
                      <option value="DRAFT">DRAFT</option>
                      <option value="IN_REVIEW">IN_REVIEW</option>
                      <option value="PUBLISHED">PUBLISHED</option>
                      <option value="ARCHIVED">ARCHIVED</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                    Current Year Full PDF URL
                  </label>
                  <input
                    type="text"
                    value={report.pdfFileUrl}
                    onChange={(e) =>
                      updateReportSettings({ pdfFileUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
                  />
                </div>

                {/* Previous Reports PDFs */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-bold uppercase text-[#535862]">
                      Previous Reports PDFs (Shown on Download PDFs Page)
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        updateReportSettings({
                          previousPdfs: [
                            ...(report.previousPdfs || []),
                            { year: String(report.year - 1), title: "Previous Report", url: "" },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add Previous PDF
                    </button>
                  </div>
                  {(report.previousPdfs || []).map((pdf, i) => (
                    <div key={i} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        value={pdf.year}
                        onChange={(e) => {
                          const next = [...report.previousPdfs];
                          next[i] = { ...pdf, year: e.target.value };
                          updateReportSettings({ previousPdfs: next });
                        }}
                        placeholder="Year"
                        className="px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
                      />
                      <input
                        type="text"
                        value={pdf.title}
                        onChange={(e) => {
                          const next = [...report.previousPdfs];
                          next[i] = { ...pdf, title: e.target.value };
                          updateReportSettings({ previousPdfs: next });
                        }}
                        placeholder="Title"
                        className="px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
                      />
                      <input
                        type="text"
                        value={pdf.url}
                        onChange={(e) => {
                          const next = [...report.previousPdfs];
                          next[i] = { ...pdf, url: e.target.value };
                          updateReportSettings({ previousPdfs: next });
                        }}
                        placeholder="PDF URL"
                        className="px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateReportSettings({
                            previousPdfs: report.previousPdfs.filter((_, idx) => idx !== i),
                          })
                        }
                        className="text-red-600 text-xs font-bold cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
                </fieldset>
              </div>
            ) : selectedPage && isLgVisualEditable ? (
              <LgVisualPageEditor
                report={report}
                pages={pages}
                page={selectedPage}
                siteSettings={siteSettings}
                saving={saving}
                isDirty={dirtyPageIds.has(selectedPage.id)}
                readOnly={isReviewer}
                sidebarCollapsed={sidebarCollapsed}
                onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
                onChangePage={updateSelectedPage}
                onSavePage={handleSavePage}
                onDeletePage={() => setDeletePageTarget(selectedPage)}
                onPageRestored={(restored) => {
                  setPages((prev) =>
                    prev.map((p) => (p.id === restored.id ? restored : p))
                  );
                  setDirtyPageIds((prev) => {
                    const next = new Set(prev);
                    next.delete(restored.id);
                    return next;
                  });
                  showToast(`Restored "${restored.title}" from history`);
                }}
                onSelectPageByType={(pt) => {
                  const found = pages.find((x) => x.pageType === pt);
                  if (found) setSelectedTab(found.id);
                }}
              />
            ) : selectedPage ? (
              <div className="bg-white rounded-2xl border border-[#E5E8DA] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E8DA] pb-4">
                  <div>
                    <div className="text-[11px] font-bold uppercase text-[#598303]">
                      Template: {selectedPage.pageType}
                    </div>
                    <h2 className="text-lg font-extrabold text-[#252D02]">
                      {selectedPage.title}
                    </h2>
                  </div>
                  {!isReviewer && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDeletePageTarget(selectedPage)}
                        className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Delete chapter page"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSavePage}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#8AC900] hover:bg-[#699A05] hover:text-white text-[#252D02] text-xs font-bold cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>{saving ? "Saving..." : "Save Chapter"}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Page Meta & Colour Palette Mode */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#FAFAF0] border border-[#E5E8DA]">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#535862] mb-1">
                      Chapter Title
                    </label>
                    <input
                      type="text"
                      value={selectedPage.title}
                      onChange={(e) =>
                        updateSelectedPage({ title: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#535862] mb-1">
                      Colour Rule (PSA vs Sector vs Sub-Sector)
                    </label>
                    <select
                      value={selectedPage.paletteMode}
                      onChange={(e) =>
                        updateSelectedPage({
                          paletteMode: e.target.value as CmsChapterPage["paletteMode"],
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] text-xs bg-white"
                    >
                      <option value="GLOBAL_PSA">GLOBAL_PSA (PSA Green)</option>
                      <option value="SECTOR">SECTOR ({report.sector?.shortCode})</option>
                      <option value="SUB_SECTOR">SUB_SECTOR (DEF / FES / POL)</option>
                    </select>
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    {selectedPage.paletteMode === "SUB_SECTOR" && (
                      <select
                        value={selectedPage.subSectorCode || ""}
                        onChange={(e) =>
                          updateSelectedPage({ subSectorCode: e.target.value })
                        }
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] text-xs bg-white"
                      >
                        <option value="">Select sub-sector</option>
                        {(report.sector?.subSectors || []).map((sub) => (
                          <option key={sub.code} value={sub.code}>
                            {sub.name} ({sub.code})
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedPage({ isVisible: !selectedPage.isVisible })
                      }
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                        selectedPage.isVisible
                          ? "bg-white border-[#B2DB79] text-[#416102]"
                          : "bg-amber-50 border-amber-200 text-amber-800"
                      }`}
                    >
                      {selectedPage.isVisible ? (
                        <>
                          <Eye className="w-3.5 h-3.5" /> Visible
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" /> Hidden
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Structured Template Form */}
                <TemplateEditor
                  pageType={selectedPage.pageType}
                  content={selectedPage.content || {}}
                  onChange={(nextContent) =>
                    updateSelectedPage({ content: nextContent })
                  }
                />

                {/* Footnotes & Sources */}
                <FootnotesSourcesEditor
                  footnotes={selectedPage.footnotes || []}
                  onChange={(nextFootnotes: CmsFootnote[]) =>
                    updateSelectedPage({ footnotes: nextFootnotes })
                  }
                />
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Add Page Modal */}
      {showAddPage && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddPage}
            className="bg-white rounded-2xl border border-[#E5E8DA] max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-lg font-extrabold text-[#252D02]">
              Add One-Off or Template Page
            </h3>
            <div>
              <label className="block text-xs font-bold uppercase text-[#535862] mb-1">
                Template Type
              </label>
              <select
                value={newPageType}
                onChange={(e) => setNewPageType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm bg-white"
              >
                {report?.sector?.code === "local-government" && (
                  <option value="custom_page">
                    Custom Visual Page (Blank + Sections)
                  </option>
                )}
                <option value="one_off_page">One-Off Page (Custom Sector Feature)</option>
                <option value="cross_sector_analysis">Cross-Sector Analysis (Public Safety)</option>
                <option value="industry_overview">Additional Industry Overview</option>
                <option value="industry_profile">Additional Industry Profile</option>
                <option value="workforce_insights_detail">Supporting Details Page</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-[#535862] mb-1">
                Page Title
              </label>
              <input
                type="text"
                required
                value={newPageTitle}
                onChange={(e) => setNewPageTitle(e.target.value)}
                placeholder="e.g. Community Corrections Introduction"
                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddPage(false)}
                className="px-4 py-2 rounded-full border border-[#E5E8DA] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
              >
                Add Page
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletePageTarget)}
        variant="danger"
        loading={deletingPage}
        title="Remove Chapter Page?"
        message={
          deletePageTarget
            ? `Permanently delete "${deletePageTarget.title}" (${deletePageTarget.pageType}) from this report?`
            : ""
        }
        confirmLabel="Remove Page"
        onCancel={() => setDeletePageTarget(null)}
        onConfirm={handleConfirmDeletePage}
      />
    </AdminShell>
  );
}
