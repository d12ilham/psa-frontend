import type { CmsSector, ResolvedThemeTokens } from "@/lib/cmsApi";

export interface CmsThemeSwatch {
  label: string;
  hex: string;
}

export interface CmsBlockPalette {
  sectorCode: string;
  sectorName: string;
  primary: string;
  accent: string;
  secondary: string;
  dark: string;
  eyebrow: string;
  highlightText: string;
  surfaceTint: string;
  borderTint: string;
  buttonPrimaryBg: string;
  buttonPrimaryText: string;
  buttonDarkBg: string;
  buttonDarkText: string;
  chartPalette: string[];
  swatches: CmsThemeSwatch[];
}

export const LG_DEFAULT_SWATCHES: CmsThemeSwatch[] = [
  { label: "Forest Green", hex: "#046D2A" },
  { label: "Light Olive", hex: "#9CAA54" },
  { label: "PSA Lime", hex: "#8AC900" },
  { label: "Mid Olive", hex: "#598303" },
  { label: "Dark Olive", hex: "#252D02" },
  { label: "Charcoal", hex: "#1F2937" },
  { label: "Muted Grey", hex: "#535862" },
  { label: "Soft Border", hex: "#E5E8DA" },
  { label: "White", hex: "#FFFFFF" },
];

export const DEFAULT_LG_BLOCK_PALETTE: CmsBlockPalette = {
  sectorCode: "local-government",
  sectorName: "Local Government",
  primary: "#046D2A",
  accent: "#8AC900",
  secondary: "#9CAA54",
  dark: "#252D02",
  eyebrow: "#728C28",
  highlightText: "#728C28",
  surfaceTint: "#F0F5DF",
  borderTint: "#B2DB79",
  buttonPrimaryBg: "#8AC900",
  buttonPrimaryText: "#1B240E",
  buttonDarkBg: "#252D02",
  buttonDarkText: "#FFFFFF",
  chartPalette: ["#8AC900", "#598303", "#046D2A", "#9CAA54", "#252D02", "#728C28"],
  swatches: LG_DEFAULT_SWATCHES,
};

