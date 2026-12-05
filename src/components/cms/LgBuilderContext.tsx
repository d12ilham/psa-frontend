"use client";

import React, { createContext, useContext } from "react";

interface LgBuilderContextValue {
  content: Record<string, unknown>;
  onNavigate: (pageType: string) => void;
  renderSectionExtras?: (sectionId: string) => React.ReactNode;
}

const LgBuilderContext = createContext<LgBuilderContextValue>({
  content: {},
  onNavigate: () => {},
});

export function LgBuilderProvider({
  value,
  children,
}: {
  value: LgBuilderContextValue;
  children: React.ReactNode;
}) {
  return (
    <LgBuilderContext.Provider value={value}>
      {children}
    </LgBuilderContext.Provider>
  );
}

export function useLgBuilderContent() {
  return useContext(LgBuilderContext);
}
