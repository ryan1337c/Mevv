"use client";

import { useEffect, useId, useState } from "react";

import { highlightCode } from "@/lib/chat/highlightCode";

type ChatCodeBlockProps = {
  language: string;
  code: string;
};

export function ChatCodeBlock({ language, code }: ChatCodeBlockProps) {
  const blockId = useId();
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    highlightCode(code, language)
      .then((result) => {
        if (!cancelled) {
          setHtml(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHtml(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [code, language]);

  const highlighted = html?.includes("--shiki-light") ?? false;

  return (
    <div className="code-block border border-gray-200 dark:border-none rounded-lg overflow-hidden bg-gray-50 dark:bg-codeBgDark my-2">
      <div className="flex justify-between items-center px-3 py-0.5 border-b border-gray-200 dark:border-slate-600">
        <span className="text-xs text-gray-600 dark:text-textDark font-medium">{language}</span>
        <button
          type="button"
          className="copy-btn dark:bg-codeBgDark dark:text-textDark hover:bg-[#e5e7eb] dark:hover:bg-white/10"
          data-block-id={blockId}
        >
          Copy
        </button>
      </div>
      <div className="overflow-x-auto">
        <pre className="p-4">
          {html ? (
            <code
              id={blockId}
              className={`text-sm font-mono ${highlighted ? "shiki" : "text-gray-800 dark:text-textDark"}`}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <code
              id={blockId}
              className="text-sm font-mono text-gray-800 dark:text-textDark"
            >
              {code}
            </code>
          )}
        </pre>
      </div>
    </div>
  );
}
