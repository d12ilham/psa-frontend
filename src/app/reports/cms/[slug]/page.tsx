"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  getPublicReport,
  type PublicReportLandingResponse,
} from "@/lib/cmsApi";
import { CmsReportLandingView } from "@/components/cms/CmsReportRenderer";

export function CmsReportLandingLoader({
  slug,
  isPreview = false,
  previewToken = "",
  isCmsRoute = false,
}: {
  slug: string;
  isPreview?: boolean;
  previewToken?: string;
  isCmsRoute?: boolean;
}) {
  const router = useRouter();
  const [data, setData] = useState<PublicReportLandingResponse | null>(null);
  const [error, setError] = useState("");
  const [effectivePreview, setEffectivePreview] = useState(
    isPreview || Boolean(previewToken)
  );

  useEffect(() => {
    let previewFlag = isPreview || Boolean(previewToken);
    let activeToken = previewToken;
    if (isCmsRoute && typeof window !== "undefined") {
      const storageKey = `cms_preview_${slug}`;
      const tokenKey = `cms_preview_token_${slug}`;
      if (previewFlag) {
        sessionStorage.setItem(storageKey, "1");
        if (previewToken) {
          sessionStorage.setItem(tokenKey, previewToken);
        }
      } else if (sessionStorage.getItem(storageKey) === "1") {
        previewFlag = true;
        activeToken = sessionStorage.getItem(tokenKey) || "";
      }
    }
    setEffectivePreview(previewFlag);
    setError("");

    getPublicReport(slug, previewFlag, activeToken || undefined)
      .then(setData)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Report not found")
      );
  }, [slug, isPreview, previewToken, isCmsRoute]);

  const handleExitPreview = () => {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(`cms_preview_${slug}`);
      sessionStorage.removeItem(`cms_preview_token_${slug}`);
    }
    setEffectivePreview(false);
    router.replace(isCmsRoute ? `/reports/cms/${slug}` : `/reports/${slug}`);
  };

  if (error) {
    return (
      <div className="min-h-screen bg-[#FAFAF0] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-[#252D02]">
          CMS Report Unavailable
        </h1>
        <p className="text-sm text-[#535862] max-w-md">{error}</p>
        <div className="flex gap-3">
          <Link
            href="/reports"
            className="px-4 py-2 rounded-full bg-[#8AC900] text-[#252D02] text-xs font-bold no-underline"
          >
            Back to Reports
          </Link>
          <Link
            href="/admin"
            className="px-4 py-2 rounded-full border border-[#E5E8DA] bg-white text-[#252D02] text-xs font-bold no-underline"
          >
            Open CMS Admin
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#FAFAF0] flex items-center justify-center text-sm text-[#535862]">
        Loading report from CMS...
      </div>
    );
  }

  return (
    <CmsReportLandingView
      data={data}
      isPreview={effectivePreview}
      isCmsRoute={isCmsRoute}
      onExitPreview={handleExitPreview}
    />
  );
}

function CmsReportLandingContent({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const isPreview = searchParams.get("preview") === "1";
  const previewToken = searchParams.get("previewToken") || "";
  return (
    <CmsReportLandingLoader
      slug={slug}
      isPreview={isPreview}
      previewToken={previewToken}
      isCmsRoute={true}
    />
  );
}

export default function CmsReportLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAFAF0] flex items-center justify-center text-sm text-[#535862]">
          Loading report...
        </div>
      }
    >
      <CmsReportLandingContent slug={slug} />
    </Suspense>
  );
}
