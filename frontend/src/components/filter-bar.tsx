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
        placeholder={t(placeholder)} aria-label={t(placeholder)} className="pl-9 rounded-xl"
      />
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
        className={cn("gap-2 rounded-xl md:hidden", !search && "w-full", active > 0 && "border-primary text-primary")}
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
          <Button type="button" size="lg" className="w-full rounded-xl max-md:h-12" onClick={() => setOpen(false)}>
            {t("Close")}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
