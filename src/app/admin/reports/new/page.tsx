"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import {
  FriendlyImagePicker,
  FriendlyPdfPicker,
} from "@/components/admin/LgVisualPickers";
import {
  cloneAdminReport,
  createAdminReport,
  getAdminReports,
  getAdminSectors,
  getCmsUser,
  resolveCmsAssetUrl,
  type CmsReport,
  type CmsSector,
} from "@/lib/cmsApi";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CopyPlus,
  FileText,
  Sparkles,
} from "lucide-react";

type WizardStep = 1 | 2 | 3;

export default function NewReportWizardPage() {
  const router = useRouter();
  const isReviewer = getCmsUser()?.role === "REVIEWER";

  const [step, setStep] = useState<WizardStep>(1);
  const [loading, setLoading] = useState(true);
  const [sectors, setSectors] = useState<CmsSector[]>([]);
  const [reports, setReports] = useState<CmsReport[]>([]);
  const [mode, setMode] = useState<"clone" | "template">("clone");

  const [sectorId, setSectorId] = useState("");
  const [sourceReportId, setSourceReportId] = useState("");
  const [year, setYear] = useState<number>(2027);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [titleManuallyEdited, setTitleManuallyEdited] = useState(false);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [shortDescription, setShortDescription] = useState("");
  const [pdfFileUrl, setPdfFileUrl] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getAdminSectors(), getAdminReports()])
      .then(([secs, reps]) => {
        setSectors(secs);
        setReports(reps);

        const lgSector =
          secs.find((s) => s.code === "local-government") || secs[0];
        if (lgSector) {
          setSectorId(lgSector.id);
          setShortDescription(lgSector.subtitle || "");
          setCoverImageUrl(lgSector.defaultCoverImage || "");
        }

        const lgReports = reps
          .filter((r) => r.sector?.code === "local-government")
          .sort((a, b) => b.year - a.year);
        const preferredSource = lgReports[0] || reps[0];

        if (preferredSource) {
          const nextY = preferredSource.year + 1;
          setMode("clone");
          setSourceReportId(preferredSource.id);
          setYear(nextY);
          const secName = preferredSource.sector?.name || "Local Government";
          const secSlug = preferredSource.sector?.slug || "local-government";
          setTitle(`${nextY} ${secName} Workforce Insights Report`);
          setSlug(`${secSlug}-wir-${nextY}`);
          setCoverImageUrl(
            preferredSource.coverImageUrl ||
              preferredSource.sector?.defaultCoverImage ||
              ""
          );
        } else if (lgSector) {
          setMode("template");
          setYear(2027);
          setTitle(`2027 ${lgSector.name} Workforce Insights Report`);
          setSlug(`${lgSector.slug}-wir-2027`);
        }
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load setup data")
      )
      .finally(() => setLoading(false));
  }, []);

  const selectedSource = reports.find((r) => r.id === sourceReportId) || null;
  const selectedSector = sectors.find((s) => s.id === sectorId) || null;

  const syncTitleAndSlug = (
    secName: string,
    secSlug: string,
    nextYear: number,
    force = false
  ) => {
    if (force || !titleManuallyEdited) {
      setTitle(`${nextYear} ${secName} Workforce Insights Report`);
    }
    if (force || !slugManuallyEdited) {
      setSlug(`${secSlug}-wir-${nextYear}`);
    }
  };

  const handleModeChange = (nextMode: "clone" | "template") => {
    setMode(nextMode);
    if (nextMode === "clone" && selectedSource) {
      const nextY = selectedSource.year + 1;
      setYear(nextY);
      setTitleManuallyEdited(false);
      setSlugManuallyEdited(false);
      syncTitleAndSlug(
        selectedSource.sector?.name || "Local Government",
        selectedSource.sector?.slug || "local-government",
        nextY,
        true
      );
      if (selectedSource.coverImageUrl) {
        setCoverImageUrl(selectedSource.coverImageUrl);
      }
    } else if (nextMode === "template" && selectedSector) {
      setTitleManuallyEdited(false);
      setSlugManuallyEdited(false);
      syncTitleAndSlug(selectedSector.name, selectedSector.slug, year, true);
      setShortDescription(selectedSector.subtitle || "");
      setCoverImageUrl(selectedSector.defaultCoverImage || "");
    }
  };

  const handleYearChange = (nextYear: number) => {
    setYear(nextYear);
    if (mode === "clone" && selectedSource) {
      syncTitleAndSlug(
        selectedSource.sector?.name || "Local Government",
        selectedSource.sector?.slug || "local-government",
        nextYear
      );
    } else if (mode === "template" && selectedSector) {
      syncTitleAndSlug(selectedSector.name, selectedSector.slug, nextYear);
    }
  };

  const handleCreate = async () => {
    if (isReviewer || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      let created: CmsReport;
      if (mode === "clone") {
        if (!sourceReportId) throw new Error("Select a source report to clone");
        created = await cloneAdminReport(sourceReportId, {
          targetYear: year,
          title: title.trim() || undefined,
          slug: slug.trim() || undefined,
          pdfFileUrl: pdfFileUrl.trim() || undefined,
          coverImageUrl: coverImageUrl.trim() || undefined,
          status,
        });
      } else {
        if (!sectorId) throw new Error("Select a sector");
        created = await createAdminReport({
          sectorId,
          year,
          title: title.trim(),
          slug: slug.trim() || undefined,
          shortDescription,
          coverImageUrl: coverImageUrl.trim() || undefined,
          pdfFileUrl: pdfFileUrl.trim() || undefined,
          status,
          scaffoldTemplates: true,
        });
      }
      router.push(`/admin/reports/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create report");
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels: Array<{ num: WizardStep; title: string }> = [
    { num: 1, title: "Start From" },
    { num: 2, title: "Details, PDF & Cover" },
    { num: 3, title: "Review & Create" },
  ];

  const displaySectorName =
    mode === "clone"
      ? selectedSource?.sector?.name || "Local Government"
      : selectedSector?.name || "Local Government";

  return (
    <AdminShell
      title="Create Future-Year Report"
      subtitle="Step-by-step setup for a new annual edition — clone the 2026 Local Government report (recommended) or start from clean templates."
      actions={
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-xs font-bold text-[#252D02] no-underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Reports</span>
        </Link>
      }
    >
      <div className="max-w-3xl bg-white rounded-2xl border border-[#E5E8DA] p-6 sm:p-8 space-y-6">
        {isReviewer && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
            You are signed in with a <strong>Reviewer</strong> account. Creating
            new reports requires an Editor or Super Admin role.
          </div>
        )}

        {/* Step Indicator */}
        <div className="grid grid-cols-3 gap-2 pb-4 border-b border-[#E5E8DA]">
          {stepLabels.map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                disabled={s.num > step}
                onClick={() => s.num < step && setStep(s.num)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-colors ${
                  active
                    ? "bg-[#F0F5DF] border-[#8AC900] text-[#252D02]"
                    : done
                      ? "bg-white border-[#B2DB79] text-[#416102] hover:bg-[#F7F8F0] cursor-pointer"
                      : "bg-[#F7F8F0] border-[#E5E8DA] text-[#98A2B3] cursor-default"
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${
                    active
                      ? "bg-[#046D2A] text-white"
                      : done
                        ? "bg-[#8AC900] text-[#252D02]"
                        : "bg-white border border-[#E5E8DA] text-[#98A2B3]"
                  }`}
                >
                  {done ? "✓" : s.num}
                </span>
                <span className="text-xs font-bold truncate">{s.title}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-semibold">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-[#535862]">
            Loading existing reports and templates...
          </div>
        ) : step === 1 ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={reports.length === 0}
                onClick={() => handleModeChange("clone")}
                className={`p-4 rounded-xl border text-left cursor-pointer transition-colors disabled:opacity-50 ${
                  mode === "clone"
                    ? "border-[#046D2A] ring-1 ring-[#046D2A] bg-[#F0F5DF]"
                    : "border-[#E5E8DA] bg-white hover:bg-[#F7F8F0]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-extrabold text-sm text-[#252D02]">
                    <CopyPlus className="w-4 h-4 text-[#046D2A]" />
                    <span>Clone Existing Report</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#046D2A] text-white text-[10px] font-bold">
                    Recommended
                  </span>
                </div>
                <p className="text-xs text-[#535862] mt-1.5 leading-relaxed">
                  Copies all chapters, custom sections, charts, and layout from
                  your prior year report, updates year labels, and archives the
                  prior PDF automatically.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleModeChange("template")}
                className={`p-4 rounded-xl border text-left cursor-pointer transition-colors ${
                  mode === "template"
                    ? "border-[#046D2A] ring-1 ring-[#046D2A] bg-[#F0F5DF]"
                    : "border-[#E5E8DA] bg-white hover:bg-[#F7F8F0]"
                }`}
              >
                <div className="flex items-center gap-2 font-extrabold text-sm text-[#252D02]">
                  <Sparkles className="w-4 h-4 text-[#598303]" />
                  <span>Start Fresh Template</span>
                </div>
                <p className="text-xs text-[#535862] mt-1.5 leading-relaxed">
                  Starts with clean starter chapters and placeholder text for a
                  sector &amp; year without copying prior-year custom edits.
                </p>
              </button>
            </div>

            {mode === "clone" ? (
              <div>
                <label className="block text-xs font-bold uppercase text-[#535862] mb-1.5">
                  Source Report to Clone
                </label>
                <select
                  value={sourceReportId}
                  onChange={(e) => {
                    const rep = reports.find((r) => r.id === e.target.value);
                    setSourceReportId(e.target.value);
                    if (rep) {
                      const nextY = rep.year + 1;
                      setYear(nextY);
                      setTitleManuallyEdited(false);
                      setSlugManuallyEdited(false);
                      syncTitleAndSlug(
                        rep.sector?.name || "Local Government",
                        rep.sector?.slug || "local-government",
                        nextY,
                        true
                      );
                      setCoverImageUrl(
                        rep.coverImageUrl || rep.sector?.defaultCoverImage || ""
                      );
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E8DA] text-sm bg-white"
                >
                  {reports.map((r) => (
                    <option key={r.id} value={r.id}>
                      [{r.year}] {r.title} ({r.status})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold uppercase text-[#535862] mb-1.5">
                  Sector Template
                </label>
                <select
                  value={sectorId}
                  onChange={(e) => {
                    const sec = sectors.find((s) => s.id === e.target.value);
                    setSectorId(e.target.value);
                    if (sec) {
                      setTitleManuallyEdited(false);
                      setSlugManuallyEdited(false);
                      syncTitleAndSlug(sec.name, sec.slug, year, true);
                      setShortDescription(sec.subtitle || "");
                      setCoverImageUrl(sec.defaultCoverImage || "");
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E8DA] text-sm bg-white"
                >
                  {sectors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.shortCode})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#8AC900] hover:bg-[#699A05] hover:text-white text-[#252D02] text-sm font-bold cursor-pointer"
              >
                <span>Next: Details &amp; PDF</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : step === 2 ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#535862] mb-1.5">
                  Target Year
                </label>
                <input
                  type="number"
                  required
                  min={2020}
                  max={2100}
                  value={year}
                  onChange={(e) => handleYearChange(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E8DA] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#535862] mb-1.5">
                  Initial Status
                </label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as "DRAFT" | "PUBLISHED")
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E8DA] text-sm bg-white"
                >
                  <option value="DRAFT">
                    DRAFT (Recommended — preview &amp; edit before going live)
                  </option>
                  <option value="PUBLISHED">PUBLISHED (Live immediately)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#535862] mb-1.5">
                Report Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => {
                  setTitleManuallyEdited(true);
                  setTitle(e.target.value);
                }}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E8DA] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#535862] mb-1.5">
                URL Slug
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  setSlug(e.target.value);
                }}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E8DA] text-sm font-mono"
              />
              <p className="text-[11px] text-[#535862] mt-1">
                Public URL will be: <code>/reports/cms/{slug || "..."}</code>
              </p>
            </div>

            {mode === "template" && (
              <div>
                <label className="block text-xs font-bold uppercase text-[#535862] mb-1.5">
                  Short Description (Archive Card)
                </label>
                <input
                  type="text"
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E8DA] text-sm"
                />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0]">
                <FriendlyPdfPicker
                  label={`Full ${year} Report PDF (Optional)`}
                  value={pdfFileUrl}
                  onChange={setPdfFileUrl}
                  disabled={isReviewer}
                />
              </div>
              <div className="p-3.5 rounded-xl border border-[#E5E8DA] bg-[#F7F8F0]">
                <FriendlyImagePicker
                  label="Report Cover Image"
                  value={coverImageUrl}
                  advancedMode={false}
                  onChange={setCoverImageUrl}
                />
              </div>
            </div>

            <div className="flex justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-xs font-bold text-[#252D02] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                disabled={!title.trim() || !slug.trim()}
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#8AC900] hover:bg-[#699A05] hover:text-white text-[#252D02] text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                <span>Next: Review &amp; Create</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="p-5 rounded-2xl border border-[#B2DB79] bg-[#F0F5DF]/60 space-y-4">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#252D02]">
                <CheckCircle2 className="w-4 h-4 text-[#046D2A]" />
                <span>Ready to Create {year} Edition</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-white rounded-xl border border-[#E5E8DA] p-3">
                  <div className="text-[10px] font-bold uppercase text-[#535862]">
                    Creation Mode
                  </div>
                  <div className="font-bold text-[#252D02] mt-0.5">
                    {mode === "clone"
                      ? `Cloned from ${selectedSource?.title || "Prior Report"}`
                      : `Fresh Template (${displaySectorName})`}
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-[#E5E8DA] p-3">
                  <div className="text-[10px] font-bold uppercase text-[#535862]">
                    Target Year &amp; Status
                  </div>
                  <div className="font-bold text-[#252D02] mt-0.5">
                    {year} · {status}
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-[#E5E8DA] p-3 sm:col-span-2">
                  <div className="text-[10px] font-bold uppercase text-[#535862]">
                    Report Title &amp; Public URL
                  </div>
                  <div className="font-bold text-[#252D02] mt-0.5">{title}</div>
                  <div className="font-mono text-[11px] text-[#598303]">
                    /reports/cms/{slug}
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-[#E5E8DA] p-3 flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-[#046D2A] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-[#535862]">
                      Full Report PDF
                    </div>
                    <div className="font-semibold text-[#252D02] truncate">
                      {pdfFileUrl || "Not attached yet (add anytime in Settings)"}
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-[#E5E8DA] p-3 flex items-center gap-2.5">
                  {coverImageUrl ? (
                    <img
                      src={resolveCmsAssetUrl(coverImageUrl)}
                      alt="Cover preview"
                      className="w-9 h-9 rounded object-cover border border-[#E5E8DA] shrink-0"
                    />
                  ) : null}
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-[#535862]">
                      Cover Image
                    </div>
                    <div className="font-semibold text-[#252D02] truncate">
                      {coverImageUrl || "Default sector cover"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-xs font-bold text-[#252D02] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Edit Details</span>
              </button>
              <button
                type="button"
                disabled={submitting || isReviewer}
                onClick={handleCreate}
                className="px-6 py-2.5 rounded-full bg-[#046D2A] hover:bg-[#035822] text-white text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                {submitting
                  ? "Creating Report..."
                  : status === "DRAFT"
                    ? "Create Draft Report"
                    : "Create & Publish Report"}
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
