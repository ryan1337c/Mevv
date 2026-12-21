"use client";

import { FileText } from "lucide-react";

import type { MessageImage } from "../types";

type PdfFileCardProps = {
  file: MessageImage;
  onOpen?: (file: MessageImage) => void;
};

export function PdfFileCard({ file, onOpen }: PdfFileCardProps) {
  const fileName = file.file_name || "PDF document";

  return (
    <button
      type="button"
      onClick={() => onOpen?.(file)}
      className="flex w-full max-w-xs items-center gap-3 rounded-2xl border border-coral-100 bg-coral-50 px-3 py-2.5 text-left transition-colors hover:bg-coral-100 dark:border-white/10 dark:bg-[#2f2f2f] dark:hover:bg-[#3a3a3a]"
    >
      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-white dark:bg-[#1f1f1f]">
        <FileText className="h-5 w-5 text-red-500" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
          {fileName}
        </span>
        <span className="block text-xs text-gray-500 dark:text-gray-400">PDF</span>
      </span>
    </button>
  );
}