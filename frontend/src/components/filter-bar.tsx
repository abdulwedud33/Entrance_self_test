"use client";

import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useI18n } from "@/hooks/use-i18n";

export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (value: string) => void; placeholder: string; className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cn("relative", className)}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden />
      <Input
        type="search" enterKeyHint="search" value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={t(placeholder)} aria-label={t(placeholder)} className="pl-9 rounded-xl"
      />
    </div>
  );
}

/** Search box and lists in one row; on phones the lists open with a "Filters" button. */
export function FilterBar({ search, active, children }: {
  search?: React.ComponentProps<typeof SearchInput>;
  /** How many lists are in use, shown on the button. */
  active: number;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div className="no-print flex flex-wrap gap-2">
      {search && <SearchInput {...search} className="min-w-0 grow basis-40 md:basis-56" />}
      <Button
        type="button" variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}
        className={cn("gap-2 rounded-xl md:hidden", !search && "w-full", active > 0 && "border-primary text-primary")}
      >
        <SlidersHorizontal className="w-4 h-4" /> {t("Filters")}{active > 0 && ` (${active})`}
      </Button>
      <div className={cn("w-full grid-cols-2 gap-2 md:contents [&>*]:min-w-0 [&>*]:max-md:w-full [&>*]:max-md:max-w-none", open ? "grid" : "hidden")}>
        {children}
      </div>
    </div>
  );
}
