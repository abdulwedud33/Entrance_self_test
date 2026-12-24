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

  // The home-screen icon opens this page, also for people who are still signed in.
  useEffect(() => { if (user) router.replace(homeOf(user)); }, [user, router]);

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
    <div className="login-bg relative min-h-dvh flex items-center justify-center p-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="relative w-full max-w-md">
        <div className="flex justify-center mb-4 md:mb-6">
          <LanguageSwitcher />
        </div>

        {/* Header branding */}
        <div className="text-center mb-5 md:mb-8">
          <Logo className="w-16 h-16 md:w-24 md:h-24 mx-auto mb-3 md:mb-4 drop-shadow-lg" />
          <h1 className="text-xl sm:text-3xl font-bold text-white tracking-tight text-balance">{t(SCHOOL_NAME)}</h1>
          <p className="text-white/90 text-sm mt-1 md:mt-2">{t(SYSTEM_NAME)}</p>
        </div>

        <Card className="border border-white/25 shadow-2xl bg-slate-900/80 text-white">
          <CardHeader className="space-y-1 p-5 pb-4 md:p-6 md:pb-4">
            <CardTitle className="text-xl text-center text-white">{t("Sign In")}</CardTitle>
            <CardDescription className="text-center text-white/85">
              {t("Enter your credentials to access your account")}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 pt-0 md:p-6 md:pt-0">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-red-600/30 text-red-100 text-sm border border-red-400/40">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {t(error)}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="username" className="text-white">{t("Username")}</Label>
                <div className="relative">
                  <User className="pointer-events-none z-10 absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/70" />
                  <Input
                    id="username"
                    placeholder={t("Enter your username")}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="pl-9 bg-slate-950/60 border-white/30 text-white placeholder:text-white/70"
                    required
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-white">{t("Password")}</Label>
                <div className="relative text-white">
                  <Lock className="pointer-events-none z-10 absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/70" />
                  <Input
                    id="password"
                    type="password"
                    placeholder={t("Enter your password")}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9 bg-slate-950/60 border-white/30 text-white placeholder:text-white/70"
                    required
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.99]" disabled={loading}>
                {loading ? t("Signing in...") : t("Sign In")}
              </Button>
            </form>

            <div className="mt-5 pt-4 border-t border-white/20 text-center">
              <p className="text-xs text-white/90">
                {t("Forgot your password? Ask your teacher or the administrator to reset it.")}
              </p>
              <ContactUs className="mt-2 text-white/90" />
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-white/80 text-xs mt-4 md:mt-6">
          © {new Date().getFullYear()} {t(SCHOOL_NAME)} — {t("All rights reserved")}
        </p>
      </div>
    </div>
  );
}
