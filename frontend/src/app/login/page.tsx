"use client";

import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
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
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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
      className="relative min-h-screen flex items-center justify-center p-4"
      style={{
        backgroundImage:
          'linear-gradient(rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.45)), url("/images/pexels-airlangga-35865722.jpg")',
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div className="relative w-full max-w-md">
        <div className="flex justify-center mb-6">
          <LanguageSwitcher />
        </div>

        {/* Header branding */}
        <div className="text-center mb-8">
          <Logo className="w-24 h-24 mx-auto mb-4 drop-shadow-lg" />
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">{t(SCHOOL_NAME)}</h1>
          <p className="text-white/90 text-sm mt-2">{t(SYSTEM_NAME)}</p>
          <p className="text-white/70 text-xs mt-2">{t("Prepare for Your Future")}</p>
        </div>

        <Card className="border border-white/20 shadow-2xl bg-white/10 backdrop-blur-md">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl text-center text-white">{t("Sign In")}</CardTitle>
            <CardDescription className="text-center text-white/80">
              {t("Enter your credentials to access your account")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/20 text-red-100 text-sm border border-red-400/30">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {t(error)}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="username" className="text-white">{t("Username")}</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
                  <Input
                    id="username"
                    placeholder={t("Enter your username")}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="pl-9 bg-white/20 border-white/30 text-white placeholder:text-white/50"
                    required
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-white">{t("Password")}</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
                  <Input
                    id="password"
                    type="password"
                    placeholder={t("Enter your password")}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9 bg-white/20 border-white/30 text-white placeholder:text-white/50"
                    required
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <Button type="submit" className="w-full bg-slate-800 hover:bg-slate-700 active:bg-slate-500" disabled={loading}>
                {loading ? t("Signing in...") : t("Sign In")}
              </Button>
            </form>

            <div className="mt-6 pt-4 border-t text-center">
              <p className="text-xs text-white/70">
                {t("Contact your administrator if you need account access")}
              </p>
              <ContactUs className="mt-2 text-white/90" />
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-white/50 text-xs mt-6">
          © {new Date().getFullYear()} {t(SCHOOL_NAME)} — {t("All rights reserved")}
        </p>
      </div>
    </div>
  );
}
