"use client";

import { createContext, useCallback, useContext, useMemo, useState, ReactNode } from "react";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import "dayjs/locale/am";
import { Lang, LANG_COOKIE } from "@/lib/i18n/config";
import { translate, TranslateVars } from "@/lib/i18n/translate";

export type TranslateFn = (text?: string | null, vars?: TranslateVars) => string;

interface I18nContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: TranslateFn;
  /** Locale for Intl date formatting; undefined means the browser default. */
  dateLocale: string | undefined;
}

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({ initialLang, children }: { initialLang: Lang; children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const router = useRouter();

  // Set during render so children format their dates in the current language.
  dayjs.locale(lang);

  const setLang = useCallback((next: Lang) => {
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    setLangState(next);
    // Re-render the server layout so <html lang> and the page title follow.
    router.refresh();
  }, [router]);

  const value = useMemo<I18nContextType>(
    () => ({
      lang,
      setLang,
      t: (text, vars) => translate(lang, text, vars),
      dateLocale: lang === "am" ? "am-ET" : undefined,
    }),
    [lang, setLang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
