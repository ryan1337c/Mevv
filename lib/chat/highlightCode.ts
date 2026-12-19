import { escapeHtml } from "@/lib/inputLimits";
import type { LanguageRegistration } from "@shikijs/types";
import { createHighlighterCore, type HighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

const LIGHT_THEME = "light-plus";
const DARK_THEME = "dark-plus";
const PLAIN_LANGUAGES = new Set(["", "text", "txt", "plain", "plaintext"]);

const LANGUAGE_LOADERS = [
  () => import("@shikijs/langs/bash"),
  () => import("@shikijs/langs/c"),
  () => import("@shikijs/langs/cpp"),
  () => import("@shikijs/langs/csharp"),
  () => import("@shikijs/langs/css"),
  () => import("@shikijs/langs/dart"),
  () => import("@shikijs/langs/docker"),
  () => import("@shikijs/langs/go"),
  () => import("@shikijs/langs/html"),
  () => import("@shikijs/langs/java"),
  () => import("@shikijs/langs/javascript"),
  () => import("@shikijs/langs/json"),
  () => import("@shikijs/langs/jsx"),
  () => import("@shikijs/langs/kotlin"),
  () => import("@shikijs/langs/lua"),
  () => import("@shikijs/langs/markdown"),
  () => import("@shikijs/langs/php"),
  () => import("@shikijs/langs/powershell"),
  () => import("@shikijs/langs/python"),
  () => import("@shikijs/langs/r"),
  () => import("@shikijs/langs/ruby"),
  () => import("@shikijs/langs/rust"),
  () => import("@shikijs/langs/scala"),
  () => import("@shikijs/langs/scss"),
  () => import("@shikijs/langs/sql"),
  () => import("@shikijs/langs/swift"),
  () => import("@shikijs/langs/toml"),
  () => import("@shikijs/langs/tsx"),
  () => import("@shikijs/langs/typescript"),
  () => import("@shikijs/langs/vue"),
  () => import("@shikijs/langs/xml"),
  () => import("@shikijs/langs/yaml"),
] as const;

let highlighterPromise: Promise<HighlighterCore> | null = null;
let languageAliases: Record<string, string> = {};

function registerAliases(registrations: LanguageRegistration[]) {
  const aliases: Record<string, string> = {};
  for (const registration of registrations) {
    aliases[registration.name] = registration.name;
    for (const alias of registration.aliases ?? []) {
      aliases[alias] = registration.name;
    }
  }
  languageAliases = aliases;
}

async function getHighlighter(): Promise<HighlighterCore> {
  if (!highlighterPromise) {
    highlighterPromise = (async () => {
      const loaded = await Promise.all(LANGUAGE_LOADERS.map((load) => load()));
      const registrations = loaded.flatMap((module) => module.default);
      registerAliases(registrations);

      return createHighlighterCore({
        themes: [
          import("@shikijs/themes/light-plus"),
          import("@shikijs/themes/dark-plus"),
        ],
        langs: registrations,
        engine: createJavaScriptRegexEngine(),
      });
    })().catch((error) => {
      highlighterPromise = null;
      throw error;
    });
  }

  return highlighterPromise;
}

function resolveLanguage(language: string): string | null {
  const normalized = language.trim().toLowerCase();
  if (PLAIN_LANGUAGES.has(normalized)) {
    return null;
  }
  return languageAliases[normalized] ?? null;
}

export async function highlightCode(
  code: string,
  language: string,
): Promise<string> {
  try {
    if (PLAIN_LANGUAGES.has(language.trim().toLowerCase())) {
      return escapeHtml(code);
    }

    const highlighter = await getHighlighter();
    const resolved = resolveLanguage(language);
    if (!resolved) {
      return escapeHtml(code);
    }

    const html = highlighter.codeToHtml(code, {
      lang: resolved,
      themes: {
        light: LIGHT_THEME,
        dark: DARK_THEME,
      },
      defaultColor: false,
      structure: "inline",
    });

    // Inline Shiki uses <br> between lines; <pre> + Copy need real newlines.
    return html.replace(/<br\s*\/?>/g, "\n");
  } catch {
    return escapeHtml(code);
  }
}
