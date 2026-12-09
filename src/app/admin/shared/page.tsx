"use client";

import React, { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { ConfirmModal, ToastBanner } from "@/components/admin/AdminUiHelpers";
import { SharedContentForm } from "@/components/admin/TemplateEditors";
import {
  getCmsUser,
  getSharedTemplates,
  syncSharedTemplateToReports,
  updateSharedTemplate,
} from "@/lib/cmsApi";
import { Save, RefreshCw } from "lucide-react";

type SharedItem = {
  id: string;
  key: string;
  title: string;
  content: Record<string, unknown>;
  updatedAt: string;
};

export default function SharedTemplatesAdminPage() {
  const [items, setItems] = useState<SharedItem[]>([]);
  const [activeKey, setActiveKey] = useState("about_psa");
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncConfirmOpen, setSyncConfirmOpen] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type?: "success" | "error" | "info";
  } | null>(null);

  const isReviewer = getCmsUser()?.role === "REVIEWER";

  useEffect(() => {
    getSharedTemplates().then((res) => {
      setItems(res);
      if (res.length > 0 && !res.some((i) => i.key === activeKey)) {
        setActiveKey(res[0].key);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = items.find((i) => i.key === activeKey);

  const showNotice = (
    message: string,
    type: "success" | "error" | "info" = "success"
  ) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleSave = async () => {
    if (!current || isReviewer) return;
    setSaving(true);
    try {
      const updated = await updateSharedTemplate(current.key, {
        title: current.title,
        content: current.content,
      });
      setItems((prev) =>
        prev.map((it) => (it.key === updated.key ? { ...it, ...updated } : it))
      );
      showNotice("Saved global shared template!");
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "Failed to save", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmSync = async () => {
    if (!current || isReviewer) return;
    setSyncing(true);
    try {
      await updateSharedTemplate(current.key, {
        title: current.title,
        content: current.content,
      });
      const res = await syncSharedTemplateToReports(current.key);
      setSyncConfirmOpen(false);
      showNotice(
        `Synced "${current.title}" across ${res.syncedCount} report page(s).`
      );
    } catch (err) {
      setSyncConfirmOpen(false);
      showNotice(
        err instanceof Error ? err.message : "Failed to sync shared template",
        "error"
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <AdminShell
      title="Global Shared DWIR Templates"
      subtitle="Audit requirement: About PSA, Drivers of Change, and Federal Initiatives use PSA Green and are shared across all DWIR reports."
      actions={
        !isReviewer ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving || syncing || !current}
              onClick={() => setSyncConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#B2DB79] bg-[#F0F5DF] hover:bg-[#8AC900] text-[#252D02] text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync to All Reports</span>
            </button>
            <button
              type="button"
              disabled={saving || syncing || !current}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#8AC900] hover:bg-[#699A05] hover:text-white text-[#252D02] text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? "Saving..." : "Save Shared Template"}</span>
            </button>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-4">
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

        <div className="flex flex-wrap gap-2">
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveKey(item.key)}
              className={`px-4 py-2 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                activeKey === item.key
                  ? "bg-[#252D02] text-white border-[#252D02]"
                  : "bg-white text-[#252D02] border-[#E5E8DA] hover:bg-[#F0F5DF]"
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>

        {current ? (
          <div className="bg-white rounded-2xl border border-[#E5E8DA] p-6">
            <fieldset disabled={isReviewer}>
              <SharedContentForm
                sharedKey={current.key}
                content={current.content}
                onChange={(nextContent) =>
                  setItems((prev) =>
                    prev.map((it) =>
                      it.key === current.key
                        ? { ...it, content: nextContent }
                        : it
                    )
                  )
                }
              />
            </fieldset>
          </div>
        ) : (
          <div className="p-8 bg-white rounded-2xl border border-[#E5E8DA] text-sm text-[#535862]">
            Loading shared templates...
          </div>
        )}
      </div>

      <ConfirmModal
        open={syncConfirmOpen}
        loading={syncing}
        title="Sync Shared Template to All Reports?"
        message={
          current
            ? `This will save "${current.title}" and propagate its narrative content to all matching chapters across reports (automatic revision snapshots will be preserved on each updated page).`
            : ""
        }
        confirmLabel="Save & Sync to Reports"
        onCancel={() => setSyncConfirmOpen(false)}
        onConfirm={handleConfirmSync}
      />
    </AdminShell>
  );
}
