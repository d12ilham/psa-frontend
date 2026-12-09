"use client";

import React, { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { ConfirmModal, ToastBanner } from "@/components/admin/AdminUiHelpers";
import {
  FriendlyImagePicker,
  FriendlyPdfPicker,
} from "@/components/admin/LgVisualPickers";
import TemplateEditor from "@/components/admin/TemplateEditors";
import LgVisualPageEditor from "@/components/admin/LgVisualPageEditor";
import CsVisualPageEditor from "@/components/admin/CsVisualPageEditor";
import LgNavMenuEditor from "@/components/admin/LgNavMenuEditor";
import FootnotesSourcesEditor from "@/components/admin/FootnotesSourcesEditor";
import { CmsBlockThemeProvider } from "@/components/cms/CmsBlockThemeContext";
import { resolveCmsBlockPalette } from "@/lib/cmsBlockTheme";
import {
  LgAddSectionModal,
  LgCustomSectionForm,
} from "@/components/admin/LgCustomSectionEditor";
import {
  getCustomSections,
  type LgCustomSection,
} from "@/lib/lgCustomBlocks";
import {
  createChapterPage,
  createReportPreviewToken,
  deleteChapterPage,
  deleteSavedTemplate,
  duplicateChapterPage,
  getAdminReport,
  getCmsUser,
  getPublicSiteSettings,
  getSavedTemplates,
  reorderChapterPages,
  updateAdminReport,
  updateChapterPage,
  type CmsChapterPage,
  type CmsFootnote,
  type CmsReport,
  type CmsSavedTemplate,
  type CmsSiteSettings,
} from "@/lib/cmsApi";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Menu,
  Plus,
  Save,
  Search,
  Settings,
  Share2,
  Trash2,
  ExternalLink,
  X,
} from "lucide-react";

const LG_GROUP_ORDER = [
  "Front Matter",
  "Industry & States",
  "Workforce Insights",
  "Workforce Strategies",
  "Forward & Downloads",
  "Custom Pages",
] as const;

const CS_GROUP_ORDER = [
  "Front Matter",
  "Industry & Data",
  "Workforce Insights",
  "Workforce Strategies",
  "Forward & Downloads",
  "Custom Pages",
] as const;

function getCsChapterGroup(p: CmsChapterPage): (typeof CS_GROUP_ORDER)[number] {
  const tpl =
    typeof p.content?.csTemplate === "string" ? p.content.csTemplate : "";
  if (
    [
      "transition",
      "introduction",
      "about",
      "methodology",
      "executive_summary",
      "drivers_of_change",
    ].includes(p.pageType)
  ) {
    return "Front Matter";
  }
  if (
    [
      "industry_overview",
      "industry_profile",
      "industry_profile_community",
      "industry_profile_presentation",
      "state_territory",
    ].includes(p.pageType) ||
    ["data_story", "industry_profile_presentation", "state_territory"].includes(
      tpl
    )
  ) {
    return "Industry & Data";
  }
  if (
    p.pageType.startsWith("workforce_insights") ||
    tpl === "insight_detail" ||
    tpl === "workforce_insights_intro" ||
    tpl === "workforce_insights_overview"
  ) {
    return "Workforce Insights";
  }
  if (
    p.pageType.startsWith("workforce_strategies") ||
    p.pageType.startsWith("update_2024") ||
    p.pageType.startsWith("update_2025") ||
    ["existing_strategies", "federal_initiatives"].includes(p.pageType) ||
    [
      "workforce_strategies",
      "strategy_update_hub",
      "strategy_project_detail",
      "existing_strategies",
      "federal_initiatives",
    ].includes(tpl)
  ) {
    return "Workforce Strategies";
  }
  if (
    ["looking_forward", "downloads"].includes(p.pageType) ||
    ["looking_forward", "downloads"].includes(tpl)
  ) {
    return "Forward & Downloads";
  }
  return "Custom Pages";
}

