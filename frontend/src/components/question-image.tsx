"use client";

import { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Maximize2, X } from "lucide-react";
import { imageUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useI18n } from "@/hooks/use-i18n";

/** A question's picture. Tapping it opens it full screen; tapping again there enlarges it. */
export function QuestionImage({ id, alt, className }: { id?: string | null; alt: string; className?: string }) {
  const { t } = useI18n();
  const [loaded, setLoaded] = useState(false);
  const [large, setLarge] = useState(false);
  if (!id) return null;
  const src = imageUrl(id);

  return (
    <DialogPrimitive.Root onOpenChange={() => setLarge(false)}>
      <DialogPrimitive.Trigger
        aria-label={`${alt}: ${t("Open full screen")}`}
        className={cn("keep-in-print relative block max-w-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", !loaded && "min-h-40 w-full bg-muted")}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- needs the session cookie, so it cannot go through the optimiser */}
        <img
          src={src} alt={alt} loading="lazy" decoding="async" onLoad={() => setLoaded(true)} onError={() => setLoaded(true)}
          className={cn("max-h-80 max-w-full rounded-xl border bg-white", className)}
        />
        {loaded && (
          <span className="no-print absolute bottom-2 right-2 rounded-lg bg-slate-900/80 p-1.5 text-white" aria-hidden><Maximize2 className="h-4 w-4" /></span>
        )}
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content aria-describedby={undefined} className="fixed inset-0 z-[60] flex flex-col bg-background text-foreground focus:outline-none">
          <div className="safe-top flex shrink-0 items-center justify-between gap-3 border-b px-4 py-1.5">
            <DialogPrimitive.Title className="text-sm font-semibold">{alt}</DialogPrimitive.Title>
            <DialogPrimitive.Close aria-label={t("Close")} className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-accent"><X className="h-5 w-5" /></DialogPrimitive.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
            <button
              type="button" onClick={() => setLarge(!large)} aria-label={t(large ? "Make smaller" : "Make larger")}
              className={cn("no-press flex min-h-full items-center justify-center p-3", large ? "w-[250%] cursor-zoom-out" : "h-full w-full cursor-zoom-in")}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={alt} className={large ? "w-full" : "h-full w-full object-contain"} />
            </button>
          </div>
          <p className="safe-bottom shrink-0 border-t px-4 py-2 text-center text-xs text-muted-foreground">{t("Tap the picture to make it larger or smaller.")}</p>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