function isLightHex(hex: string): boolean {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  // Relative luminance heuristic for choosing dark vs white button text
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

export function resolveCmsBlockPalette(opts: {
  sectorCode?: string;
  sectorName?: string;
  sector?: Partial<CmsSector> | null;
  theme?: Partial<ResolvedThemeTokens> | null;
  paletteMode?: string | null;
  subSectorCode?: string | null;
}): CmsBlockPalette {
  const sectorCode = opts.sectorCode || opts.sector?.code || "local-government";
  const sectorName = opts.sectorName || opts.sector?.name || "Local Government";
  const paletteMode = opts.paletteMode || opts.theme?.paletteMode || "SECTOR";
  const subCode = (
    opts.subSectorCode ||
    opts.theme?.subSectorCode ||
    ""
  ).toUpperCase();

  if (paletteMode === "GLOBAL_PSA" || sectorCode === "local-government") {
    return {
      ...DEFAULT_LG_BLOCK_PALETTE,
      sectorCode,
      sectorName,
    };
  }

  if (sectorCode === "correctional-services") {
    return {
      sectorCode,
      sectorName,
      primary: "#424996",
      accent: "#424996",
      secondary: "#9CA9D2",
      dark: "#252D02",
      eyebrow: "#424996",
      highlightText: "#424996",
      surfaceTint: "#F0F0F7",
      borderTint: "#9CA9D2",
      buttonPrimaryBg: "#424996",
      buttonPrimaryText: "#FFFFFF",
      buttonDarkBg: "#252D02",
      buttonDarkText: "#FFFFFF",
      chartPalette: ["#424996", "#6B74C4", "#9CA9D2", "#8AC900", "#046D2A", "#252D02"],
      swatches: [
        { label: "Corrections Indigo", hex: "#424996" },
        { label: "Periwinkle", hex: "#9CA9D2" },
        { label: "PSA Lime", hex: "#8AC900" },
        { label: "Forest Green", hex: "#046D2A" },
        { label: "Dark Olive", hex: "#252D02" },
        { label: "Charcoal", hex: "#1F2937" },
        { label: "Muted Grey", hex: "#535862" },
        { label: "Soft Indigo", hex: "#F0F0F7" },
        { label: "White", hex: "#FFFFFF" },
      ],
    };
  }

  if (sectorCode === "federal-state") {
    return {
      sectorCode,
      sectorName,
      primary: "#754C2D",
      accent: "#754C2D",
      secondary: "#EED4C4",
      dark: "#3D2818",
      eyebrow: "#754C2D",
      highlightText: "#754C2D",
      surfaceTint: "#F7F1ED",
      borderTint: "#DEC7B9",
      buttonPrimaryBg: "#754C2D",
      buttonPrimaryText: "#FFFFFF",
      buttonDarkBg: "#3D2818",
      buttonDarkText: "#FFFFFF",
      chartPalette: ["#754C2D", "#9A6944", "#C2926F", "#EED4C4", "#8AC900", "#3D2818"],
      swatches: [
        { label: "Federal Brown", hex: "#754C2D" },
        { label: "Deep Umber", hex: "#694834" },
        { label: "Warm Sand", hex: "#EED4C4" },
        { label: "PSA Lime", hex: "#8AC900" },
        { label: "Forest Green", hex: "#046D2A" },
        { label: "Charcoal", hex: "#252B37" },
        { label: "Muted Grey", hex: "#535862" },
        { label: "Soft Sand", hex: "#F7F1ED" },
        { label: "White", hex: "#FFFFFF" },
      ],
    };
  }

  if (sectorCode === "public-safety") {
    const psSwatches: CmsThemeSwatch[] = [
      { label: "PS Navy", hex: "#12224F" },
      { label: "Defence Gold", hex: "#D3992C" },
      { label: "FES Crimson", hex: "#BA2E27" },
      { label: "Police Blue", hex: "#0D71A3" },
      { label: "Slate Blue", hex: "#56638E" },
      { label: "PSA Lime", hex: "#8AC900" },
      { label: "Charcoal", hex: "#1F2937" },
      { label: "Soft Border", hex: "#B7C0DA" },
      { label: "White", hex: "#FFFFFF" },
    ];

    if (subCode === "DEF") {
      return {
        sectorCode,
        sectorName: `${sectorName} · Defence`,
        primary: "#D3992C",
        accent: "#D3992C",
        secondary: "#EBD29E",
        dark: "#12224F",
        eyebrow: "#9E6E12",
        highlightText: "#9E6E12",
        surfaceTint: "#FBF5E8",
        borderTint: "#EBD29E",
        buttonPrimaryBg: "#D3992C",
        buttonPrimaryText: "#1B240E",
        buttonDarkBg: "#12224F",
        buttonDarkText: "#FFFFFF",
        chartPalette: ["#D3992C", "#12224F", "#E6BC63", "#56638E", "#8AC900", "#1F2937"],
        swatches: psSwatches,
      };
    }

    if (subCode === "FES") {
      return {
        sectorCode,
        sectorName: `${sectorName} · Fire & Emergency`,
        primary: "#BA2E27",
        accent: "#BA2E27",
        secondary: "#E5A9A6",
        dark: "#12224F",
        eyebrow: "#BA2E27",
        highlightText: "#BA2E27",
        surfaceTint: "#FBECEB",
        borderTint: "#E5A9A6",
        buttonPrimaryBg: "#BA2E27",
        buttonPrimaryText: "#FFFFFF",
        buttonDarkBg: "#12224F",
        buttonDarkText: "#FFFFFF",
        chartPalette: ["#BA2E27", "#12224F", "#DF6B65", "#56638E", "#8AC900", "#1F2937"],
        swatches: psSwatches,
      };
    }

    if (subCode === "POL") {
      return {
        sectorCode,
        sectorName: `${sectorName} · Police`,
        primary: "#0D71A3",
        accent: "#0D71A3",
        secondary: "#9EC9E0",
        dark: "#12224F",
        eyebrow: "#0D71A3",
        highlightText: "#0D71A3",
        surfaceTint: "#EAF4FA",
        borderTint: "#9EC9E0",
        buttonPrimaryBg: "#0D71A3",
        buttonPrimaryText: "#FFFFFF",
        buttonDarkBg: "#12224F",
        buttonDarkText: "#FFFFFF",
        chartPalette: ["#0D71A3", "#12224F", "#4CA2CC", "#56638E", "#8AC900", "#1F2937"],
        swatches: psSwatches,
      };
    }

    return {
      sectorCode,
      sectorName,
      primary: "#12224F",
      accent: "#12224F",
      secondary: "#56638E",
      dark: "#12224F",
      eyebrow: "#56638E",
      highlightText: "#12224F",
      surfaceTint: "#EEF1F8",
      borderTint: "#B7C0DA",
      buttonPrimaryBg: "#12224F",
      buttonPrimaryText: "#FFFFFF",
      buttonDarkBg: "#0D1838",
      buttonDarkText: "#FFFFFF",
      chartPalette: ["#12224F", "#56638E", "#0D71A3", "#D3992C", "#BA2E27", "#8AC900"],
      swatches: psSwatches,
    };
  }

  // Generic future sector: derive dynamically from Sector + ResolvedThemeTokens
  const primary = opts.theme?.primaryColor || opts.sector?.primaryColor || "#046D2A";
  const secondary = opts.theme?.secondaryColor || opts.sector?.secondaryColor || "#9CAA54";
  const accent = opts.theme?.accentColor || opts.sector?.accentColor || primary;
  const dark = opts.theme?.headerBg || opts.sector?.headerBg || "#252D02";
  const surfaceTint = opts.theme?.surfaceTint || opts.sector?.surfaceTint || "#F0F5DF";
  const borderTint = opts.theme?.borderTint || opts.sector?.borderTint || "#E5E8DA";

  return {
    sectorCode,
    sectorName,
    primary,
    accent,
    secondary,
    dark,
    eyebrow: primary,
    highlightText: primary,
    surfaceTint,
    borderTint,
    buttonPrimaryBg: accent,
    buttonPrimaryText: isLightHex(accent) ? "#1B240E" : "#FFFFFF",
    buttonDarkBg: dark,
    buttonDarkText: "#FFFFFF",
    chartPalette: [primary, accent, secondary, "#8AC900", dark, "#535862"],
    swatches: [
      { label: `${sectorName} Primary`, hex: primary },
      { label: "Sector Accent", hex: accent },
      { label: "Secondary", hex: secondary },
      { label: "PSA Lime", hex: "#8AC900" },
      { label: "Header Dark", hex: dark },
      { label: "Charcoal", hex: "#1F2937" },
      { label: "Muted Grey", hex: "#535862" },
      { label: "Surface Tint", hex: surfaceTint },
      { label: "White", hex: "#FFFFFF" },
    ],
  };
}
