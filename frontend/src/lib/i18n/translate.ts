import { am } from "./am";
import type { Lang } from "./config";

export type TranslateVars = Record<string, string | number>;

/**
 * The English text is the key. Text without an Amharic entry (names, user
 * content, unknown API messages) is returned unchanged.
 */
export function translate(lang: Lang, text?: string | null, vars?: TranslateVars): string {
  if (!text) return "";
  const template = (lang === "am" ? am[text] : undefined) ?? text;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
}
