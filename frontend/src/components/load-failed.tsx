"use client";

import { createContext, Fragment, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CloudOff, RotateCw } from "lucide-react";
import { ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toaster";
import { homeOf, useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/hooks/use-i18n";

const FailContext = createContext<(err: Error) => void>(() => {});

/** Shown in place of a page that could not load. It tries again by itself when the internet comes back. */
export function LoadFailed({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const pathname = usePathname();
  useEffect(() => {
    window.addEventListener("online", onRetry);
    return () => window.removeEventListener("online", onRetry);
  }, [onRetry]);
  const home = user && homeOf(user);

  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center py-16 text-center md:py-24">
      <CloudOff className="h-10 w-10 text-muted-foreground" aria-hidden />
      <h1 className="mt-4 text-xl font-bold">{t("This page could not be loaded")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t(message)}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button className="gap-2 px-6" onClick={onRetry}><RotateCw className="h-4 w-4" /> {t("Try again")}</Button>
        {home && home !== pathname && <Button asChild variant="outline"><Link href={home}>{t("Return to Home")}</Link></Button>}
      </div>
    </div>
  );
}

/** Around every page: swaps it for the message above when it cannot load, and starts it afresh to try again. */
export function LoadBoundary({ children }: { children: React.ReactNode }) {
  const { refresh } = useAuth();
  const pathname = usePathname();
  const [failed, setFailed] = useState<{ pathname: string; message: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  const fail = useCallback((err: Error) => {
    setFailed({ pathname, message: err.message });
    // Signed out in the meantime: checking the user again leads to the sign-in page.
    if (err instanceof ApiError && err.status === 401) void refresh();
  }, [pathname, refresh]);
  const retry = useCallback(() => { setFailed(null); setAttempt((n) => n + 1); }, []);

  if (failed?.pathname === pathname) return <LoadFailed message={failed.message} onRetry={retry} />;
  return <FailContext.Provider value={fail}><Fragment key={attempt}>{children}</Fragment></FailContext.Provider>;
}

/**
 * What a page does when its data does not arrive. With nothing to show yet, the page makes way for "Try again".
 * When `loaded` is true the page stays as it is and only a message appears.
 */
export function useLoadFailed(loaded: boolean) {
  const { toast } = useToast();
  const fail = useContext(FailContext);
  const latest = useRef({ loaded, fail });
  latest.current = { loaded, fail };
  return useCallback((err: Error) => {
    if (latest.current.loaded) toast({ title: "Error", description: err.message, variant: "destructive" });
    else latest.current.fail(err);
  }, [toast]);
}
