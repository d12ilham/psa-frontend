"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Download, ExternalLink } from "lucide-react";
import type { LgHeroButton } from "@/lib/lgHeroButtons";
import { useCmsBlockTheme } from "@/components/cms/CmsBlockThemeContext";
import { sanitizeHref } from "@/lib/cmsApi";

function renderPlainOrEm(text: string): React.ReactNode {
  const parts = text.split(/(\*[^*]+\*)/g);
  return parts.map((p, idx) => {
    if (p.startsWith("*") && p.endsWith("*") && p.length > 2) {
      return <em key={idx}>{p.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{p}</React.Fragment>;
  });
}

function renderInlineEmphasis(text: string, boldClassName: string): React.ReactNode {
  const parts = text.split(
    /(\*\*\*[^*]+\*\*\*|\*\*(?:[^*]|\*(?!\*))+\*\*|\*[^*]+\*)/g
  );
  return parts.map((p, idx) => {
    if (p.startsWith("***") && p.endsWith("***") && p.length > 6) {
      return (
        <span key={idx} className={boldClassName}>
          <em>{p.slice(3, -3)}</em>
        </span>
      );
    }
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) {
      return (
        <span key={idx} className={boldClassName}>
          {renderPlainOrEm(p.slice(2, -2))}
        </span>
      );
    }
    if (p.startsWith("*") && p.endsWith("*") && p.length > 2) {
      return <em key={idx}>{p.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{p}</React.Fragment>;
  });
}

export function LgRichInline({
  text,
  boldClassName,
  footnoteHrefPrefix = "#footnote-",
}: {
  text: string;
  boldClassName?: string;
  footnoteHrefPrefix?: string;
}) {
  const blockTheme = useCmsBlockTheme();
  if (!text) return null;
  const effectiveBoldClass = boldClassName || "font-semibold";
  const effectiveBoldStyle = boldClassName
    ? undefined
    : { color: blockTheme.highlightText };
  const tokens = text.split(
    /(\[[^\]]+\]\((?:https?:\/\/[^)\s]+|\/[^)\s]*|#[^)\s]+|(?:mailto:|tel:)[^)\s]+)\)|\[\[\d+\]\]|\*\*\*[^*]+\*\*\*|\*\*(?:[^*]|\*(?!\*))+\*\*|\*[^*]+\*|\n)/g
  );
  return (
    <>
      {tokens.map((tok, i) => {
        if (!tok) return null;
        if (tok === "\n") return <br key={i} />;
        const linkMatch =
          /^\[([^\]]+)\]\(((?:https?:\/\/[^)\s]+|\/[^)\s]*|#[^)\s]+|(?:mailto:|tel:)[^)\s]+))\)$/.exec(
            tok
          );
        if (linkMatch) {
          const isExternal = /^https?:\/\//i.test(linkMatch[2]);
          return (
            <a
              key={i}
              href={sanitizeHref(linkMatch[2])}
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noopener noreferrer" : undefined}
              className="text-active underline underline-offset-2 hover:text-lg-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-active"
            >
              {renderInlineEmphasis(linkMatch[1], effectiveBoldClass)}
            </a>
          );
        }
        const fnMatch = /^\[\[(\d+)\]\]$/.exec(tok);
        if (fnMatch) {
          return (
            <sup key={i}>
              <a
                href={`${footnoteHrefPrefix}${fnMatch[1]}`}
                className="text-inherit no-underline hover:underline"
                aria-label={`Footnote ${fnMatch[1]}`}
              >
                {fnMatch[1]}
              </a>
            </sup>
          );
        }
        if (tok.startsWith("***") && tok.endsWith("***") && tok.length > 6) {
          return (
            <span key={i} className={effectiveBoldClass} style={effectiveBoldStyle}>
              <em>{tok.slice(3, -3)}</em>
            </span>
          );
        }
        if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
          return (
            <span key={i} className={effectiveBoldClass} style={effectiveBoldStyle}>
              {renderPlainOrEm(tok.slice(2, -2))}
            </span>
          );
        }
        if (tok.startsWith("*") && tok.endsWith("*") && tok.length > 2) {
          return <em key={i}>{tok.slice(1, -1)}</em>;
        }
        return <React.Fragment key={i}>{tok}</React.Fragment>;
      })}
    </>
  );
}

const LG_HERO_BTN_CLASS: Record<LgHeroButton["variant"], string> = {
  dark: "bg-lg-dark hover:bg-[#046D2A] text-white font-bold text-xs px-5 py-2.5 rounded-full inline-flex items-center gap-2 transition-colors cursor-pointer no-underline",
  primary:
    "bg-[#8AC900] hover:bg-[#77A60D] text-[#1B240E] font-bold text-xs px-5 py-2.5 rounded-full inline-flex items-center gap-2 transition-colors cursor-pointer no-underline",
  "outline-green":
    "border border-[#B2DB79] bg-[#FAFAF0] hover:bg-gray-50 text-notes font-bold text-xs px-5 py-2.5 rounded-full inline-flex items-center gap-2 transition-colors cursor-pointer no-underline",
  "outline-white":
    "border border-gray200 bg-white hover:bg-gray-50 text-[#252D02] font-bold text-xs px-5 py-2.5 rounded-full inline-flex items-center gap-2 transition-colors cursor-pointer no-underline",
  custom:
    "border font-bold text-xs px-5 py-2.5 rounded-full inline-flex items-center gap-2 transition-opacity hover:opacity-90 cursor-pointer no-underline",
};

const LG_HERO_BTN_ACTION: Record<LgHeroButton["variant"], string> = {
  dark: "download",
  primary: "primary",
  "outline-green": "secondary",
  "outline-white": "secondary",
  custom: "primary",
};

function LgHeroBtnIcon({ icon }: { icon?: LgHeroButton["icon"] }) {
  if (icon === "download") return <Download className="h-3.5 w-3.5 shrink-0" />;
  if (icon === "arrow") return <ArrowRight className="h-3.5 w-3.5 shrink-0" />;
  if (icon === "external")
    return <ExternalLink className="h-3.5 w-3.5 shrink-0" />;
  return null;
}

export function LgHeroActionButtons({
  buttons,
  onNavigate,
  align = "left",
}: {
  buttons: LgHeroButton[];
  onNavigate: (pt: string) => void;
  align?: "left" | "center";
}) {
  const blockTheme = useCmsBlockTheme();
  if (!buttons || buttons.length === 0) return null;

  const usePsOrFsButtons =
    blockTheme.sectorCode !== "local-government" &&
    blockTheme.sectorCode !== "correctional-services";
  const isCsSector = blockTheme.sectorCode === "correctional-services";

  return (
    <div
      className={`flex flex-wrap items-center gap-3 pt-2 ${
        align === "center" ? "justify-center" : ""
      }`}
    >
      {buttons.map((btn, idx) => {
        const cls = LG_HERO_BTN_CLASS[btn.variant] || LG_HERO_BTN_CLASS.primary;
        const actionAttr = LG_HERO_BTN_ACTION[btn.variant] || "primary";
        const customStyle =
          btn.variant === "custom"
            ? {
                backgroundColor: btn.customBgColor || blockTheme.primary,
                color: btn.customTextColor || "#FFFFFF",
                borderColor: btn.customBorderColor || "transparent",
              }
            : isCsSector
              ? btn.variant === "dark"
                ? {
                    backgroundColor: "#046D2A",
                    color: "#FFFFFF",
                  }
                : undefined
              : usePsOrFsButtons
                ? btn.variant === "primary"
                  ? {
                      backgroundColor: blockTheme.buttonPrimaryBg,
                      color: blockTheme.buttonPrimaryText,
                    }
                  : btn.variant === "dark"
                    ? {
                        backgroundColor: blockTheme.buttonDarkBg,
                        color: blockTheme.buttonDarkText,
                      }
                    : btn.variant === "outline-green"
                      ? {
                          borderColor: blockTheme.borderTint,
                          backgroundColor: blockTheme.surfaceTint,
                          color: blockTheme.primary,
                        }
                      : undefined
                : undefined;
        const inner = (
          <>
            <span>{btn.label || "Button"}</span>
            <LgHeroBtnIcon icon={btn.icon} />
          </>
        );

        if (btn.linkType === "page") {
          return (
            <button
              key={idx}
              type="button"
              data-report-action={actionAttr}
              style={customStyle}
              onClick={() => onNavigate(btn.pageType || "introduction")}
              className={cls}
            >
              {inner}
            </button>
          );
        }

        const href = sanitizeHref(btn.href || "#");
        const isExternal =
          Boolean(btn.openInNewTab) || /^(https?:|mailto:)/i.test(href);
        if (isExternal) {
          return (
            <a
              key={idx}
              data-report-action={actionAttr}
              style={customStyle}
              href={href}
              target={btn.openInNewTab ? "_blank" : undefined}
              rel={btn.openInNewTab ? "noopener noreferrer" : undefined}
              className={cls}
            >
              {inner}
            </a>
          );
        }

        return (
          <Link
            key={idx}
            data-report-action={actionAttr}
            style={customStyle}
            href={href}
            className={cls}
          >
            {inner}
          </Link>
        );
      })}
    </div>
  );
}
