"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { homeOf, useAuth } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock, User, AlertCircle } from "lucide-react";
import { Logo } from "@/components/logo";
import { ContactUs } from "@/components/contact-us";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { SCHOOL_NAME, SYSTEM_NAME } from "@/lib/i18n/config";
import { useI18n } from "@/hooks/use-i18n";

export default function LoginPage() {
  const { t } = useI18n();
  const { user, login } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [typing, setTyping] = useState(false);

  // The home-screen icon opens this page, also for people who are still signed in.
  useEffect(() => { if (user) router.replace(homeOf(user)); }, [user, router]);

  // Phones: fold the heading while the keyboard is open (see .login-fold), also when it is closed without leaving the field.
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    let open = false;
    const onResize = () => {
      const nowOpen = window.innerHeight - view.height > 120;
      if (open && !nowOpen) setTyping(false);
      open = nowOpen;
      // The browser may have scrolled for the place where the field was before it slid up.
      const field = document.activeElement;
      if (nowOpen && field instanceof HTMLInputElement && field.getBoundingClientRect().bottom + window.scrollY < view.height) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };
    view.addEventListener("resize", onResize);
    return () => view.removeEventListener("resize", onResize);
  }, []);

  const typingProps = {
    onFocus: () => setTyping(true),
    onClick: () => setTyping(true),
    onBlur: (e: React.FocusEvent) => { if (!(e.relatedTarget instanceof HTMLInputElement)) setTyping(false); },
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-typing={typing}
      data-error={!!error}
      className="login-bg relative min-h-svh flex flex-col items-center md:justify-center px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] md:py-4"
    >
      <div className="login-space" />
      <div className="relative w-full max-w-md">
        <div className="login-fold max-md:-mt-2">
          <div className="max-md:pt-2">
            <div className="flex items-center justify-center gap-2 mb-3 md:mb-6">
              <LanguageSwitcher />
              <ThemeToggle className="relative lg:h-[50px] lg:w-[50px] max-lg:h-[34px] max-lg:min-h-0 max-lg:w-[34px] max-lg:min-w-0 max-lg:after:absolute max-lg:after:-inset-1 border border-white/30 bg-black/40 text-white backdrop-blur-md hover:bg-white/20 hover:text-white" />
            </div>

            {/* Header branding */}
            <div className="login-brand text-center mb-4 md:mb-8">
              <Logo className="login-logo w-12 h-12 md:w-24 md:h-24 mx-auto mb-2 md:mb-4 drop-shadow-lg" />
              <h1 className="text-base max-[359px]:text-[13px] sm:text-3xl font-bold text-white tracking-tight text-balance">{t(SCHOOL_NAME)}</h1>
              <p className="login-system text-white/90 text-xs sm:text-sm mt-0.5 md:mt-2">{t(SYSTEM_NAME)}</p>
            </div>
          </div>
        </div>

        <Card className="border border-white/25 shadow-2xl bg-white/95 text-slate-900 dark:bg-slate-900/80 dark:text-white">
          <CardHeader className="login-title space-y-1 px-5 pt-4 pb-3 md:p-6 md:pb-4">
            <CardTitle className="text-xl text-center">{t("Sign In")}</CardTitle>
            <CardDescription className="text-center text-slate-600 dark:text-white/85 max-md:hidden">
              {t("Enter your credentials to access your account")}
            </CardDescription>
          </CardHeader>
          <CardContent className="login-form p-5 pt-0 max-md:pb-3 md:p-6 md:pt-0">
            <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4">
              {error && (
                <div className="flex items-center gap-2 px-3 py-2 md:p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200 dark:bg-red-600/30 dark:text-red-100 dark:border-red-400/40">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {t(error)}
                </div>
              )}

              <div className="space-y-1.5 md:space-y-2">
                <Label htmlFor="username">{t("Username")}</Label>
                <div className="relative">
                  <User className="pointer-events-none z-10 absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-white/70" />
                  <Input
                    id="username"
                    placeholder={t("Enter your username")}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="pl-9 bg-white border-slate-300 text-slate-900 placeholder:text-slate-500 dark:bg-slate-950/60 dark:border-white/30 dark:text-white dark:placeholder:text-white/70"
                    required
                    enterKeyHint="next"
                    onKeyDown={(e) => {
                      if (e.key !== "Enter" || password) return;
                      e.preventDefault();
                      document.getElementById("password")?.focus();
                    }}
                    {...typingProps}
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </div>
              </div>

              <div className="space-y-1.5 md:space-y-2">
                <Label htmlFor="password">{t("Password")}</Label>
                <div className="relative">
                  <Lock className="pointer-events-none z-10 absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-white/70" />
                  <Input
                    id="password"
                    type="password"
                    placeholder={t("Enter your password")}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9 bg-white border-slate-300 text-slate-900 placeholder:text-slate-500 dark:bg-slate-950/60 dark:border-white/30 dark:text-white dark:placeholder:text-white/70"
                    required
                    enterKeyHint="go"
                    {...typingProps}
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.99]" disabled={loading}>
                {loading ? t("Signing in...") : t("Sign In")}
              </Button>
            </form>

            <div className="mt-4 pt-3 md:mt-5 md:pt-4 border-t border-slate-200 dark:border-white/20 text-center">
              <p className="login-note text-xs text-slate-600 dark:text-white/90">
                {t("Forgot your password? Ask your teacher or the administrator to reset it.")}
              </p>
              <ContactUs className="mt-0.5 md:mt-2 max-[359px]:[&>span]:sr-only text-slate-600 dark:text-white/90" />
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-white/80 text-xs md:mt-6 max-md:hidden">
          © {new Date().getFullYear()} {t(SCHOOL_NAME)} — {t("All rights reserved")}
        </p>
      </div>
      <div className="login-space" />
    </div>
  );
}