function getLgChapterGroup(p: CmsChapterPage): (typeof LG_GROUP_ORDER)[number] {
  const tpl =
    typeof p.content?.lgTemplate === "string" ? p.content.lgTemplate : "";
  if (
    [
      "transition",
      "introduction",
      "about",
      "methodology",
      "executive_summary",
      "drivers_of_change",
    ].includes(p.pageType)
  ) {
    return "Front Matter";
  }
  if (
    ["industry_overview", "state_territory", "industry_profile"].includes(
      p.pageType
    ) ||
    ["industry_overview", "state_territory", "industry_profile"].includes(tpl)
  ) {
    return "Industry & States";
  }
  if (
    p.pageType === "workforce_insights" ||
    p.pageType.startsWith("theme1_") ||
    p.pageType.startsWith("theme2_") ||
    tpl === "insight_detail"
  ) {
    return "Workforce Insights";
  }
  if (
    [
      "workforce_strategies",
      "update_2025_strategies",
      "existing_strategies",
      "federal_initiatives",
    ].includes(p.pageType) ||
    [
      "workforce_strategies",
      "update_2025_strategies",
      "existing_strategies",
      "federal_initiatives",
    ].includes(tpl)
  ) {
    return "Workforce Strategies";
  }
  if (
    ["looking_forward", "downloads"].includes(p.pageType) ||
    ["looking_forward", "downloads"].includes(tpl)
  ) {
    return "Forward & Downloads";
  }
  return "Custom Pages";
}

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
  const [chapterSearch, setChapterSearch] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({});
  const [duplicatingPageId, setDuplicatingPageId] = useState<string | null>(
    null
  );
  const [togglingVisibilityId, setTogglingVisibilityId] = useState<
    string | null
  >(null);
  const [legacyAddSectionOpen, setLegacyAddSectionOpen] = useState(false);
  const [openLegacySecId, setOpenLegacySecId] = useState<string | null>(null);
  const [legacySecTab, setLegacySecTab] = useState<"content" | "style">("content");
  const initialTabSetRef = useRef(false);

  // New page modal
  const [showAddPage, setShowAddPage] = useState(false);
  const [addPageTab, setAddPageTab] = useState<"standard" | "saved">("standard");
  const [newPageType, setNewPageType] = useState("custom_page");
  const [newPageTitle, setNewPageTitle] = useState("");
  const [savedPageTemplates, setSavedPageTemplates] = useState<
    CmsSavedTemplate[]
  >([]);
  const [loadingPageTpls, setLoadingPageTpls] = useState(false);
  const [selectedSavedTplId, setSelectedSavedTplId] = useState<string>("");
  const [savedTplSearch, setSavedTplSearch] = useState("");
  const [confirmDeletePageTplId, setConfirmDeletePageTplId] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (!showAddPage) return;
    setLoadingPageTpls(true);
    getSavedTemplates("PAGE")
      .then((list) => {
        setSavedPageTemplates(list);
        if (list.length > 0) {
          setSelectedSavedTplId((prev) =>
            list.some((x) => x.id === prev) ? prev : list[0].id
          );
        }
      })
      .catch(() => {})
      .finally(() => setLoadingPageTpls(false));
  }, [showAddPage]);

  const isReviewer = getCmsUser()?.role === "REVIEWER";

  const load = async () => {
    try {
      const [data, settings] = await Promise.all([
        getAdminReport(id),
        getPublicSiteSettings().catch(() => null),
      ]);
      const loadedPages = data.pages || [];
      setReport(data);
      setPages(loadedPages);
      setNewPageType("custom_page");
      if (!initialTabSetRef.current) {
        initialTabSetRef.current = true;
        if (
          (data.sector?.code === "local-government" ||
            data.sector?.code === "correctional-services") &&
          loadedPages.length > 0
        ) {
          const introPage =
            loadedPages.find((p) => p.pageType === "introduction") ||
            loadedPages[0];
          if (introPage) {
            setSelectedTab(introPage.id);
          }
        }
      }
      setDirtyPageIds(new Set());
      setSettingsDirty(false);
      if (settings) setSiteSettings(settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load report");
    }
  };

  useEffect(() => {
    initialTabSetRef.current = false;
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
  const isModularCustomPage = Boolean(
    selectedPage &&
      (selectedPage.pageType === "custom_page" ||
        selectedPage.pageType.startsWith("custom_page_") ||
        selectedPage.content?.renderMode === "modular_blocks" ||
        selectedPage.content?.lgTemplate === "custom_page")
  );
  const isCsVisualEditable = Boolean(
    selectedPage &&
      report?.sector?.code === "correctional-services" &&
      (selectedPage.pageType === "transition" ||
        selectedPage.content?.renderMode === "cs_static_template" ||
        isModularCustomPage)
  );
  const isLgVisualEditable = Boolean(
    selectedPage &&
      !isCsVisualEditable &&
      ((report?.sector?.code === "local-government" &&
        (selectedPage.pageType === "transition" ||
          selectedPage.content?.renderMode === "lg_static_template")) ||
        isModularCustomPage)
  );
  const isVisualEditable = isLgVisualEditable || isCsVisualEditable;
  const legacyBlockPalette = useMemo(
    () =>
      resolveCmsBlockPalette({
        sectorCode: report?.sector?.code,
        sectorName: report?.sector?.name,
        sector: report?.sector,
        paletteMode: selectedPage?.paletteMode,
        subSectorCode: selectedPage?.subSectorCode,
      }),
    [
      report?.sector,
      selectedPage?.paletteMode,
      selectedPage?.subSectorCode,
    ]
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
        coverImageUrl: report.coverImageUrl,
        pdfFileUrl: report.pdfFileUrl,
        previousPdfs: report.previousPdfs,
        navMenu: report.navMenu,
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
          coverImageUrl: report.coverImageUrl,
          pdfFileUrl: report.pdfFileUrl,
          previousPdfs: report.previousPdfs,
          navMenu: report.navMenu,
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
      let created: CmsChapterPage;
      if (addPageTab === "saved") {
        const chosen = savedPageTemplates.find(
          (t) => t.id === selectedSavedTplId
        );
        if (!chosen) {
          showToast("Select a saved page template first", "error");
          return;
        }
        const rawPayload = (chosen.payload || {}) as Record<string, unknown>;
        const rawType =
          typeof rawPayload.pageType === "string"
            ? rawPayload.pageType
            : "custom_page";
        const paletteMode =
          rawPayload.paletteMode === "GLOBAL_PSA" ||
          rawPayload.paletteMode === "SUB_SECTOR"
            ? rawPayload.paletteMode
            : "SECTOR";
        const clonedContent =
          rawPayload.content && typeof rawPayload.content === "object"
            ? (JSON.parse(JSON.stringify(rawPayload.content)) as Record<
                string,
                unknown
              >)
            : undefined;
        const clonedFootnotes = Array.isArray(rawPayload.footnotes)
          ? (JSON.parse(
              JSON.stringify(rawPayload.footnotes)
            ) as CmsFootnote[])
          : undefined;
        created = await createChapterPage(report.id, {
          pageType: rawType,
          title: newPageTitle.trim() || chosen.name,
          paletteMode,
          content: clonedContent,
          footnotes: clonedFootnotes,
        });
      } else {
        created = await createChapterPage(report.id, {
          pageType: newPageType,
          title: newPageTitle || "New Custom Page",
          paletteMode: "SECTOR",
        });
      }
      setPages((prev) => [...prev, created]);
      setSelectedTab(created.id);
      setShowAddPage(false);
      setNewPageTitle("");
      setAddPageTab("standard");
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

  const handleToggleChapterVisibility = async (p: CmsChapterPage) => {
    if (isReviewer || togglingVisibilityId) return;
    setTogglingVisibilityId(p.id);
    try {
      const updated = await updateChapterPage(p.id, {
        isVisible: !p.isVisible,
      });
      setPages((prev) =>
        prev.map((x) => (x.id === updated.id ? { ...x, isVisible: updated.isVisible } : x))
      );
      showToast(
        updated.isVisible
          ? `"${p.title}" is now visible in the report`
          : `"${p.title}" hidden from navigation`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update visibility",
        "error"
      );
    } finally {
      setTogglingVisibilityId(null);
    }
  };

  const handleDuplicateChapter = async (p: CmsChapterPage) => {
    if (isReviewer || duplicatingPageId) return;
    setDuplicatingPageId(p.id);
    try {
      const created = await duplicateChapterPage(p.id);
      setPages((prev) => {
        const idx = prev.findIndex((x) => x.id === p.id);
        if (idx === -1) return [...prev, created];
        const next = [
          ...prev.slice(0, idx + 1).map((item) => item),
          created,
          ...prev.slice(idx + 1).map((item) => ({
            ...item,
            sortOrder: item.sortOrder + 1,
          })),
        ];
        return next;
      });
      setSelectedTab(created.id);
      showToast(`Duplicated "${p.title}"`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to duplicate chapter",
        "error"
      );
    } finally {
      setDuplicatingPageId(null);
    }
  };

  const readinessChecks = useMemo(() => {
    if (!report) return [];
    const yrStr = String(report.year);
    const prevYrStr = String(report.year - 1);

    const hasFullPdf = Boolean(report.pdfFileUrl?.trim());
    const metaMatchesYear =
      report.title.includes(yrStr) && report.slug.includes(yrStr);

    const downloadsPage = pages.find(
      (p) =>
        p.pageType === "downloads" || p.content?.lgTemplate === "downloads"
    );
    const downloadsFullReport = (downloadsPage?.content?.fullReport ||
      {}) as Record<string, unknown>;
    const downloadsPdfUrl =
      typeof downloadsFullReport.url === "string"
        ? downloadsFullReport.url.trim()
        : "";
    const downloadsPdfOk = !downloadsPage
      ? true
      : Boolean(
          (downloadsPdfUrl &&
            downloadsPdfUrl !== "#" &&
            !downloadsPdfUrl.includes(prevYrStr)) ||
            (!downloadsPdfUrl && hasFullPdf)
        );

    const keyYearPageTypes = new Set([
      "transition",
      "introduction",
      "executive_summary",
      "workforce_strategies",
      "looking_forward",
    ]);
    const staleYearPages = pages.filter((p) => {
      if (!keyYearPageTypes.has(p.pageType)) return false;
      const texts = [
        p.title,
        typeof p.content?.title === "string" ? p.content.title : "",
        typeof p.content?.heroTitle === "string" ? p.content.heroTitle : "",
        typeof p.content?.titleLine1 === "string" ? p.content.titleLine1 : "",
      ];
      return texts.some((t) => t.includes(prevYrStr));
    });

    const emptyCustomPages = pages.filter((p) => {
      const list = Array.isArray(p.content?.customSections)
        ? (p.content.customSections as Array<{ elements?: unknown[] }>)
        : [];
      return list.some(
        (cs) => !Array.isArray(cs.elements) || cs.elements.length === 0
      );
    });

    return [
      {
        id: "full-pdf",
        ok: hasFullPdf,
        label: hasFullPdf
          ? "Full report PDF uploaded / linked"
          : `No ${report.year} Full Report PDF attached yet`,
        detail: hasFullPdf
          ? report.pdfFileUrl
          : "Upload or paste the PDF URL below before publishing.",
        actionLabel: hasFullPdf ? undefined : "Upload PDF",
        onFix: () =>
          document
            .getElementById("settings-full-pdf")
            ?.scrollIntoView({ behavior: "smooth", block: "center" }),
      },
      {
        id: "year-meta",
        ok: metaMatchesYear,
        label: metaMatchesYear
          ? `Report Title & URL Slug match ${report.year}`
          : `Report Title or Slug does not mention ${report.year}`,
        detail: metaMatchesYear
          ? `${report.title} (/reports/${report.slug})`
          : "Verify the title and URL slug for this year's edition.",
        actionLabel: metaMatchesYear ? undefined : "Review Title",
        onFix: () =>
          document
            .getElementById("settings-report-title")
            ?.focus(),
      },
      {
        id: "downloads-pdf",
        ok: downloadsPdfOk,
        label: downloadsPdfOk
          ? "Downloads page PDF link is ready"
          : `Downloads page full report URL needs ${report.year} update`,
        detail: downloadsPage
          ? downloadsPdfUrl || "Falls back to Current Year Full PDF above"
          : "No Downloads page found.",
        actionLabel:
          !downloadsPdfOk && downloadsPage ? "Open Downloads Page" : undefined,
        onFix: downloadsPage
          ? () => setSelectedTab(downloadsPage.id)
          : undefined,
      },
      {
        id: "stale-year",
        ok: staleYearPages.length === 0,
        label:
          staleYearPages.length === 0
            ? `No leftover ${prevYrStr} titles in main chapters`
            : `${staleYearPages.length} chapter title(s) still mention ${prevYrStr}`,
        detail:
          staleYearPages.length === 0
            ? `Key headings checked (excluding Update on ${prevYrStr} Strategies).`
            : staleYearPages.map((p) => p.title).join(", "),
        actionLabel:
          staleYearPages.length > 0
            ? `Fix "${staleYearPages[0].title.slice(0, 22)}"`
            : undefined,
        onFix:
          staleYearPages.length > 0
            ? () => setSelectedTab(staleYearPages[0].id)
            : undefined,
      },
      {
        id: "empty-custom",
        ok: emptyCustomPages.length === 0,
        label:
          emptyCustomPages.length === 0
            ? "No empty blank custom sections"
            : `${emptyCustomPages.length} chapter(s) contain an empty custom section`,
        detail:
          emptyCustomPages.length === 0
            ? "All custom sections contain content or elements."
            : emptyCustomPages.map((p) => p.title).join(", "),
        actionLabel:
          emptyCustomPages.length > 0
            ? `Open "${emptyCustomPages[0].title.slice(0, 22)}"`
            : undefined,
        onFix:
          emptyCustomPages.length > 0
            ? () => setSelectedTab(emptyCustomPages[0].id)
            : undefined,
      },
    ];
  }, [report, pages]);

  const groupedLgPages = useMemo(() => {
    const map = new Map<string, CmsChapterPage[]>();
    LG_GROUP_ORDER.forEach((g) => map.set(g, []));
    pages.forEach((p) => {
      const grp = getLgChapterGroup(p);
      map.get(grp)?.push(p);
    });
    return LG_GROUP_ORDER.map((label) => ({
      label,
      items: map.get(label) || [],
    })).filter((g) => g.items.length > 0);
  }, [pages]);

  const groupedCsPages = useMemo(() => {
    const map = new Map<string, CmsChapterPage[]>();
    CS_GROUP_ORDER.forEach((g) => map.set(g, []));
    pages.forEach((p) => {
      const grp = getCsChapterGroup(p);
      map.get(grp)?.push(p);
    });
    return CS_GROUP_ORDER.map((label) => ({
      label,
      items: map.get(label) || [],
    })).filter((g) => g.items.length > 0);
  }, [pages]);

  const filteredPages = useMemo(() => {
    const q = chapterSearch.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.pageType.toLowerCase().includes(q)
    );
  }, [pages, chapterSearch]);

  return (
    <AdminShell
      defaultSidebarOpen={false}
      fullWidth={isVisualEditable}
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
          {!(sidebarCollapsed && isVisualEditable) && (
            <div className="lg:col-span-4 xl:col-span-3 space-y-3 lg:sticky lg:top-24 lg:self-start">
              <button
                type="button"
                onClick={() => setSelectedTab("settings")}
                className={`w-full flex items-center gap-2.5 px-3.5 py-3 rounded-xl border text-left text-sm font-bold cursor-pointer ${
                  selectedTab === "settings"
                    ? "bg-[#252D02] text-white border-[#252D02]"
                    : "bg-white text-[#252D02] border-[#E5E8DA] hover:bg-[#F7F8F0]"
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

              <button
                type="button"
                onClick={() => setSelectedTab("navigation")}
                className={`w-full flex items-center gap-2.5 px-3.5 py-3 rounded-xl border text-left text-sm font-bold cursor-pointer ${
                  selectedTab === "navigation"
                    ? "bg-[#252D02] text-white border-[#252D02]"
                    : "bg-white text-[#252D02] border-[#E5E8DA] hover:bg-[#F7F8F0]"
                }`}
              >
                <Menu className="w-4 h-4" />
                <span>Navigation Menu</span>
                {settingsDirty && (
                  <span
                    className="w-2 h-2 rounded-full bg-amber-500 ml-auto"
                    title="Unsaved navigation changes"
                  />
                )}
              </button>

              <div className="bg-white rounded-xl border border-[#E5E8DA] p-3 space-y-2">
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

                {/* Chapter Search Filter */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#98A2B3] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={chapterSearch}
                    onChange={(e) => setChapterSearch(e.target.value)}
                    placeholder="Filter chapters..."
                    className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-[#E5E8DA] bg-[#F7F8F0] text-xs text-[#252D02] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8AC900]"
                  />
                  {chapterSearch && (
                    <button
                      type="button"
                      onClick={() => setChapterSearch("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#98A2B3] hover:text-[#252D02] cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1 max-h-[calc(100vh-17rem)] overflow-y-auto pr-1">
                  {(() => {
                    const renderChapterRow = (p: CmsChapterPage) => {
                      const globalIdx = pages.findIndex((x) => x.id === p.id);
                      return (
                        <div
                          key={p.id}
                          draggable={!isReviewer && !chapterSearch}
                          onDragStart={(e) => {
                            if (isReviewer || chapterSearch) return;
                            setDragChapterIdx(globalIdx);
                            e.dataTransfer.effectAllowed = "move";
                          }}
                          onDragOver={(e) => {
                            if (
                              isReviewer ||
                              dragChapterIdx === null ||
                              chapterSearch
                            )
                              return;
                            e.preventDefault();
                            if (dropChapterIdx !== globalIdx) {
                              setDropChapterIdx(globalIdx);
                            }
                          }}
                          onDrop={(e) => {
                            if (
                              isReviewer ||
                              dragChapterIdx === null ||
                              chapterSearch
                            )
                              return;
                            e.preventDefault();
                            reorderChapters(dragChapterIdx, globalIdx);
                            setDragChapterIdx(null);
                            setDropChapterIdx(null);
                          }}
                          onDragEnd={() => {
                            setDragChapterIdx(null);
                            setDropChapterIdx(null);
                          }}
                          title={`${p.title} (${p.pageType} · ${p.paletteMode})`}
                          className={`group flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs border transition-colors ${
                            dropChapterIdx === globalIdx &&
                            dragChapterIdx !== globalIdx
                              ? "border-[#046D2A] ring-2 ring-[#8AC900] bg-[#F0F5DF]"
                              : selectedTab === p.id
                                ? "bg-[#F0F5DF] border-[#8AC900] font-bold text-[#252D02]"
                                : "bg-white border-transparent hover:bg-[#F7F8F0] text-[#535862]"
                          } ${!p.isVisible ? "opacity-65" : ""}`}
                        >
                          {!isReviewer && !chapterSearch && (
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
                            className="flex-1 text-left truncate cursor-pointer min-w-0"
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
                            {chapterSearch.trim() !== "" && (
                              <div className="text-[10px] opacity-75 truncate">
                                {p.pageType} · {p.paletteMode}
                              </div>
                            )}
                          </button>

                          <div className="flex items-center gap-0.5 shrink-0">
                            {!isReviewer && (
                              <>
                                <button
                                  type="button"
                                  disabled={togglingVisibilityId === p.id}
                                  onClick={() => handleToggleChapterVisibility(p)}
                                  className={`p-1 rounded hover:bg-white cursor-pointer transition-opacity ${
                                    p.isVisible
                                      ? "opacity-0 group-hover:opacity-100 focus:opacity-100 text-[#535862]"
                                      : "opacity-100 text-amber-600"
                                  }`}
                                  title={
                                    p.isVisible
                                      ? "Hide from navigation"
                                      : "Hidden — click to show"
                                  }
                                >
                                  {p.isVisible ? (
                                    <Eye className="w-3 h-3" />
                                  ) : (
                                    <EyeOff className="w-3 h-3" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={duplicatingPageId === p.id}
                                  onClick={() => handleDuplicateChapter(p)}
                                  className="p-1 rounded hover:bg-white text-[#535862] hover:text-[#046D2A] opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer disabled:opacity-30"
                                  title="Duplicate page"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                                {!chapterSearch.trim() && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleMovePage(globalIdx, -1)}
                                      disabled={globalIdx <= 0}
                                      className="p-0.5 opacity-0 group-hover:opacity-75 hover:!opacity-100 disabled:opacity-20 cursor-pointer"
                                      title="Move up"
                                    >
                                      <ArrowUp className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleMovePage(globalIdx, 1)}
                                      disabled={globalIdx >= pages.length - 1}
                                      className="p-0.5 opacity-0 group-hover:opacity-75 hover:!opacity-100 disabled:opacity-20 cursor-pointer"
                                      title="Move down"
                                    >
                                      <ArrowDown className="w-3 h-3" />
                                    </button>
                                  </>
                                )}
                              </>
                            )}
                            {isReviewer && !p.isVisible && (
                              <EyeOff className="w-3 h-3 text-amber-600" />
                            )}
                          </div>
                        </div>
                      );
                    };

                    const isGroupedSector =
                      report.sector?.code === "local-government" ||
                      report.sector?.code === "correctional-services";
                    if (chapterSearch.trim() !== "" || !isGroupedSector) {
                      return filteredPages.length === 0 ? (
                        <p className="text-[11px] text-[#535862] text-center py-4">
                          No chapters match &ldquo;{chapterSearch}&rdquo;.
                        </p>
                      ) : (
                        filteredPages.map((p) => renderChapterRow(p))
                      );
                    }

                    const activeGroups =
                      report.sector?.code === "correctional-services"
                        ? groupedCsPages
                        : groupedLgPages;

                    return activeGroups.map((group) => {
                      const collapsed = Boolean(collapsedGroups[group.label]);
                      return (
                        <div key={group.label} className="pt-1 first:pt-0">
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedGroups((prev) => ({
                                ...prev,
                                [group.label]: !prev[group.label],
                              }))
                            }
                            className="w-full flex items-center justify-between px-2 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wider text-[#535862] hover:bg-[#F7F8F0] cursor-pointer"
                          >
                            <span className="flex items-center gap-1">
                              {collapsed ? (
                                <ChevronRight className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3" />
                              )}
                              <span>{group.label}</span>
                            </span>
                            <span className="px-1.5 py-0.2 rounded-full bg-[#F7F8F0] border border-[#E5E8DA] text-[9px] text-[#535862]">
                              {group.items.length}
                            </span>
                          </button>
                          {!collapsed && (
                            <div className="mt-0.5 space-y-0.5">
                              {group.items.map((p) => renderChapterRow(p))}
                            </div>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* Main Editor Area */}
          <div
            className={
              sidebarCollapsed && isVisualEditable
                ? "lg:col-span-12"
                : "lg:col-span-8 xl:col-span-9"
            }
          >
            {selectedTab === "settings" ? (
              <div className="space-y-5">
                {/* Publish Readiness Checklist */}
                <div className="bg-white rounded-2xl border border-[#E5E8DA] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-extrabold text-[#252D02]">
                        Publish Readiness Checklist
                      </h2>
                      <p className="text-xs text-[#535862]">
                        Quick pre-flight checks before switching Status to{" "}
                        <strong>PUBLISHED</strong>.
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#F0F5DF] border border-[#B2DB79] text-[#416102] text-xs font-bold">
                      {readinessChecks.filter((c) => c.ok).length} /{" "}
                      {readinessChecks.length} Passed
                    </span>
                  </div>
                  <div className="divide-y divide-[#E5E8DA] border border-[#E5E8DA] rounded-xl overflow-hidden">
                    {readinessChecks.map((chk) => (
                      <div
                        key={chk.id}
                        className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-white text-xs"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          {chk.ok ? (
                            <CheckCircle2 className="w-4 h-4 text-[#046D2A] shrink-0 mt-0.5" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-[#252D02]">
                              {chk.label}
                            </div>
                            <div className="text-[11px] text-[#535862] truncate">
                              {chk.detail}
                            </div>
                          </div>
                        </div>
                        {!chk.ok && chk.onFix && chk.actionLabel && (
                          <button
                            type="button"
                            onClick={chk.onFix}
                            className="px-3 py-1 rounded-full border border-[#B2DB79] bg-[#F7F8F0] hover:bg-[#F0F5DF] text-[#416102] text-[11px] font-bold cursor-pointer shrink-0"
                          >
                            {chk.actionLabel}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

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
                        <label
                          htmlFor="settings-report-title"
                          className="block text-[11px] font-bold uppercase text-[#535862] mb-1"
                        >
                          Report Title
                        </label>
                        <input
                          id="settings-report-title"
                          type="text"
                          value={report.title}
                          onChange={(e) =>
                            updateReportSettings({ title: e.target.value })
                          }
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
                            updateReportSettings({
                              year: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                          URL Slug
                        </label>
                        <input
                          type="text"
                          value={report.slug}
                          onChange={(e) =>
                            updateReportSettings({ slug: e.target.value })
                          }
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
                      <div className="flex items-end pb-1.5">
                        <label className="inline-flex items-center gap-2 text-xs font-bold text-[#252D02] cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={Boolean(report.isFeatured)}
                            onChange={(e) =>
                              updateReportSettings({
                                isFeatured: e.target.checked,
                              })
                            }
                            className="w-4 h-4 accent-[#046D2A] rounded"
                          />
                          <span>Featured Report on Hub</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                        Short Description (Shown on Reports Hub Card)
                      </label>
                      <textarea
                        rows={2}
                        value={report.shortDescription || ""}
                        onChange={(e) =>
                          updateReportSettings({
                            shortDescription: e.target.value,
                          })
                        }
                        placeholder="Brief summary for the /reports archive card..."
                        className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0]">
                        <FriendlyImagePicker
                          label="Report Cover Image (Archive Card)"
                          value={report.coverImageUrl || ""}
                          advancedMode={false}
                          onChange={(v) =>
                            updateReportSettings({ coverImageUrl: v })
                          }
                        />
                      </div>
                      <div
                        id="settings-full-pdf"
                        className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0]"
                      >
                        <FriendlyPdfPicker
                          label={`Current Year (${report.year}) Full Report PDF`}
                          value={report.pdfFileUrl || ""}
                          disabled={isReviewer}
                          onChange={(v) =>
                            updateReportSettings({ pdfFileUrl: v })
                          }
                        />
                      </div>
                    </div>

                    {/* Previous Reports PDFs */}
                    <div className="space-y-2.5 pt-1">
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
                                {
                                  year: String(report.year - 1),
                                  title: `${report.year - 1} ${report.sector?.name || "Local Government"} Workforce Insights Report`,
                                  url: "",
                                },
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Add Previous PDF
                        </button>
                      </div>
                      {(report.previousPdfs || []).map((pdf, i) => (
                        <div
                          key={i}
                          className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] space-y-2.5"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                            <div className="sm:col-span-3">
                              <input
                                type="text"
                                value={pdf.year}
                                onChange={(e) => {
                                  const next = [...report.previousPdfs];
                                  next[i] = { ...pdf, year: e.target.value };
                                  updateReportSettings({ previousPdfs: next });
                                }}
                                placeholder="Year"
                                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] bg-white text-sm"
                              />
                            </div>
                            <div className="sm:col-span-7">
                              <input
                                type="text"
                                value={pdf.title}
                                onChange={(e) => {
                                  const next = [...report.previousPdfs];
                                  next[i] = { ...pdf, title: e.target.value };
                                  updateReportSettings({ previousPdfs: next });
                                }}
                                placeholder="Report Title"
                                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] bg-white text-sm"
                              />
                            </div>
                            <div className="sm:col-span-2 flex justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  updateReportSettings({
                                    previousPdfs: report.previousPdfs.filter(
                                      (_, idx) => idx !== i
                                    ),
                                  })
                                }
                                className="px-3 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 text-xs font-bold cursor-pointer"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                          <FriendlyPdfPicker
                            label="Previous Report PDF File / Link"
                            value={pdf.url}
                            disabled={isReviewer}
                            onChange={(v) => {
                              const next = [...report.previousPdfs];
                              next[i] = { ...pdf, url: v };
                              updateReportSettings({ previousPdfs: next });
                            }}
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E5E8DA]">
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                          PSA Sector Page URL
                        </label>
                        <input
                          type="text"
                          value={report.psaSectorPageUrl || ""}
                          onChange={(e) =>
                            updateReportSettings({
                              psaSectorPageUrl: e.target.value,
                            })
                          }
                          placeholder="https://publicskillsaustralia.org.au"
                          className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                          Contact Us URL
                        </label>
                        <input
                          type="text"
                          value={report.contactUrl || ""}
                          onChange={(e) =>
                            updateReportSettings({ contactUrl: e.target.value })
                          }
                          placeholder="https://publicskillsaustralia.org.au/contact"
                          className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
                        />
                      </div>
                    </div>
                  </fieldset>
                </div>
              </div>
            ) : selectedTab === "navigation" ? (
              <LgNavMenuEditor
                report={report}
                pages={pages}
                readOnly={isReviewer}
                saving={saving}
                onChangeNavMenu={(nextMenu) =>
                  updateReportSettings({ navMenu: nextMenu })
                }
                onSave={handleSaveSettings}
              />
            ) : selectedPage && isCsVisualEditable ? (
              <CsVisualPageEditor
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

                {/* Universal Custom Modular Sections for Legacy Pages */}
                <CmsBlockThemeProvider palette={legacyBlockPalette}>
                  {(() => {
                    const legacyContent = (selectedPage.content || {}) as Record<
                      string,
                      unknown
                    >;
                    const legacyCustomSections =
                      getCustomSections(legacyContent);
                    const legacyAnchors = [
                      { id: "__top__", label: "Very Top of Page" },
                      { id: "__bottom__", label: "Very Bottom of Page" },
                    ];
                    return (
                      <div className="rounded-xl border border-[#E5E8DA] bg-[#F7F8F0] p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#252D02]">
                              Custom Modular Sections ({legacyCustomSections.length})
                            </h3>
                            <p className="text-[11px] text-[#535862]">
                              Add multi-column sections, interactive charts, KPI stats, cards, or saved templates above or below this page.
                            </p>
                          </div>
                          {!isReviewer && (
                            <button
                              type="button"
                              onClick={() => setLegacyAddSectionOpen(true)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#8AC900] hover:bg-[#699A05] hover:text-white text-[#252D02] text-xs font-bold cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" /> Add Section
                            </button>
                          )}
                        </div>

                        {legacyCustomSections.length > 0 && (
                          <div className="space-y-2">
                            {legacyCustomSections.map((sec: LgCustomSection) => {
                              const isSecOpen = openLegacySecId === sec.id;
                              return (
                                <div
                                  key={sec.id}
                                  className="rounded-xl border border-[#E5E8DA] bg-white overflow-hidden"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setOpenLegacySecId(
                                        isSecOpen ? null : sec.id
                                      )
                                    }
                                    className="w-full px-4 py-2.5 flex items-center justify-between gap-2 bg-white hover:bg-[#F7F8F0] text-left cursor-pointer"
                                  >
                                    <span className="text-xs font-bold text-[#252D02] truncate">
                                      {sec.label}
                                      <span className="ml-2 text-[10px] font-semibold text-[#598303]">
                                        (
                                        {sec.anchorSectionId === "__top__"
                                          ? "Top of Page"
                                          : "Bottom of Page"}
                                        )
                                      </span>
                                    </span>
                                    {isSecOpen ? (
                                      <ChevronDown className="w-4 h-4 text-[#598303] rotate-180 shrink-0" />
                                    ) : (
                                      <ChevronDown className="w-4 h-4 text-[#598303] shrink-0" />
                                    )}
                                  </button>
                                  {isSecOpen && (
                                    <div className="p-4 border-t border-[#E5E8DA] space-y-3">
                                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA]">
                                        <button
                                          type="button"
                                          onClick={() => setLegacySecTab("content")}
                                          className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                                            legacySecTab === "content"
                                              ? "bg-[#046D2A] text-white"
                                              : "bg-white text-[#535862]"
                                          }`}
                                        >
                                          Content
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setLegacySecTab("style")}
                                          className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                                            legacySecTab === "style"
                                              ? "bg-[#046D2A] text-white"
                                              : "bg-white text-[#535862]"
                                          }`}
                                        >
                                          Style
                                        </button>
                                      </div>
                                      <LgCustomSectionForm
                                        section={sec}
                                        existingSections={legacyAnchors}
                                        pages={pages}
                                        advancedMode={false}
                                        editorTab={legacySecTab}
                                        onChange={(nextSec) => {
                                          const nextList =
                                            legacyCustomSections.map((x) =>
                                              x.id === sec.id ? nextSec : x
                                            );
                                          updateSelectedPage({
                                            content: {
                                              ...legacyContent,
                                              customSections: nextList,
                                            },
                                          });
                                        }}
                                        onDelete={() => {
                                          const nextList =
                                            legacyCustomSections.filter(
                                              (x) => x.id !== sec.id
                                            );
                                          const nextContent: Record<
                                            string,
                                            unknown
                                          > = { ...legacyContent };
                                          if (nextList.length === 0) {
                                            delete nextContent.customSections;
                                          } else {
                                            nextContent.customSections = nextList;
                                          }
                                          updateSelectedPage({
                                            content: nextContent,
                                          });
                                          setOpenLegacySecId(null);
                                        }}
                                      />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <LgAddSectionModal
                          open={legacyAddSectionOpen}
                          existingSections={legacyAnchors}
                          initialAnchor="__bottom__"
                          onClose={() => setLegacyAddSectionOpen(false)}
                          onAdd={(sec) => {
                            const nextList = [...legacyCustomSections, sec];
                            updateSelectedPage({
                              content: {
                                ...legacyContent,
                                customSections: nextList,
                              },
                            });
                            setOpenLegacySecId(sec.id);
                          }}
                        />
                      </div>
                    );
                  })()}
                </CmsBlockThemeProvider>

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
            className="bg-white rounded-2xl border border-[#E5E8DA] max-w-lg w-full p-6 space-y-4 max-h-[90vh] flex flex-col"
          >
            <h3 className="text-lg font-extrabold text-[#252D02]">
              Add Chapter or Template Page
            </h3>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F7F8F0] border border-[#E5E8DA]">
              <button
                type="button"
                onClick={() => setAddPageTab("standard")}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                  addPageTab === "standard"
                    ? "bg-[#046D2A] text-white"
                    : "bg-white text-[#535862] hover:text-[#252D02]"
                }`}
              >
                Standard Templates
              </button>
              <button
                type="button"
                onClick={() => setAddPageTab("saved")}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                  addPageTab === "saved"
                    ? "bg-[#046D2A] text-white"
                    : "bg-white text-[#535862] hover:text-[#252D02]"
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Saved Page Templates ({savedPageTemplates.length})</span>
              </button>
            </div>

            {addPageTab === "standard" ? (
              <div>
                <label className="block text-xs font-bold uppercase text-[#535862] mb-1">
                  Template Type
                </label>
                <select
                  value={newPageType}
                  onChange={(e) => setNewPageType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm bg-white"
                >
                  {report?.sector?.code === "local-government" ? (
                    <>
                      <option value="custom_page">
                        Custom Visual Page (Blank + Sections)
                      </option>
                      <option value="theme1_insight_1">
                        Workforce Insight Detail (2-Column Narrative + Shortages)
                      </option>
                      <option value="workforce_strategies">
                        Proposed Workforce Strategies Page
                      </option>
                      <option value="industry_overview">
                        Industry-Sector Overview Page
                      </option>
                      <option value="industry_profile">
                        Industry Profile &amp; Charts Page
                      </option>
                      <option value="state_territory">
                        State &amp; Territory Profile Page
                      </option>
                      <option value="downloads">
                        Downloads &amp; Previous Reports Page
                      </option>
                    </>
                  ) : report?.sector?.code === "correctional-services" ? (
                    <>
                      <option value="custom_page">
                        Custom Visual Page (Modular Sections &amp; Columns)
                      </option>
                      <option value="insight_detail">
                        Workforce Insight Detail Page
                      </option>
                      <option value="data_story">
                        Data Story &amp; Charts Page
                      </option>
                      <option value="workforce_strategies">
                        Proposed Workforce Strategy Page
                      </option>
                      <option value="strategy_project_detail">
                        Strategy Update Project Detail Page
                      </option>
                      <option value="looking_forward">
                        Looking Forward Page
                      </option>
                      <option value="downloads">
                        Downloads &amp; Previous Reports Page
                      </option>
                    </>
                  ) : (
                    <>
                      <option value="custom_page">
                        Custom Visual Page (Modular Sections &amp; Columns)
                      </option>
                      <option value="one_off_page">
                        One-Off Page (Custom Sector Feature)
                      </option>
                      <option value="cross_sector_analysis">
                        Cross-Sector Analysis (Public Safety)
                      </option>
                      <option value="industry_overview">
                        Additional Industry Overview
                      </option>
                      <option value="industry_profile">
                        Additional Industry Profile
                      </option>
                      <option value="workforce_insights_detail">
                        Supporting Details Page
                      </option>
                    </>
                  )}
                </select>
              </div>
            ) : (
              <div className="space-y-2.5 overflow-y-auto max-h-60 pr-1">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#535862] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={savedTplSearch}
                    onChange={(e) => setSavedTplSearch(e.target.value)}
                    placeholder="Search saved page templates..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#E5E8DA] text-xs"
                  />
                </div>
                {loadingPageTpls ? (
                  <p className="text-xs text-[#535862] py-4 text-center">
                    Loading saved page templates...
                  </p>
                ) : savedPageTemplates.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#B2DB79] bg-[#F7F8F0] p-4 text-center text-xs text-[#535862]">
                    No saved page templates yet. Open any chapter page and use{" "}
                    <strong>⋯ More → Save Page as Template</strong>.
                  </div>
                ) : (
                  savedPageTemplates
                    .filter((t) => {
                      const q = savedTplSearch.trim().toLowerCase();
                      return (
                        !q ||
                        t.name.toLowerCase().includes(q) ||
                        t.category.toLowerCase().includes(q)
                      );
                    })
                    .map((tpl) => {
                      const selected = selectedSavedTplId === tpl.id;
                      const confirmDel = confirmDeletePageTplId === tpl.id;
                      return (
                        <div
                          key={tpl.id}
                          onClick={() => {
                            setSelectedSavedTplId(tpl.id);
                            if (!newPageTitle.trim()) setNewPageTitle(tpl.name);
                          }}
                          className={`p-3 rounded-xl border cursor-pointer transition-colors flex items-start justify-between gap-2 ${
                            selected
                              ? "border-[#046D2A] bg-[#F0F5DF]"
                              : "border-[#E5E8DA] bg-white hover:bg-[#F7F8F0]"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-extrabold text-[#252D02]">
                                {tpl.name}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-white border border-[#E5E8DA] text-[10px] font-bold text-[#598303]">
                                {tpl.category}
                              </span>
                            </div>
                            {tpl.description && (
                              <p className="text-[11px] text-[#535862] mt-0.5">
                                {tpl.description}
                              </p>
                            )}
                          </div>
                          <div
                            className="flex items-center gap-1 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {confirmDel ? (
                              <>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await deleteSavedTemplate(tpl.id);
                                    setSavedPageTemplates((prev) =>
                                      prev.filter((x) => x.id !== tpl.id)
                                    );
                                    setConfirmDeletePageTplId(null);
                                  }}
                                  className="px-2 py-1 rounded bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                                >
                                  Delete?
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeletePageTplId(null)}
                                  className="px-2 py-1 rounded border border-[#E5E8DA] bg-white text-[10px] font-bold cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePageTplId(tpl.id)}
                                className="p-1.5 rounded border border-red-200 bg-white hover:bg-red-50 text-red-600 cursor-pointer"
                                title="Delete template"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase text-[#535862] mb-1">
                Page Title
              </label>
              <input
                type="text"
                required
                value={newPageTitle}
                onChange={(e) => setNewPageTitle(e.target.value)}
                placeholder="e.g. Regional Workforce Summary"
                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddPage(false)}
                className="px-4 py-2 rounded-full border border-[#E5E8DA] bg-white text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={addPageTab === "saved" && !selectedSavedTplId}
                className="px-5 py-2 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {addPageTab === "saved"
                  ? "Create Page from Template"
                  : "Add Page"}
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
