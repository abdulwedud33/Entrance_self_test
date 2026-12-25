"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import { adminApi, DashboardStats, Reports, ResultPage, ScheduledExam, staffApi } from "@/lib/api";
import { Empty, PercentBar, ROW_LINK, Section, StatStrip } from "@/components/analysis";
import { BOXES, LastResults, NextBox, RingCard, WeakTopics } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toaster";
import { useI18n } from "@/hooks/use-i18n";
import { percent } from "@/lib/utils";
import { AdminHomeBones } from "@/components/skeletons";

export default function AdminDashboard() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [data, setData] = useState<{ stats: DashboardStats; exams: ScheduledExam[]; results: ResultPage; reports: Reports } | null>(null);

  useEffect(() => {
    Promise.all([adminApi.stats(), adminApi.exams(), staffApi.results({}), staffApi.reports({})])
      .then(([stats, exams, results, reports]) => setData({ stats, exams, results, reports }))
      .catch((err) => toast({ title: "Error", description: err.message, variant: "destructive" }));
  }, [toast]);

  const header = (
    <div>
      <h1 className="text-2xl font-bold">{t("Dashboard")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{dayjs().format("dddd, MMMM D, YYYY")}</p>
    </div>
  );
  if (!data) return <div className="space-y-5">{header}<AdminHomeBones /></div>;

  const { stats, results, reports } = data;
  const [next, ...later] = data.exams
    .filter((e) => dayjs().isBefore(e.closesAt))
    .sort((a, b) => dayjs(a.opensAt).diff(b.opensAt));
  const isOpen = (e: ScheduledExam) => !dayjs().isBefore(e.opensAt);
  const examTime = (e: ScheduledExam) => isOpen(e)
    ? t("Open until {date}", { date: dayjs(e.closesAt).format("MMM D, HH:mm") })
    : t("Opens {date}", { date: dayjs(e.opensAt).format("MMM D, HH:mm") });
  const weak = reports.topics.filter((s) => s.pct < 50).slice(0, 4);

  return (
    <div className="space-y-5">
      {header}

      <div className="grid gap-5 lg:grid-cols-3">
        {next ? (
          <NextBox
            heading={isOpen(next) ? "Exam open now" : "Next exam"} title={next.title}
            detail={[t(next.subject.name), t("{n} question(s)", { n: next.questionCount }), t("{n} minutes", { n: next.durationMins }), t("{n} student(s) started", { n: next.attemptCount })].join(" · ")}
            note={examTime(next)}
          >
            <Button asChild><Link href="/admin/exams">{t("Scheduled Exams")}</Link></Button>
          </NextBox>
        ) : (
          <NextBox heading="Scheduled Exams" title={t("No exam is planned")} detail={t("Schedule an exam and students will see it on their dashboard.")}>
            <Button asChild><Link href="/admin/exams">{t("Schedule an exam")}</Link></Button>
          </NextBox>
        )}
        <RingCard
          title="Pass rate" value={results.total ? percent(results.passed, results.total) : null}
          text={results.total ? t("{passed} of {total} attempts passed", { passed: results.passed, total: results.total }) : t("The pass rate appears after the first completed exam.")}
        />
      </div>

      <StatStrip
        items={[
          { label: "Students", value: stats.totalStudents, href: "/admin/students" },
          { label: "Instructors", value: stats.totalInstructors, href: "/admin/instructors" },
          { label: "Questions", value: stats.totalQuestions, href: "/admin/questions" },
          { label: "Average score", value: results.total ? `${results.average}%` : "—", href: "/admin/results" },
        ]}
      />

      <div className={BOXES}>
        <LastResults title="Latest results" results={results.items} base="/admin" />

        <Section title="Accuracy by subject" action={<Link href="/admin/reports" className={ROW_LINK}>{t("View All")}</Link>}>
          {reports.subjects.length === 0 ? <Empty>Not enough data yet.</Empty> : (
            <ul className="-my-2 divide-y text-sm">
              {reports.subjects.map((s) => (
                <li key={s.subjectId} className="flex min-h-11 items-center justify-between gap-4 py-2">
                  <span className="min-w-0 font-semibold break-words">{t(s.subject)}</span>
                  <PercentBar value={s.pct} />
                </li>
              ))}
            </ul>
          )}
        </Section>

        {weak.length > 0 && <WeakTopics topics={weak} href="/admin/reports" />}

        {later.length > 0 && (
          <Section title="Later exams" action={<Link href="/admin/exams" className={ROW_LINK}>{t("View All")}</Link>}>
            <ul className="divide-y text-sm">
              {later.slice(0, 4).map((e) => (
                <li key={e.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="font-semibold break-words">{e.title}</p>
                  <p className="text-muted-foreground">{t(e.subject.name)} · {examTime(e)}</p>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </div>
  );
}
