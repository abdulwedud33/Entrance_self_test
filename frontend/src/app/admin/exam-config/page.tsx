"use client";

import { useEffect, useState } from "react";
import { adminApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Section } from "@/components/analysis";
import { useToast } from "@/components/ui/toaster";
import { useI18n } from "@/hooks/use-i18n";
import { PageSkeleton } from "@/components/skeletons";
import { useLoadFailed } from "@/components/load-failed";

export default function ExamConfigPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const loadFailed = useLoadFailed(!loading);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ 
    naturalPassword: "", 
    socialPassword: "", 
    durationMins: 60,
    practiceNeedsPassword: true,
  });

  useEffect(() => {
    adminApi.examConfig().then((c) => {
      if (c) {
        setForm({ 
          naturalPassword: c.naturalPassword, 
          socialPassword: c.socialPassword, 
          durationMins: c.durationMins,
          practiceNeedsPassword: c.practiceNeedsPassword,
        });
      }
    }).catch(loadFailed).finally(() => setLoading(false));
  }, [loadFailed]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateExamConfig(form);
      toast({ title: "Saved", description: "Exam configuration updated successfully" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageSkeleton />;

  const password = (key: "naturalPassword" | "socialPassword", label: string, placeholder: string) => (
    <div className="space-y-2">
      <Label htmlFor={key}>{t(label)}</Label>
      <Input id={key} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={placeholder} autoComplete="off" required />
    </div>
  );

  return (
    <div className="max-w-2xl space-y-5 md:space-y-6">
      <h1 className="text-2xl font-bold">{t("Exam Settings")}</h1>

      <form onSubmit={handleSave} className="space-y-5 md:space-y-6">
        <Section title="Exam passwords" hint="Students type the password of their stream before they start an exam. Capital and small letters count as different.">
          <div className="grid gap-4 sm:grid-cols-2">
            {password("naturalPassword", "Natural Science", "NAT-XXXX")}
            {password("socialPassword", "Social Science", "SOC-XXXX")}
          </div>
          <label className="mt-5 flex items-start gap-3 border-t pt-5 text-sm">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-primary" checked={form.practiceNeedsPassword} onChange={(e) => setForm({ ...form, practiceNeedsPassword: e.target.checked })} />
            <span>
              <span className="block font-semibold">{t("Practice mode also needs the exam password")}</span>
              <span className="text-muted-foreground">{t("Untick this so students can practise at any time without asking for the password.")}</span>
            </span>
          </label>
        </Section>

        <Section title="Time for each exam">
          <div className="flex items-center gap-3">
            <Input
              id="durationMins" type="number" min={5} max={300} className="w-24 text-center tabular-nums" required
              value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: parseInt(e.target.value) })}
            />
            <Label htmlFor="durationMins">{t("minutes")}</Label>
          </div>
        </Section>

        <Button type="submit" disabled={saving} className="max-sm:h-12 max-sm:w-full">{t(saving ? "Saving…" : "Save")}</Button>
      </form>
    </div>
  );
}
