"use client";

import Link from "next/link";
import { Logo } from "@/components/logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { SiteFooter } from "@/components/contact-us";
import { SCHOOL_NAME } from "@/lib/i18n/config";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authApi, ApiError } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toaster";
import { ArrowLeft, ShieldCheck, UserCog, KeyRound } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";

export default function ProfilePage() {
  const { t } = useI18n();
  const { user, loading, refresh } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [newUsername, setNewUsername] = useState("");
  const [usernameLoading, setUsernameLoading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
      return;
    }
    if (user?.username) {
      setNewUsername(user.username);
    }
  }, [loading, user, router]);

  const getDashboardPath = () => {
    if (!user) return "/login";
    if (user.role === "ADMIN") return "/admin";
    if (user.role === "INSTRUCTOR") return "/instructor";
    return "/student";
  };

  const handleUsernameUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const username = newUsername.trim();
    if (username.length < 3) {
      toast({ title: "Validation Error", description: "Username must be at least 3 characters", variant: "destructive" });
      return;
    }

    if (username === user.username) {
      toast({ title: "No Change", description: "Please enter a different username" });
      return;
    }

    setUsernameLoading(true);
    try {
      await authApi.updateProfile({ username });
      await refresh();
      toast({ title: "Success", description: "Username updated successfully" });
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "Failed to update username";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setUsernameLoading(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword.length < 6) {
      toast({ title: "Validation Error", description: "Password must be at least 6 characters", variant: "destructive" });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({ title: "Validation Error", description: "Confirm password does not match", variant: "destructive" });
      return;
    }

    setPasswordLoading(true);
    try {
      await authApi.updateProfile({ password: newPassword, currentPassword });
      await refresh();
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({ title: "Success", description: "Password updated successfully" });
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "Failed to update password";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setPasswordLoading(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-slate-50/60 dark:bg-background p-4 pt-[max(1rem,env(safe-area-inset-top))] md:p-8">
      <div className="max-w-3xl mx-auto space-y-4 md:space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-4 font-bold text-sm">
              <Logo className="w-8 h-8" /> {t(SCHOOL_NAME)}
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-2">
              <UserCog className="w-7 h-7 text-primary" /> {t("Profile Settings")}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {t("Manage your account username and password securely.")}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 max-sm:w-full">
            {!user.mustChangePassword && (
              <Link href={getDashboardPath()}>
                <Button variant="outline" className="gap-2">
                  <ArrowLeft className="w-4 h-4" /> {t("Back to Dashboard")}
                </Button>
              </Link>
            )}
            <div className="flex items-center gap-1.5">
              <ThemeToggle />
              <LanguageSwitcher compact />
            </div>
          </div>
        </div>

        {user.mustChangePassword && (
          <p role="alert" className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm font-semibold text-amber-900 dark:text-amber-200">
            {t("Please set a new password before you continue.")}
          </p>
        )}

        <Card className="border-0 shadow-sm rounded-2xl">
          <CardHeader className="p-4 md:p-6">
            <CardTitle className="text-lg flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /> {t("Account Overview")}
            </CardTitle>
            <CardDescription>
              {t("You are signed in as")} <span className="font-semibold">{user.username}</span> ({t(user.role)}).
            </CardDescription>
          </CardHeader>
        </Card>

        {!user.mustChangePassword && <Card className="border-0 shadow-sm rounded-2xl">
          <CardHeader className="p-4 md:p-6">
            <CardTitle className="text-lg">{t("Change Username")}</CardTitle>
            <CardDescription>
              {t("Usernames must be unique. If already taken, you will see an error.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
            <form onSubmit={handleUsernameUpdate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentUsername">{t("Current Username")}</Label>
                <Input id="currentUsername" value={user.username} disabled />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newUsername">{t("New Username")}</Label>
                <Input
                  id="newUsername"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  minLength={3}
                  required
                />
              </div>
              <Button type="submit" disabled={usernameLoading} className="min-w-40 max-sm:w-full">
                {usernameLoading ? t("Updating...") : t("Update Username")}
              </Button>
            </form>
          </CardContent>
        </Card>}

        <Card className="border-0 shadow-sm rounded-2xl">
          <CardHeader className="p-4 md:p-6">
            <CardTitle className="flex items-center gap-2 text-lg">
              <KeyRound className="w-5 h-5" /> {t("Change Password")}
            </CardTitle>
            <CardDescription>
              {t("Password must be at least 6 characters and match the confirmation field.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
            <form onSubmit={handlePasswordUpdate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">{t("Current password")}</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
                {user.mustChangePassword && <p className="text-xs text-muted-foreground">{t("This is the temporary password you were given.")}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword">{t("New Password")}</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">{t("Confirm Password")}</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>
              <Button type="submit" disabled={passwordLoading} className="min-w-40 max-sm:w-full">
                {passwordLoading ? t("Updating...") : t("Update Password")}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <SiteFooter />
    </div>
  );
}
