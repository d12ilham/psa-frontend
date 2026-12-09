"use client";

import React, { createContext, useContext } from "react";
import {
  DEFAULT_LG_BLOCK_PALETTE,
  type CmsBlockPalette,
} from "@/lib/cmsBlockTheme";

const CmsBlockThemeContext = createContext<CmsBlockPalette>(
  DEFAULT_LG_BLOCK_PALETTE
);

export function CmsBlockThemeProvider({
  palette,
  children,
}: {
  palette: CmsBlockPalette;
  children: React.ReactNode;
}) {
  return (
    <CmsBlockThemeContext.Provider value={palette}>
      {children}
    </CmsBlockThemeContext.Provider>
  );
}

export function useCmsBlockTheme(): CmsBlockPalette {
  return useContext(CmsBlockThemeContext);
}
