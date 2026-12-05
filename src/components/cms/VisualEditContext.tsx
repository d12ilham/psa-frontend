"use client";

import React, { createContext, useContext } from "react";
import { Pencil } from "lucide-react";
import { useLgBuilderContent } from "@/components/cms/LgBuilderContext";
import { getHiddenSections } from "@/lib/lgCustomBlocks";

export interface VisualEditContextValue {
  enabled: boolean;
  activeSectionId: string | null;
  onSelectSection: (sectionId: string) => void;
}

export const VisualEditContext = createContext<VisualEditContextValue>({
  enabled: false,
  activeSectionId: null,
  onSelectSection: () => {},
});

export function useVisualEdit() {
  return useContext(VisualEditContext);
}

export function VisualEditProvider({
  enabled = true,
  activeSectionId,
  onSelectSection,
  children,
}: {
  enabled?: boolean;
  activeSectionId: string | null;
  onSelectSection: (sectionId: string) => void;
  children: React.ReactNode;
}) {
  return (
    <VisualEditContext.Provider
      value={{ enabled, activeSectionId, onSelectSection }}
    >
      {children}
    </VisualEditContext.Provider>
  );
}

export function EditableBlock({
  sectionId,
  label,
  interactive = false,
  className = "",
  children,
}: {
  sectionId: string;
  label: string;
  interactive?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const { enabled, activeSectionId, onSelectSection } = useVisualEdit();
  const { content, renderSectionExtras } = useLgBuilderContent();

  if (getHiddenSections(content).includes(sectionId)) {
    return null;
  }

  const extras = renderSectionExtras ? renderSectionExtras(sectionId) : null;

  if (!enabled) {
    return className ? (
      <div className={className}>
        {children}
        {extras}
      </div>
    ) : (
      <>
        {children}
        {extras}
      </>
    );
  }

  const isActive = activeSectionId === sectionId;

  return (
    <div
      data-visual-section={sectionId}
      onClickCapture={
        interactive
          ? undefined
          : (e) => {
              e.preventDefault();
              e.stopPropagation();
              onSelectSection(sectionId);
            }
      }
      className={`relative group/vblock rounded-2xl transition-all duration-150 ${
        interactive ? "" : "cursor-pointer"
      } ${
        isActive
          ? "ring-2 ring-[#046D2A] ring-offset-2 ring-offset-[#FAF8F4]"
          : "hover:ring-2 hover:ring-[#8AC900] hover:ring-offset-2 hover:ring-offset-[#FAF8F4]"
      } ${className}`}
    >
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onSelectSection(sectionId);
        }}
        className={`absolute top-2.5 right-2.5 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold shadow-md transition-all cursor-pointer ${
          isActive
            ? "bg-[#046D2A] text-white opacity-100 scale-100"
            : interactive
              ? "bg-[#252D02]/90 text-white hover:bg-[#046D2A] opacity-95 group-hover/vblock:opacity-100"
              : "bg-[#252D02]/90 text-white hover:bg-[#046D2A] opacity-0 group-hover/vblock:opacity-100"
        }`}
        title={`Edit ${label}`}
      >
        <Pencil className="w-3 h-3" />
        <span>{isActive ? `Editing: ${label}` : `Edit ${label}`}</span>
      </button>
      {children}
      {extras}
    </div>
  );
}
