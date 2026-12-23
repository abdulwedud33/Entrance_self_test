"use client";

import { Languages } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";
import { LANGUAGES } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { lang, setLang, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t("Language")}
      className={cn("inline-flex items-center gap-1 rounded-full border border-white/30 bg-black/40 p-1 backdrop-blur-md", className)}
    >
      <Languages className="w-4 h-4 text-white/80 mx-2" aria-hidden />
      {LANGUAGES.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          lang={value}
          aria-pressed={lang === value}
          onClick={() => setLang(value)}
          className={cn(
            "rounded-full px-3 py-1.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white",
            lang === value ? "bg-white text-slate-900" : "text-white hover:bg-white/20"
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
