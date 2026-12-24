"use client";

import { useEffect, useState } from "react";
import { adminApi, downloadFile, SystemCheck } from "@/lib/api";
import { Section } from "@/components/analysis";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toaster";
import { AlertTriangle, CheckCircle, Download, Server } from "lucide-react";
import dayjs from "dayjs";
import { useI18n } from "@/hooks/use-i18n";

const RECORDS: { key: keyof SystemCheck["records"]; label: string }[] = [
  { key: "students", label: "Students" },
  { key: "instructors", label: "Instructors" },
  { key: "questions", label: "Questions" },
  { key: "exams", label: "Scheduled Exams" },
  { key: "attempts", label: "Results" },
];

export default function SystemPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [data, setData] = useState<SystemCheck | null>(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => { adminApi.systemCheck().then(setData).catch((err) => setError(err.message)); }, []);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadFile("/admin/data-export", `exam-prep-data-${dayjs().format("YYYY-MM-DD")}.json`);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-5 md:space-y-6">
      <h1 className="flex items-center gap-2 md:gap-3 text-2xl md:text-3xl font-extrabold tracking-tight"><Server className="w-6 h-6 md:w-8 md:h-8 shrink-0 text-primary" /> {t("System")}</h1>
      <Section title="System check">
        {error ? <p className="text-destructive">{t(error)}</p> : !data ? <p className="animate-pulse text-muted-foreground">{t("Loading…")}</p> : (
          <ul className="divide-y">
            {data.checks.map((check) => (
              <li key={check.name} className="flex items-start gap-3 py-3 text-sm">
                {check.ok
                  ? <CheckCircle className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label={t("OK")} />
                  : <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400" aria-label={t("Needs attention")} />}
                <div>
                  <p className="font-medium">{t(check.name)}</p>
                  {check.detail && <p className="text-muted-foreground">{check.detail}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
      {data && (
        <Section title="Records">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ...RECORDS.map((r) => ({ label: r.label, value: String(data.records[r.key]) })),
              { label: "Database size", value: `${(data.databaseBytes / 1024 / 1024).toFixed(1)} MB` },
            ].map((r) => (
              <div key={r.label}><dt className="text-sm text-muted-foreground">{t(r.label)}</dt><dd className="text-2xl font-bold">{r.value}</dd></div>
            ))}
          </dl>
        </Section>
      )}
      <Section title="Data copy" hint="Downloads students, questions, results and remarks as one JSON file for your records. Passwords and pictures are not included.">
        <Button variant="outline" className="gap-2" disabled={downloading} onClick={() => void handleDownload()}>
          <Download className="w-4 h-4" /> {t(downloading ? "Preparing…" : "Download data copy")}
        </Button>
        <p className="mt-3 text-sm text-muted-foreground">{t("Keep the file private: it holds student names and the answer key.")}</p>
      </Section>
    </div>
  );
}
