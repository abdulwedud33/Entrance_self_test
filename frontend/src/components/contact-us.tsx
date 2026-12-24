"use client";

import { Mail } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";
import { CONTACT_EMAIL, SCHOOL_NAME, SYSTEM_NAME } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export function ContactUs({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <p className={cn("flex flex-wrap items-center justify-center gap-x-1.5 text-xs", className)}>
      <Mail className="w-3.5 h-3.5" aria-hidden />
      <span>{t("Contact us")}:</span>
      <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold tap inline-flex items-center underline underline-offset-2 break-all">
        {CONTACT_EMAIL}
      </a>
    </p>
  );
}

export function SiteFooter({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <footer className={cn("shrink-0 mt-8 lg:mt-10 border-t px-4 py-4 lg:py-5 text-center text-xs text-muted-foreground space-y-1.5", className)}>
      <p>
        <strong>{t(SCHOOL_NAME)}</strong> · {t(SYSTEM_NAME)}
      </p>
      <ContactUs />
    </footer>
  );
}
