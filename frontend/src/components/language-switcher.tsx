"use client";

import { Languages } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";
import { LANGUAGES } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/**
 * Full names on the dark login page; `compact` shows EN / AM on the light pages after login.
 * Small on phones, where `after:` keeps the area that reacts to a finger 40px high.
 */
export function LanguageSwitcher({ className, compact }: { className?: string; compact?: boolean }) {
  const { lang, setLang, t } = useI18n();
  const dark = !compact;

  return (
    <div
      role="group"
      aria-label={t("Language")}
      className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border p-1 max-lg:gap-0 max-lg:p-0.5", dark ? "border-white/30 bg-black/40 backdrop-blur-md" : "bg-card", className)}
    >
      <Languages className={cn("w-4 h-4", dark ? "mx-2 text-white/80 max-lg:ml-1.5 max-lg:mr-1 max-lg:h-3.5 max-lg:w-3.5" : "ml-1.5 mr-0.5 text-muted-foreground max-sm:hidden")} aria-hidden />
      {LANGUAGES.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          lang={value}
          aria-label={label}
          title={label}
          aria-pressed={lang === value}
          onClick={() => setLang(value)}
          className={cn(
            "relative rounded-full font-semibold max-lg:min-h-7 max-lg:after:absolute max-lg:after:-inset-y-1.5 max-lg:after:inset-x-0 transition-colors focus:outline-none focus-visible:ring-2",
            dark ? "px-3 py-1.5 text-sm lg:min-h-10 max-lg:px-2.5 max-lg:py-0 max-lg:text-xs focus-visible:ring-white" : "px-2.5 py-1 text-xs max-lg:min-w-9 max-lg:px-1.5 max-lg:py-0 max-lg:text-[11px] focus-visible:ring-ring",
            lang === value
              ? dark ? "bg-white text-slate-900" : "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
              : dark ? "text-white hover:bg-white/20" : "text-muted-foreground hover:bg-muted"
          )}
        >
          {compact ? value.toUpperCase() : label}
        </button>
      ))}
    </div>
  );
}
