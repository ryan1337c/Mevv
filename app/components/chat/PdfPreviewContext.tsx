"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { PdfPreview } from "./components/PdfViewerPanel";

type SelectedPdfState = {
  chatId: string | null;
  pdf: PdfPreview;
};

type PdfPreviewContextValue = {
  selectedPdfState: SelectedPdfState | null;
  isPdfExpanded: boolean;
  openPdf: (chatId: string | null, pdf: PdfPreview) => void;
  closePdf: () => void;
  togglePdfExpand: () => void;
};

const PdfPreviewContext = createContext<PdfPreviewContextValue | null>(null);

export function PdfPreviewProvider({ children }: { children: ReactNode }) {
  const [selectedPdfState, setSelectedPdfState] =
    useState<SelectedPdfState | null>(null);
  const [isPdfExpanded, setIsPdfExpanded] = useState(false);

  const openPdf = useCallback((chatId: string | null, pdf: PdfPreview) => {
    setIsPdfExpanded(false);
    setSelectedPdfState({ chatId, pdf });
  }, []);

  const closePdf = useCallback(() => {
    setSelectedPdfState(null);
    setIsPdfExpanded(false);
  }, []);

  const togglePdfExpand = useCallback(() => {
    setIsPdfExpanded((expanded) => !expanded);
  }, []);

  const value = useMemo(
    () => ({
      selectedPdfState,
      isPdfExpanded,
      openPdf,
      closePdf,
      togglePdfExpand,
    }),
    [selectedPdfState, isPdfExpanded, openPdf, closePdf, togglePdfExpand],
  );

  return (
    <PdfPreviewContext.Provider value={value}>
      {children}
    </PdfPreviewContext.Provider>
  );
}

export function usePdfPreview() {
  const context = useContext(PdfPreviewContext);
  if (!context) {
    throw new Error("usePdfPreview must be used within PdfPreviewProvider");
  }
  return context;
}
