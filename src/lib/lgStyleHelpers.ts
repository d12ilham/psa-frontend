import type React from "react";

export type LgBorderSide = "all" | "top" | "left";

export interface LgStyleProps {
  bgColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderSide?: LgBorderSide;
  eyebrowColor?: string;
  headingColor?: string;
  headingSize?: string;
  textColor?: string;
  textSize?: string;
}

type JsonObj = Record<string, unknown>;

function nonEmptyStr(v: unknown): string | undefined {
  return typeof v === "string" && v.trim().length > 0 ? v.trim() : undefined;
}

function validNum(v: unknown): number | undefined {
  return typeof v === "number" && !Number.isNaN(v) ? v : undefined;
}

function validSide(v: unknown): LgBorderSide | undefined {
  return v === "all" || v === "top" || v === "left" ? v : undefined;
}

export function getSectionStyleObj(
  content: JsonObj,
  sectionId: string
): JsonObj {
  const map = content?.sectionStyles;
  if (!map || typeof map !== "object" || Array.isArray(map)) return {};
  const entry = (map as Record<string, unknown>)[sectionId];
  return entry && typeof entry === "object" && !Array.isArray(entry)
    ? (entry as JsonObj)
    : {};
}

export function mergeStyleProps(
  sectionStyle?: LgStyleProps | JsonObj,
  cardObj?: LgStyleProps | JsonObj
): LgStyleProps {
  const sec = (sectionStyle || {}) as JsonObj;
  const card = (cardObj || {}) as JsonObj;

  const borderColor =
    nonEmptyStr(card.borderColor) ??
    nonEmptyStr(card.accentBorderColor) ??
    nonEmptyStr(sec.borderColor);

  const borderWidth =
    validNum(card.borderWidth) ?? validNum(sec.borderWidth);

  const borderSide =
    validSide(card.borderSide) ?? validSide(sec.borderSide);

  const eyebrowColor =
    nonEmptyStr(card.eyebrowColor) ?? nonEmptyStr(sec.eyebrowColor);

  const headingColor =
    nonEmptyStr(card.headingColor) ?? nonEmptyStr(sec.headingColor);

  const headingSize =
    nonEmptyStr(card.headingSize) ?? nonEmptyStr(sec.headingSize);

  const textColor =
    nonEmptyStr(card.textColor) ?? nonEmptyStr(sec.textColor);

  const textSize =
    nonEmptyStr(card.textSize) ?? nonEmptyStr(sec.textSize);

  return {
    borderColor,
    borderWidth,
    borderSide,
    eyebrowColor,
    headingColor,
    headingSize,
    textColor,
    textSize,
  };
}

export function getLgBorderStyle(
  style: LgStyleProps,
  defaultSide: LgBorderSide = "all"
): React.CSSProperties {
  const hasAny =
    style.borderColor !== undefined ||
    style.borderWidth !== undefined ||
    style.borderSide !== undefined;

  if (!hasAny) return {};

  if (style.borderWidth === 0) {
    return {
      borderWidth: 0,
      borderTopWidth: 0,
      borderLeftWidth: 0,
    };
  }

  const side = style.borderSide || defaultSide;
  const out: React.CSSProperties = {};

  if (side === "top") {
    if (style.borderWidth !== undefined) {
      out.borderTopWidth = `${style.borderWidth}px`;
      out.borderTopStyle = "solid";
    }
    if (style.borderColor) {
      out.borderTopColor = style.borderColor;
    }
  } else if (side === "left") {
    if (style.borderWidth !== undefined) {
      out.borderLeftWidth = `${style.borderWidth}px`;
      out.borderLeftStyle = "solid";
    }
    if (style.borderColor) {
      out.borderLeftColor = style.borderColor;
    }
  } else {
    if (style.borderWidth !== undefined) {
      out.borderWidth = `${style.borderWidth}px`;
      out.borderStyle = "solid";
    }
    if (style.borderColor) {
      out.borderColor = style.borderColor;
    }
  }

  return out;
}

export function getLgHeadingStyle(
  style: LgStyleProps
): React.CSSProperties | undefined {
  if (!style.headingColor && !style.headingSize) return undefined;
  return {
    ...(style.headingColor ? { color: style.headingColor } : {}),
    ...(style.headingSize ? { fontSize: style.headingSize } : {}),
  };
}

export function getLgTextStyle(
  style: LgStyleProps
): React.CSSProperties | undefined {
  if (!style.textColor && !style.textSize) return undefined;
  return {
    ...(style.textColor ? { color: style.textColor } : {}),
    ...(style.textSize ? { fontSize: style.textSize } : {}),
  };
}
