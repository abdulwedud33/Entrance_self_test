"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/use-i18n";

interface InstallEvent extends Event {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
}

// Android offers installation once, soon after the first page loads, so it is kept until the menu needs it.
let offer: InstallEvent | null = null;

/** Lives in the root layout and remembers the browser's offer. */
export function InstallListener() {
  useEffect(() => {
    const keep = (e: Event) => { e.preventDefault(); offer = e as InstallEvent; };
    const clear = () => { offer = null; };
    window.addEventListener("beforeinstallprompt", keep);
    window.addEventListener("appinstalled", clear);
    return () => {
      window.removeEventListener("beforeinstallprompt", keep);
      window.removeEventListener("appinstalled", clear);
    };
  }, []);
  return null;
}

/** "Add to Home Screen": a button on Android, a hint on iPhones, nothing once installed. */
export function InstallApp() {
  const { t } = useI18n();
  const [mode, setMode] = useState<"button" | "hint" | null>(null);

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    if (offer) setMode("button");
    else if (/iPhone|iPad|iPod/.test(navigator.userAgent)) setMode("hint");
  }, []);

  if (mode === "hint") {
    return <p className="text-sm text-muted-foreground">{t("To open this like an app, tap Share in Safari, then “Add to Home Screen”.")}</p>;
  }
  if (mode !== "button") return null;
  return (
    <Button
      variant="outline" className="w-full gap-2 rounded-lg"
      onClick={async () => { const event = offer; offer = null; setMode(null); await event?.prompt(); }}
    >
      <Download className="w-4 h-4" /> {t("Add to Home Screen")}
    </Button>
  );
}
