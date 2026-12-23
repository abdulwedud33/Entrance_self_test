"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, ClipboardList, Calendar, MessageSquare, LogOut, Menu, Trophy, UserCog, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { SiteFooter } from "@/components/contact-us";
import { SCHOOL_NAME } from "@/lib/i18n/config";
import { useI18n } from "@/hooks/use-i18n";

const navItems = [
  { href: "/student", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/student/exam", label: "Take Exam", icon: ClipboardList },
  { href: "/student/results", label: "My Results", icon: Trophy },
  { href: "/student/progress", label: "My Progress", icon: TrendingUp },
  { href: "/student/events", label: "Events", icon: Calendar },
  { href: "/student/feedback", label: "Feedback", icon: MessageSquare },
  { href: "/profile", label: "Profile", icon: UserCog, exact: true },
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && (!user || user.role !== "STUDENT")) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={cn(
        "fixed top-0 left-0 h-full w-64 bg-white border-r flex flex-col z-30 transition-transform duration-200 shadow-sm",
        "lg:translate-x-0 lg:sticky lg:h-screen lg:shrink-0 lg:z-auto",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 border-b flex items-center gap-3">
          <Logo />
          <div>
            <p className="font-extrabold text-sm leading-tight tracking-tight">{t(SCHOOL_NAME)}</p>
            <p className="text-[10px] uppercase font-bold text-muted-foreground mt-1 tracking-widest text-indigo-600">{t("Student Portal")}</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {navItems.map(({ href, label, icon: Icon, exact }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200",
                isActive(href, exact)
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-200 translate-x-1"
                  : "text-muted-foreground hover:bg-slate-50 hover:text-indigo-600 hover:translate-x-1"
              )}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {t(label)}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t bg-slate-50/50">
          <div className="flex flex-col gap-0.5 px-3 py-2 mb-2">
            <p className="text-sm font-bold text-slate-800 tracking-tight">{user.student?.fullName || user.username}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">{t("Grade 12 Student")}</p>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-red-500 hover:bg-red-50 hover:text-red-600 rounded-xl font-bold text-xs"
            onClick={logout}
          >
            <LogOut className="w-4 h-4" />
            {t("SIGN OUT")}
          </Button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <header className="shrink-0 bg-white/80 backdrop-blur-md border-b px-4 lg:px-8 py-2 flex items-center gap-3 z-10">
          <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5" />
          </button>
          <Logo className="w-7 h-7 lg:hidden" />
          <span className="font-bold text-sm tracking-tight lg:hidden">{t(SCHOOL_NAME)}</span>
          <LanguageSwitcher compact className="ml-auto" />
        </header>

        <main className="flex-1 p-4 lg:p-10 overflow-auto flex flex-col scroll-smooth">
          <div className="max-w-5xl w-full mx-auto grow shrink-0">
            {children}
          </div>
          <SiteFooter />
        </main>
      </div>
    </div>
  );
}
