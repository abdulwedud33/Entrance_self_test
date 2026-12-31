"use client";

import { Logo } from "@/components/logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { SiteFooter } from "@/components/contact-us";
import { SCHOOL_NAME } from "@/lib/i18n/config";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authApi, ApiError, Gender } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toaster";
import { ShieldCheck, KeyRound } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";
import { cn } from "@/lib/utils";
import { PageSkeleton } from "@/components/skeletons";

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
  const [gender, setGender] = useState<Gender | "">("");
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

  const needsGender = Boolean(user?.student && !user.student.gender);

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
      await authApi.updateProfile({ password: newPassword, currentPassword, ...(needsGender && gender ? { gender } : {}) });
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

  if (loading || !user) return <PageSkeleton />;

  return (
    <div className={cn("max-w-3xl mx-auto space-y-4 md:space-y-6", user.mustChangePassword && "min-h-dvh p-4 pt-[max(1rem,env(safe-area-inset-top))] md:p-8")}>
      {/* The only page without the menu: a new account with a temporary password. */}
      {user.mustChangePassword && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-sm"><Logo className="w-8 h-8" /> {t(SCHOOL_NAME)}</div>
          <div className="flex shrink-0 items-center gap-1.5">
            <ThemeToggle />
            <LanguageSwitcher compact />
          </div>
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold">{t("Profile Settings")}</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {t("Manage your account username and password securely.")}
        </p>
      </div>

      {user.mustChangePassword && (
        <p role="alert" className="rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm font-semibold text-warning">
          {t("Please set a new password before you continue.")}
        </p>
      )}

      <Card className="rounded-xl">
        <CardHeader className="p-4 md:p-6">
          <CardTitle className="text-lg flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-success" /> {t("Account Overview")}
          </CardTitle>
          <CardDescription>
            {t("You are signed in as")} <span className="font-semibold">{user.username}</span> ({t(user.role)}).
          </CardDescription>
        </CardHeader>
      </Card>

      {!user.mustChangePassword && <Card className="rounded-xl">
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

      <Card className="rounded-xl">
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
            {needsGender && (
              <div className="space-y-2">
                <Label htmlFor="gender">{t("Gender")}</Label>
                <NativeSelect id="gender" className="w-full" value={gender} onChange={(e) => setGender(e.target.value as Gender | "")} required>
                  <option value="" disabled>{t("Select gender")}</option>
                  <option value="MALE">{t("Male")}</option>
                  <option value="FEMALE">{t("Female")}</option>
                </NativeSelect>
              </div>
            )}
            <Button type="submit" disabled={passwordLoading} className="min-w-40 max-sm:w-full">
              {passwordLoading ? t("Updating...") : t("Update Password")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {user.mustChangePassword && <SiteFooter />}
    </div>
  );
}
