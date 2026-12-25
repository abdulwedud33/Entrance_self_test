"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { LogOut, LucideIcon, Menu } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/hooks/use-i18n";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Logo } from "@/components/logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { InstallApp } from "@/components/install-app";
import { SiteFooter } from "@/components/contact-us";
import { SCHOOL_NAME } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { Bone, PageSkeleton } from "@/components/skeletons";
import { LoadBoundary, LoadFailed } from "@/components/load-failed";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  /** Heading above this item in the sidebar. Items of one group stand together in the list. */
  group: string;
  /** Short name in the bottom bar on phones. Items without it are listed under "More". */
  tab?: string;
}

export interface AppShellProps {
  role: "STUDENT" | "INSTRUCTOR" | "ADMIN";
  /** Name of the portal, under the school name. */
  portal: string;
  /** Shown under the name of the signed-in user. */
  roleLabel: string;
  nav: NavItem[];
  mainClassName?: string;
  contentClassName: string;
  /** Hides the menus on small screens, for a running exam. */
  focus?: boolean;
  /** It is not known yet whose menu this is: grey bars stand for its words. */
  unknown?: boolean;
  children: React.ReactNode;
}

/** Sidebar on wide screens; slim header and bottom tab bar on phones and tablets. */
export function AppShell({
  role, portal, roleLabel, nav, mainClassName, contentClassName, focus, unknown, children,
}: AppShellProps) {
  const { t } = useI18n();
  const { user, loading, failed, logout, retry } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && (user || !failed) && user?.role !== role) router.push("/login");
  }, [user, loading, failed, router, role]);

  // The page scrolls inside <main>, which stays when the page changes.
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => { mainRef.current?.scrollTo(0, 0); }, [pathname]);

  const isActive = ({ href, exact }: NavItem) => (exact ? pathname === href : pathname.startsWith(href));
  const tabs = nav.filter((item) => item.tab);
  const rest = nav.filter((item) => !item.tab);
  const groups = [...new Set(nav.map((item) => item.group))];
  // The menu is the same for everyone in a portal, so it shows before the user is known.
  const ready = !loading && user;
  const name = user?.student?.fullName ?? user?.fullName ?? user?.username;
  const word = (text?: string) => (unknown ? <Bone className="w-10 lg:w-24" /> : t(text));
  const icon = (item: NavItem, className: string, strokeWidth?: number) =>
    unknown ? <Bone className={cn(className, "shrink-0")} /> : <item.icon className={cn(className, "shrink-0")} strokeWidth={strokeWidth} />;
  const tabStyle = (active: boolean) => cn(
    "flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[11px] font-semibold leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
    active ? "text-primary" : "text-muted-foreground"
  );

  const account = (
    <>
      <div className="flex items-center gap-3 px-3 py-2 mb-2">
        <div className="w-9 h-9 shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-bold">
          {name?.[0]?.toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold truncate">{name ?? <Bone className="w-28" />}</p>
          <p className="text-xs text-muted-foreground">{word(roleLabel)}</p>
        </div>
      </div>
      <Button
        variant="ghost"
        className="w-full justify-start gap-3 text-destructive hover:bg-destructive/10 hover:text-destructive font-semibold"
        onClick={logout}
      >
        <LogOut className="w-4 h-4" />
        {t("Sign out")}
      </Button>
    </>
  );

  return (
    <div className="safe-x min-h-dvh bg-background text-foreground flex">
      <aside className="hidden lg:flex sticky top-0 h-screen w-64 shrink-0 flex-col border-r bg-card">
        <div className="p-6 border-b flex items-center gap-3">
          <Logo />
          <div>
            <p className="font-bold text-sm leading-tight">{t(SCHOOL_NAME)}</p>
            <p className="text-xs font-semibold mt-1 text-primary">{word(portal)}</p>
          </div>
        </div>
        <nav aria-label={t("Menu")} className="flex-1 p-4 space-y-4 overflow-y-auto">
          {groups.map((group) => (
            <div key={group} role="group" aria-label={t(group)} className="space-y-1">
              <p aria-hidden className="px-4 pb-0.5 text-xs font-semibold text-muted-foreground">{word(group)}</p>
              {nav.filter((item) => item.group === group).map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors",
                    isActive(item)
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  {icon(item, "w-4 h-4")}
                  {word(item.label)}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="p-4 border-t bg-muted/20">{account}</div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 h-dvh overflow-hidden">
        <header className={cn("safe-top shrink-0 bg-card border-b px-4 lg:px-8 py-0.5 lg:py-2 flex items-center gap-2 lg:gap-2.5 z-10", focus && "max-md:hidden")}>
          <Logo className="w-7 h-7 lg:hidden" />
          <span className="min-w-0 line-clamp-3 text-[10px] sm:text-xs font-bold leading-tight lg:hidden">{t(SCHOOL_NAME)}</span>
          <div className="ml-auto flex shrink-0 items-center gap-0.5 lg:gap-1.5">
            <ThemeToggle />
            <LanguageSwitcher compact />
          </div>
        </header>

        <main ref={mainRef} className={cn("flex-1 min-h-0 overflow-auto flex flex-col", mainClassName)}>
          <div className={cn("w-full mx-auto grow shrink-0", contentClassName)}>
            {ready ? <LoadBoundary>{children}</LoadBoundary>
            : failed ? <LoadFailed message={failed} onRetry={retry} />
            : <PageSkeleton />}
          </div>
          <SiteFooter className={focus ? "max-md:hidden" : undefined} />
        </main>

        {!focus && (
          <nav aria-label={t("Menu")} className="no-print safe-bottom shrink-0 border-t bg-card lg:hidden">
            <div className="mx-auto grid max-w-xl" style={{ gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))` }}>
              {tabs.map((item) => (
                <Link key={item.href} href={item.href} aria-current={isActive(item) ? "page" : undefined} className={tabStyle(isActive(item))}>
                  {icon(item, "w-5 h-5", isActive(item) ? 2.5 : 2)}
                  <span className="max-w-full truncate">{word(item.tab)}</span>
                </Link>
              ))}
              <button type="button" aria-haspopup="dialog" onClick={() => setMenuOpen(true)} className={tabStyle(rest.some(isActive))}>
                <Menu className="w-5 h-5" />
                <span className="max-w-full truncate">{t("More")}</span>
              </button>
            </div>
          </nav>
        )}
      </div>

      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogContent className="lg:hidden">
          <DialogHeader>
            <DialogTitle className="text-left">{t("Menu")}</DialogTitle>
            <DialogDescription className="text-left">{t(portal)}</DialogDescription>
          </DialogHeader>
          <nav aria-label={t("Menu")} className="grid grid-cols-2 gap-2">
            {rest.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                aria-current={isActive(item) ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center gap-2.5 rounded-lg border px-3 py-2 text-sm font-semibold leading-tight",
                  isActive(item) ? "border-primary bg-primary/10 text-primary" : "text-foreground"
                )}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                {t(item.label)}
              </Link>
            ))}
          </nav>
          <InstallApp />
          <div className="border-t pt-3">{account}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
