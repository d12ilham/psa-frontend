import type React from "react";

export type LgHeroBgSize = "cover" | "contain";
export type LgHeroBgPosition = "right" | "top" | "bottom" | "left" | "center";

export interface LgHeroBackground {
  url?: string;
  size?: LgHeroBgSize;
  position?: LgHeroBgPosition;
}

const VALID_SIZES = new Set<LgHeroBgSize>(["cover", "contain"]);
const VALID_POSITIONS = new Set<LgHeroBgPosition>([
  "right",
  "top",
  "bottom",
  "left",
  "center",
]);

const POSITION_MAP: Record<LgHeroBgPosition, string> = {
  right: "right center",
  left: "left center",
  top: "center top",
  bottom: "center bottom",
  center: "center center",
};

export function getHeroBackgroundObj(
  content: Record<string, unknown>
): LgHeroBackground {
  const raw = content?.heroBackground;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const obj = raw as Record<string, unknown>;
  const url =
    typeof obj.url === "string" && obj.url.trim().length > 0
      ? obj.url.trim()
      : undefined;
  const size = VALID_SIZES.has(obj.size as LgHeroBgSize)
    ? (obj.size as LgHeroBgSize)
    : undefined;
  const position = VALID_POSITIONS.has(obj.position as LgHeroBgPosition)
    ? (obj.position as LgHeroBgPosition)
    : undefined;

  return { url, size, position };
}

export function getLgHeroBackgroundStyle(
  content: Record<string, unknown>
): React.CSSProperties {
  const bg = getHeroBackgroundObj(content);
  if (!bg.url) return {};

  const safeUrl = bg.url.replace(/"/g, '\\"');
  const pos: LgHeroBgPosition = bg.position || "right";

  return {
    backgroundImage: `url("${safeUrl}")`,
    backgroundRepeat: "no-repeat",
    backgroundSize: bg.size === "contain" ? "contain" : "cover",
    backgroundPosition: POSITION_MAP[pos] || "right center",
  };
}
