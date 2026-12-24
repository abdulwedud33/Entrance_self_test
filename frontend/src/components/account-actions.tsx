"use client";

import { useState } from "react";
import { Account, adminApi } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { KeyRound, UserCheck, UserX } from "lucide-react";
import { useConfirm } from "@/hooks/use-confirm";
import { useI18n } from "@/hooks/use-i18n";

export function AccountStatus({ account }: { account?: Account }) {
  const { t } = useI18n();
  if (!account) return null;
  return account.isActive
    ? <Badge variant="outline" className="border-transparent bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200">{t("Active")}</Badge>
    : <Badge variant="outline" className="border-transparent bg-slate-200 dark:bg-muted text-slate-700 dark:text-slate-200">{t("Inactive")}</Badge>;
}

/** Reset password and activate/deactivate, for any kind of account. */
export function AccountActions({ account, name, onChanged }: { account?: Account; name: string; onChanged: () => void }) {
  const { t } = useI18n();
  const { toast } = useToast();
  const { confirm } = useConfirm();
  const [password, setPassword] = useState<string | null>(null);
  if (!account) return null;

  const run = async (action: () => Promise<void>) => {
    try {
      await action();
      onChanged();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const reset = async () => {
    if (!(await confirm({ message: t("Create a new temporary password for {name}?", { name }), action: "Reset password" }))) return;
    void run(async () => setPassword((await adminApi.resetPassword(account.id)).temporaryPassword));
  };

  const toggle = async () => {
    if (account.isActive && !(await confirm({ message: t("Deactivate {name}? They will be signed out and cannot sign in again until you activate the account.", { name }), action: "Deactivate", danger: true }))) return;
    void run(async () => { await adminApi.setAccountActive(account.id, !account.isActive); });
  };

  const toggleLabel = t(account.isActive ? "Deactivate" : "Activate");
  return (
    <>
      <Button variant="ghost" size="icon" title={t("Reset password")} aria-label={t("Reset password")} onClick={reset}><KeyRound className="w-4 h-4" /></Button>
      <Button variant="ghost" size="icon" title={toggleLabel} aria-label={toggleLabel} onClick={toggle}>
        {account.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
      </Button>
      <Dialog open={password !== null} onOpenChange={() => setPassword(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Temporary password for {name}", { name })}</DialogTitle>
            <DialogDescription>{t("Write it down now; it is shown only once. The user must choose a new password at the next login.")}</DialogDescription>
          </DialogHeader>
          <code className="select-all rounded-xl bg-muted p-4 text-center text-2xl font-bold tracking-widest">{password}</code>
        </DialogContent>
      </Dialog>
    </>
  );
}
