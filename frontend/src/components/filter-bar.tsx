"use client";

import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useI18n } from "@/hooks/use-i18n";

export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (value: string) => void; placeholder: string; className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden />
      <Input
        type="search" enterKeyHint="search" value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={t(placeholder)} aria-label={t(placeholder)} className="pl-9 rounded-lg"
      />
    </div>
  );
}

const LETTERS = Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ");

export const firstLetter = (name: string) => name.trim().charAt(0).toUpperCase();

/** A to Z buttons; letters that no name starts with cannot be chosen. An empty value means all. */
export function LetterFilter({ value, onChange, names, label, className }: {
  value: string; onChange: (value: string) => void; names: string[]; label: string; className?: string;
}) {
  const { t } = useI18n();
  const used = new Set(names.map(firstLetter));
  return (
    <div role="group" aria-label={t(label)} className={cn("grid grid-cols-9 gap-1 md:grid-cols-[repeat(14,minmax(0,1fr))] lg:max-w-5xl lg:grid-cols-[repeat(27,minmax(0,1fr))]", className)}>
      {["", ...LETTERS].map((letter) => (
        <Button
          key={letter} type="button" size="sm" variant={value === letter ? "default" : "outline"}
          aria-pressed={value === letter} disabled={letter !== "" && letter !== value && !used.has(letter)}
          onClick={() => onChange(letter)} className="h-9 min-w-0 rounded-lg px-0 text-xs"
        >
          {letter || t("All")}
        </Button>
      ))}
    </div>
  );
}

/** Search box and lists in one row on desktop; on phones the filters open in a bottom sheet. */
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
        type="button" variant="outline" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}
        className={cn("gap-2 rounded-lg md:hidden", !search && "w-full", active > 0 && "border-primary text-primary")}
      >
        <SlidersHorizontal className="w-4 h-4" /> {t("Filters")}{active > 0 && ` (${active})`}
      </Button>
      <div className="hidden md:contents [&>*]:min-w-0">
        {children}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined} className="md:hidden">
          <DialogHeader>
            <DialogTitle>{t("Filters")}{active > 0 && ` (${active})`}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 [&>*]:w-full [&>*]:max-w-none">
            {children}
          </div>
          <Button type="button" size="lg" className="w-full rounded-lg max-md:h-12" onClick={() => setOpen(false)}>
            {t("Close")}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
