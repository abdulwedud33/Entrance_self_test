"use client";

import { useCallback, useEffect, useState } from "react";
import { Account, adminApi } from "@/lib/api";
import { AccountActions, AccountStatus } from "@/components/account-actions";
import { Section, Table } from "@/components/analysis";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/hooks/use-i18n";

const blank = { fullName: "", username: "", password: "" };

export default function AdminsPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [admins, setAdmins] = useState<Account[]>([]);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);

  const load = useCallback(
    () => adminApi.admins().then(setAdmins).catch((err) => toast({ title: "Error", description: err.message, variant: "destructive" })),
    [toast]
  );
  useEffect(() => { void load(); }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.createAdmin(form);
      toast({ title: "Success", description: "Administrator added" });
      setForm(blank);
      await load();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const field = (name: keyof typeof form, label: string, props?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="space-y-2">
      <Label htmlFor={name}>{t(label)}</Label>
      <Input id={name} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} autoComplete="off" required {...props} />
    </div>
  );

  return (
    <div className="space-y-5 md:space-y-6">
      <h1 className="flex items-center gap-2 md:gap-3 text-2xl md:text-3xl font-extrabold tracking-tight"><ShieldCheck className="w-6 h-6 md:w-8 md:h-8 shrink-0 text-primary" /> {t("Administrators")}</h1>
      <Section title="Administrators" hint="Administrators can see and change everything in the system.">
        <Table head={["Full Name", "Username", "Status", ""]}>
          {admins.map((a) => (
            <tr key={a.id}>
              <td className="font-medium">{a.fullName ?? "—"}</td>
              <td>{a.username}</td>
              <td><AccountStatus account={a} /></td>
              <td className="text-right whitespace-nowrap">
                {a.id === user?.id ? <span className="text-muted-foreground">{t("You")}</span> : <AccountActions account={a} name={a.fullName ?? a.username} onChanged={load} />}
              </td>
            </tr>
          ))}
        </Table>
      </Section>
      <Section title="Add an administrator">
        <form onSubmit={handleCreate} className="grid gap-4 md:grid-cols-3">
          {field("fullName", "Full Name", { minLength: 2 })}
          {field("username", "Username", { minLength: 3 })}
          {field("password", "Password", { type: "password", autoComplete: "new-password", minLength: 8, placeholder: t("At least 8 characters") })}
          <Button type="submit" className="md:w-fit" disabled={saving}>{t(saving ? "Saving…" : "Add administrator")}</Button>
        </form>
      </Section>
    </div>
  );
}
