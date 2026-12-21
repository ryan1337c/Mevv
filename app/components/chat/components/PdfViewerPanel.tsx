"use client";

import {
  ChevronDown,
  Download,
  FileText,
  Maximize2,
  Minimize2,
  Share2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

export type PdfPreview = {
  url: string;
  fileName: string;
  fileSize: number | null;
};

type PdfViewerPanelProps = {
  pdf: PdfPreview;
  onClose: () => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
};

function HoverTooltip({
  label,
  align = "center",
}: {
  label: string;
  align?: "center" | "right";
}) {
  return (
    <span
      role="tooltip"
      className={
        "pointer-events-none absolute top-full z-30 mt-2 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-xs text-white opacity-0 shadow-md transition-opacity group-hover/tip:opacity-100 group-focus-visible/tip:opacity-100 dark:bg-gray-100 dark:text-gray-900 " +
        (align === "right" ? "right-0" : "left-1/2 -translate-x-1/2")
      }
    >
      {label}
    </span>
  );
}

function pdfViewerUrl(url: string): string {
  // Hide the browser PDF viewer's toolbar and thumbnail sidebar (Chrome, Edge).
  return url.split("#")[0] + "#toolbar=0&navpanes=0";
}

function formatFileSize(bytes: number | null): string {
  if (bytes == null) return "File size unavailable";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PdfViewerPanel({
  pdf,
  onClose,
  isExpanded = false,
  onToggleExpand,
}: PdfViewerPanelProps) {
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [shareLabel, setShareLabel] = useState("Share");
  const infoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isInfoOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (infoRef.current && !infoRef.current.contains(event.target as Node)) {
        setIsInfoOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [isInfoOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleDownload = async () => {
    try {
      const response = await fetch(pdf.url);
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = pdf.fileName.toLowerCase().endsWith(".pdf")
        ? pdf.fileName
        : pdf.fileName + ".pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      window.open(pdf.url, "_blank", "noopener,noreferrer");
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(pdf.url);
      setShareLabel("Link copied");
    } catch {
      setShareLabel("Couldn't copy");
    }
    setTimeout(() => setShareLabel("Share"), 2000);
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#faf9f7] [background-image:radial-gradient(#d6d3cd_1px,transparent_1.2px)] [background-size:14px_14px] dark:bg-[#1c1c1c] dark:[background-image:radial-gradient(#3a3a3a_1px,transparent_1.2px)]">
      <div className="flex items-center justify-between gap-3 border-b border-black/10 px-3 py-2 dark:border-white/10">
        <div ref={infoRef} className="relative min-w-0">
          <button
            type="button"
            onClick={() => setIsInfoOpen((open) => !open)}
            aria-expanded={isInfoOpen}
            className="flex max-w-full items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm text-gray-800 shadow-sm hover:bg-gray-200 dark:bg-[#2f2f2f] dark:text-gray-100 dark:shadow-none dark:hover:bg-[#3a3a3a]"
          >
            <FileText className="h-4 w-4 flex-shrink-0 text-red-500" />
            <span className="truncate">{pdf.fileName}</span>
            <ChevronDown
              className={`h-4 w-4 flex-shrink-0 transition-transform ${isInfoOpen ? "rotate-180" : ""}`}
            />
          </button>

          {isInfoOpen && (
            <div className="absolute left-0 top-full z-20 mt-2 w-56 rounded-xl border border-coral-100 bg-white p-3 text-sm shadow-lg dark:border-white/10 dark:bg-[#2f2f2f]">
              <p className="truncate font-medium text-gray-900 dark:text-gray-100">
                {pdf.fileName}
              </p>
              <div className="mt-2 flex items-center justify-between text-gray-600 dark:text-gray-300">
                <span>File size</span>
                <span>{formatFileSize(pdf.fileSize)}</span>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-shrink-0 items-center gap-2">
          <div className="flex items-center rounded-full bg-white shadow-sm dark:bg-[#2f2f2f] dark:shadow-none">
            <button
              type="button"
              onClick={handleShare}
              className="flex items-center gap-1.5 rounded-l-full px-3 py-1.5 text-sm text-gray-800 hover:bg-gray-200 dark:text-gray-100 dark:hover:bg-[#3a3a3a]"
            >
              <Share2 className="h-4 w-4" />
              <span>{shareLabel}</span>
            </button>
            <span className="h-4 w-px bg-gray-200 dark:bg-white/15" />
            <div className="group/tip relative flex">
              <button
                type="button"
                onClick={handleDownload}
                aria-label="Download PDF"
                className="flex h-8 w-9 items-center justify-center rounded-r-full text-gray-800 hover:bg-gray-200 dark:text-gray-100 dark:hover:bg-[#3a3a3a]"
              >
                <Download className="h-4 w-4" />
              </button>
              <HoverTooltip label="Download" />
            </div>
          </div>
          {onToggleExpand && (
            <div className="group/tip relative hidden md:flex">
              <button
                type="button"
                onClick={onToggleExpand}
                aria-label={isExpanded ? "Exit full view" : "Enter full view"}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-gray-800 shadow-sm hover:bg-gray-200 dark:bg-[#2f2f2f] dark:text-gray-100 dark:shadow-none dark:hover:bg-[#3a3a3a]"
              >
                {isExpanded ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
              <HoverTooltip
                label={isExpanded ? "Exit full view" : "Enter full view"}
              />
            </div>
          )}
          <div className="group/tip relative flex">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close PDF panel"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-gray-800 shadow-sm hover:bg-gray-200 dark:bg-[#2f2f2f] dark:text-gray-100 dark:shadow-none dark:hover:bg-[#3a3a3a]"
            >
              <X className="h-4 w-4" />
            </button>
            <HoverTooltip label="Close" align="right" />
          </div>
        </div>
      </div>

      <iframe
        src={pdfViewerUrl(pdf.url)}
        title={pdf.fileName}
        className="min-h-0 w-full flex-1 border-0 bg-white"
      />
    </div>
  );
}
