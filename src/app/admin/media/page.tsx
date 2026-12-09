"use client";

import React, { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { ConfirmModal, ToastBanner } from "@/components/admin/AdminUiHelpers";
import {
  CmsApiError,
  deleteMediaAsset,
  getCmsUser,
  getMediaAssets,
  resolveCmsAssetUrl,
  uploadMediaAsset,
  type CmsMediaAsset,
} from "@/lib/cmsApi";
import {
  Upload,
  Copy,
  Trash2,
  FileText,
  Image as ImageIcon,
  Check,
  ExternalLink,
} from "lucide-react";

export default function MediaAdminPage() {
  const [assets, setAssets] = useState<CmsMediaAsset[]>([]);
  const [category, setCategory] = useState("pdf");
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const [toast, setToast] = useState<{
    message: string;
    type?: "success" | "error" | "info";
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    asset: CmsMediaAsset;
    references?: string[];
    force?: boolean;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isReviewer = getCmsUser()?.role === "REVIEWER";

  const showNotice = (
    message: string,
    type: "success" | "error" | "info" = "success"
  ) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const load = () => getMediaAssets().then(setAssets);

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || isReviewer) return;
    setUploading(true);
    try {
      await uploadMediaAsset(file, category);
      await load();
      showNotice(`Uploaded "${file.name}"`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const copyUrl = (id: string, url: string) => {
    const resolved = resolveCmsAssetUrl(url);
    navigator.clipboard.writeText(resolved);
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 2000);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isReviewer) return;
    setDeleting(true);
    try {
      await deleteMediaAsset(deleteTarget.asset.id, Boolean(deleteTarget.force));
      setDeleteTarget(null);
      await load();
      showNotice(`Deleted "${deleteTarget.asset.originalName}"`);
    } catch (err) {
      if (err instanceof CmsApiError && err.status === 409 && err.references) {
        setDeleteTarget({
          asset: deleteTarget.asset,
          references: err.references,
          force: true,
        });
      } else {
        setDeleteTarget(null);
        showNotice(
          err instanceof Error ? err.message : "Delete failed",
          "error"
        );
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminShell
      title="PDFs & Media Assets"
      subtitle="Upload official annual report PDFs (2026, 2027+) and SVG/PNG/WebP graphics."
    >
      <div className="space-y-4">
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

        <div className="bg-white rounded-2xl border border-[#E5E8DA] p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label className="text-xs font-bold uppercase text-[#535862]">
              Asset Category:
            </label>
            <select
              disabled={isReviewer}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm bg-white disabled:opacity-60"
            >
              <option value="pdf">Report PDF</option>
              <option value="graphic">Section Graphic / SVG</option>
              <option value="cover">Cover Image</option>
            </select>
          </div>

          {!isReviewer && (
            <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#8AC900] hover:bg-[#699A05] hover:text-white text-[#252D02] text-sm font-bold cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              <span>{uploading ? "Uploading..." : "Upload File"}</span>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.svg"
                onChange={handleUpload}
                className="hidden"
              />
            </label>
          )}
        </div>

        {assets.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5E8DA] p-10 text-center text-sm text-[#535862]">
            No uploaded assets yet. Upload a PDF or graphic above to copy its URL into any report or chapter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {assets.map((asset) => {
              const isPdf = asset.mimeType === "application/pdf";
              const assetUrl = resolveCmsAssetUrl(asset.url);
              return (
                <div
                  key={asset.id}
                  className="bg-white rounded-xl border border-[#E5E8DA] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {isPdf ? (
                      <div className="w-12 h-12 rounded-lg bg-[#F0F5DF] flex items-center justify-center text-[#416102] shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-[#F7F8F0] border border-[#E5E8DA] flex items-center justify-center overflow-hidden shrink-0">
                        <img
                          src={assetUrl}
                          alt={asset.originalName}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display =
                              "none";
                          }}
                        />
                        <ImageIcon className="w-4 h-4 text-[#598303] hidden" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[#252D02] truncate">
                        {asset.originalName}
                      </div>
                      <div className="text-xs text-[#535862]">
                        {asset.category} · {(asset.size / 1024).toFixed(1)} KB
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5E8DA]">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyUrl(asset.id, asset.url)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F0F5DF] text-[#416102] text-xs font-bold cursor-pointer"
                      >
                        {copiedId === asset.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Copy URL
                          </>
                        )}
                      </button>
                      <a
                        href={assetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg border border-[#E5E8DA] text-[#535862] hover:text-[#252D02]"
                        title="Open file"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    {!isReviewer && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ asset })}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        title="Delete file"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        variant="danger"
        loading={deleting}
        title={
          deleteTarget?.force
            ? "File Is Currently In Use — Force Delete?"
            : "Delete Media Asset?"
        }
        message={
          deleteTarget?.force
            ? `"${deleteTarget.asset.originalName}" is referenced in existing reports or chapter pages. Deleting it will break those links unless updated.`
            : `Remove "${deleteTarget?.asset.originalName}" permanently from media storage?`
        }
        details={deleteTarget?.references}
        confirmLabel={
          deleteTarget?.force ? "Force Delete Anyway" : "Delete File"
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </AdminShell>
  );
}
