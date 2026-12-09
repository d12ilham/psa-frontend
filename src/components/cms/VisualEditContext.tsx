"use client";

import React, { createContext, useContext } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { useLgBuilderContent } from "@/components/cms/LgBuilderContext";
import { getHiddenSections } from "@/lib/lgCustomBlocks";

export interface StateEditorFocusTarget {
  subTab: "national" | "state" | "compare" | "order";
  stateCode?: string;
  section?: string;
  openSpreadsheet?: "national" | "osl" | "compare";
  nonce: number;
}

export interface VisualEditContextValue {
  enabled: boolean;
  activeSectionId: string | null;
  onSelectSection: (sectionId: string) => void;
  onHideSection?: (sectionId: string) => void;
  onRequestAddSection?: (
    anchorId: string,
    placement: "before" | "after",
    insertBeforeSectionId?: string
  ) => void;
  onRequestAddElement?: (sectionId: string, colIndex?: number) => void;
  onStateCanvasContextChange?: (ctx: {
    subTab: "national" | "state" | "compare";
    stateCode?: string;
  }) => void;
  onFocusStateEditor?: (target: StateEditorFocusTarget) => void;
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
  onHideSection,
  onRequestAddSection,
  onRequestAddElement,
  onStateCanvasContextChange,
  onFocusStateEditor,
  children,
}: {
  enabled?: boolean;
  activeSectionId: string | null;
  onSelectSection: (sectionId: string) => void;
  onHideSection?: (sectionId: string) => void;
  onRequestAddSection?: (
    anchorId: string,
    placement: "before" | "after",
    insertBeforeSectionId?: string
  ) => void;
  onRequestAddElement?: (sectionId: string, colIndex?: number) => void;
  onStateCanvasContextChange?: (ctx: {
    subTab: "national" | "state" | "compare";
    stateCode?: string;
  }) => void;
  onFocusStateEditor?: (target: StateEditorFocusTarget) => void;
  children: React.ReactNode;
}) {
  return (
    <VisualEditContext.Provider
      value={{
        enabled,
        activeSectionId,
        onSelectSection,
        onHideSection,
        onRequestAddSection,
        onRequestAddElement,
        onStateCanvasContextChange,
        onFocusStateEditor,
      }}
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
  const { enabled, activeSectionId, onSelectSection, onHideSection } =
    useVisualEdit();
  const { content, renderSectionExtras } = useLgBuilderContent();

  if (getHiddenSections(content).includes(sectionId)) {
    return null;
  }

  const extras = renderSectionExtras ? renderSectionExtras(sectionId) : null;
  const canHide =
    Boolean(onHideSection) &&
    sectionId !== "footnotes" &&
    sectionId !== "nav_ctas";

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
              const targetEl = e.target as HTMLElement | null;
              if (targetEl?.closest("[data-visual-edit-controls='true']")) {
                return;
              }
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
      <div
        data-visual-edit-controls="true"
        className={`absolute top-2.5 right-2.5 z-30 flex items-center gap-1 transition-all ${
          isActive
            ? "opacity-100 scale-100"
            : interactive
              ? "opacity-95 group-hover/vblock:opacity-100"
              : "opacity-0 group-hover/vblock:opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onSelectSection(sectionId);
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold shadow-md transition-colors cursor-pointer ${
            isActive
              ? "bg-[#046D2A] text-white"
              : "bg-[#252D02]/90 text-white hover:bg-[#046D2A]"
          }`}
          title={`Edit ${label}`}
        >
          <Pencil className="w-3 h-3" />
          <span>{isActive ? `Editing: ${label}` : `Edit ${label}`}</span>
        </button>
        {canHide && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onHideSection?.(sectionId);
            }}
            className="p-1.5 rounded-full bg-[#252D02]/85 hover:bg-red-700 text-white shadow-md transition-colors cursor-pointer"
            title={`Remove ${label} from page`}
            aria-label={`Remove ${label} from page`}
          >
            <Trash2 className="w-3 h-3" />
          </button>
        )}
      </div>
      {children}
      {extras}
    </div>
  );
}
