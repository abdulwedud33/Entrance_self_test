"use client";

import { useEffect, useState } from "react";
import { instructorApi, InstructorDashboardData } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, TrendingUp, CheckCircle, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { percent } from "@/lib/utils";
import { Empty, Section, Table } from "@/components/analysis";
import { MathText } from "@/components/math-text";
import { useI18n } from "@/hooks/use-i18n";

export default function InstructorDashboard() {
  const { t, dateLocale } = useI18n();
  const [data, setData] = useState<InstructorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    instructorApi.dashboard()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 animate-pulse text-muted-foreground">{t("Loading dashboard stats…")}</div>;
  if (!data) return <div className="p-8 text-destructive">{t("Failed to load dashboard")}</div>;

  const { instructor, stats, recentResults, myQuestions } = data;

  return (
    <div className="space-y-5 md:space-y-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">{t("Welcome,")} {instructor.user?.fullName ?? instructor.user?.username}</h1>
        <p className="text-muted-foreground font-medium flex flex-wrap items-center gap-2 mt-2">
          {t("Management portal for")} {instructor.subjects.map((s) => (
            <Badge key={s.id} variant="outline" className="bg-primary/5 text-primary border-primary/20 text-xs font-bold">{t(s.name)} ({s.questionCount ?? 0})</Badge>
          ))}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 md:gap-6">
        <Card className="border-0 shadow-lg shadow-emerald-500/5 bg-emerald-50/50 dark:bg-emerald-950/40">
          <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 p-4 pb-2 md:p-6 md:pb-2">
            <CardTitle className="text-sm font-bold text-emerald-800 dark:text-emerald-200">{t("Total Questions")}</CardTitle>
            <BookOpen className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          </CardHeader>
          <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
            <div className="text-2xl md:text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">{stats.questionCount}</div>
            <p className="text-xs text-emerald-800 dark:text-emerald-200 mt-1">{t("In your subjects")}</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg shadow-blue-500/5 bg-blue-50/50 dark:bg-blue-950/40">
          <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 p-4 pb-2 md:p-6 md:pb-2">
            <CardTitle className="text-sm font-bold text-blue-600 dark:text-blue-400">{t("Total Attempts")}</CardTitle>
            <TrendingUp className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400" />
          </CardHeader>
          <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
            <div className="text-2xl md:text-3xl font-extrabold text-blue-700 dark:text-blue-400">{stats.attemptCount}</div>
            <p className="text-xs text-blue-800 dark:text-blue-200 mt-1">{t("Student completions")}</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg shadow-primary/5 bg-primary/5 max-lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 p-4 pb-2 md:p-6 md:pb-2">
            <CardTitle className="text-sm font-bold text-primary">{t("Subject Stream")}</CardTitle>
            <CheckCircle className="w-4 h-4 shrink-0 text-primary" />
          </CardHeader>
          <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
            <div className="text-xl font-extrabold text-primary">
               {instructor.stream === "NATURAL_SCIENCE" ? t("Natural Science") : t("Social Science")}
            </div>
            <p className="text-xs text-primary mt-1">{t("Classification")}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 md:gap-6">
        <Card className="border-0 shadow-sm rounded-2xl overflow-hidden">
          <CardHeader className="bg-muted/30 border-b p-4 md:p-6">
            <CardTitle className="flex items-center gap-2 text-lg font-bold">
              <Clock className="w-5 h-5 text-primary" /> {t("Recent Results")}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 md:p-6">
            {recentResults.length === 0 ? (
              <div className="p-10 text-center text-muted-foreground font-medium">{t("No results recorded yet for your subjects")}</div>
            ) : (
              <Table head={["Student", "Score", "Status", "Date"]}>
                {recentResults.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="font-bold text-slate-700 dark:text-slate-200">{r.student?.fullName}</div>
                      <div className="text-xs text-muted-foreground font-mono">{r.student?.studentId}</div>
                    </td>
                    <td><span className="font-extrabold text-lg">{r.score}/{r.totalQuestions}</span> <span className="text-xs text-muted-foreground">{percent(r.score, r.totalQuestions)}%</span></td>
                    <td>
                      {percent(r.score, r.totalQuestions) >= 50
                        ? <Badge className="bg-emerald-700 text-white hover:bg-emerald-700">{t("Passed")}</Badge>
                        : <Badge variant="destructive">{t("Failed")}</Badge>}
                    </td>
                    <td className="text-muted-foreground">{new Date(r.startTime).toLocaleDateString(dateLocale)}</td>
                  </tr>
                ))}
              </Table>
            )}
          </CardContent>
        </Card>

        <Section title="Questions you added recently">
          {myQuestions.length === 0 ? <Empty>You have not added any questions yet.</Empty> : (
            <ul className="divide-y text-sm">
              {myQuestions.map((q) => (
                <li key={q.id} className="flex items-start justify-between gap-x-4 gap-y-1 max-sm:flex-col py-3 first:pt-0 last:pb-0">
                  <span className="line-clamp-2"><MathText text={q.questionText} /></span>
                  <span className="shrink-0 text-muted-foreground">{t(q.subject?.name)}{!q.isActive && ` · ${t("Retired")}`}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}
