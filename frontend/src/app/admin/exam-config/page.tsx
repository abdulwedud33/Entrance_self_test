"use client";

import { useEffect, useState } from "react";
import { adminApi, ExamConfig } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/components/ui/toaster";
import { Settings, Key, Clock, ShieldCheck, FlaskConical, Globe } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";

export default function ExamConfigPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [config, setConfig] = useState<ExamConfig | null>(null);
  const [loading, setLoading] = useState(true);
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
        setConfig(c);
        setForm({ 
          naturalPassword: c.naturalPassword, 
          socialPassword: c.socialPassword, 
          durationMins: c.durationMins,
          practiceNeedsPassword: c.practiceNeedsPassword,
        });
      }
    }).finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await adminApi.updateExamConfig(form);
      setConfig(updated);
      toast({ title: "Saved", description: "Exam configuration updated successfully" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-muted-foreground animate-pulse">{t("Loading settings…")}</div>;

  return (
    <div className="max-w-4xl space-y-5 md:space-y-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3">
          <Settings className="w-6 h-6 md:w-8 md:h-8 shrink-0 text-primary" /> {t("System Controls")}
        </h1>
        <p className="text-muted-foreground font-medium">{t("Global examination parameters and access gates")}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-8">
        <div className="min-w-0 lg:col-span-2 space-y-6">
          <Card className="border-0 shadow-lg shadow-slate-200/50 dark:shadow-none rounded-2xl md:rounded-3xl overflow-hidden">
            <CardHeader className="bg-slate-50/50 dark:bg-muted/40 px-4 py-4 md:px-8 md:py-6 border-b">
              <CardTitle className="text-lg font-bold">{t("Access Passwords")}</CardTitle>
              <CardDescription className="text-xs font-medium">{t("Distinct passwords for Natural and Social streams")}</CardDescription>
            </CardHeader>
            <CardContent className="p-4 md:p-8">
              <form onSubmit={handleSave} className="space-y-5 md:space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-8">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-200 text-sm">
                       <FlaskConical className="w-4 h-4" /> {t("Natural Science Pass")}
                    </Label>
                    <div className="relative">
                       <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                       <Input
                         value={form.naturalPassword}
                         onChange={(e) => setForm({ ...form, naturalPassword: e.target.value })}
                         className="pl-12 h-12 rounded-xl bg-slate-50 dark:bg-muted/40 focus:bg-white dark:focus:bg-card font-bold tracking-wide"
                         placeholder="NAT-XXXX"
                         required
                       />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2 font-bold text-blue-800 dark:text-blue-200 text-sm">
                       <Globe className="w-4 h-4" /> {t("Social Science Pass")}
                    </Label>
                    <div className="relative">
                       <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                       <Input
                         value={form.socialPassword}
                         onChange={(e) => setForm({ ...form, socialPassword: e.target.value })}
                         className="pl-12 h-12 rounded-xl bg-slate-50 dark:bg-muted/40 focus:bg-white dark:focus:bg-card font-bold tracking-wide"
                         placeholder="SOC-XXXX"
                         required
                       />
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t">
                  <Label className="flex items-center gap-2 font-bold text-slate-800 dark:text-foreground text-sm">
                    <Clock className="w-4 h-4" /> {t("Exam Session Duration")}
                  </Label>
                  <div className="flex items-center gap-4 md:gap-6">
                     <Input
                       type="number"
                       value={form.durationMins}
                       onChange={(e) => setForm({ ...form, durationMins: parseInt(e.target.value) })}
                       min={5}
                       max={300}
                       className="h-12 w-24 md:w-32 shrink-0 rounded-xl text-center font-bold bg-slate-50 dark:bg-muted/40"
                       required
                     />
                     <div className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                        {t("Minutes allowed for each")} <br/> {t("student attempt")}
                     </div>
                  </div>
                </div>

                <label className="flex items-start gap-3 border-t pt-6 text-sm">
                  <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-600" checked={form.practiceNeedsPassword} onChange={(e) => setForm({ ...form, practiceNeedsPassword: e.target.checked })} />
                  <span>
                    <span className="block font-bold">{t("Practice mode also needs the exam password")}</span>
                    <span className="text-muted-foreground">{t("Untick this so students can practise at any time without asking for the password.")}</span>
                  </span>
                </label>

                <div className="md:pt-2">
                  <Button type="submit" disabled={saving} className="h-12 px-8 rounded-xl text-base font-bold max-sm:w-full">
                    <ShieldCheck className="w-5 h-5 mr-2" />
                    {saving ? t("Updating System…") : t("Sync Configuration")}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
           <Card className="border-0 shadow-lg bg-indigo-600 text-white rounded-2xl md:rounded-3xl p-4 md:p-8 space-y-4 md:space-y-6">
              <h3 className="font-black text-xl tracking-tight">{t("Active Protocol")}</h3>
              <div className="space-y-4 md:space-y-6">
                 <div>
                    <p className="text-xs font-semibold text-indigo-100 mb-2">{t("Natural Science")}</p>
                    <code className="text-xl md:text-2xl font-bold bg-white/10 px-3 py-1 rounded-lg block w-fit max-w-full break-all">{config?.naturalPassword}</code>
                 </div>
                 <div>
                    <p className="text-xs font-semibold text-indigo-100 mb-2">{t("Social Science")}</p>
                    <code className="text-xl md:text-2xl font-bold bg-white/10 px-3 py-1 rounded-lg block w-fit max-w-full break-all">{config?.socialPassword}</code>
                 </div>
                 <div className="pt-4 border-t border-white/10">
                    <p className="text-xs font-semibold text-indigo-100 mb-1">{t("Time Limit")}</p>
                    <p className="text-2xl md:text-3xl font-extrabold tracking-tight">{t("{n}m", { n: config?.durationMins ?? "" })}</p>
                 </div>
              </div>
           </Card>

           <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-800 rounded-2xl p-4 md:p-6 flex gap-3 md:gap-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0 shadow-inner translate-y-1">
                 <ShieldCheck className="w-5 h-5" />
              </div>
              <p className="text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
                 {t("Passwords are case-sensitive. Students will be prompted for these keys based on their assigned stream before starting any subject exam.")}
              </p>
           </div>
        </div>
      </div>
    </div>
  );
}
