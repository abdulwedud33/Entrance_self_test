"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { instructorApi, InstructorDashboardData, Reports, ResultPage, staffApi } from "@/lib/api";
import { Empty, PercentBar, ROW_LINK, Section, StatStrip } from "@/components/analysis";
import { BOXES, LastResults, NextBox, RingCard, WeakTopics } from "@/components/dashboard";
import { MathText } from "@/components/math-text";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/use-i18n";
import { percent } from "@/lib/utils";
import { InstructorHomeBones } from "@/components/skeletons";

export default function InstructorDashboard() {
  const { t } = useI18n();
  const [data, setData] = useState<{ home: InstructorDashboardData; results: ResultPage; reports: Reports } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([instructorApi.dashboard(), staffApi.results({}), staffApi.reports({})])
      .then(([home, results, reports]) => setData({ home, results, reports }))
      .catch(() => setFailed(true));
  }, []);

  if (failed) return <p className="text-destructive">{t("Failed to load dashboard")}</p>;
  if (!data) return <InstructorHomeBones />;

  const { home: { instructor, stats, myQuestions }, results, reports } = data;
  const weak = reports.topics.filter((s) => s.pct < 50).slice(0, 4);
  const [weakest] = weak;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{t("Welcome, {name}", { name: instructor.user?.fullName ?? instructor.user?.username ?? "" })}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t(instructor.stream === "NATURAL_SCIENCE" ? "Natural Science" : "Social Science")} · {instructor.subjects.map((s) => t(s.name)).join(", ")}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {weakest ? (
          <NextBox
            heading="Topic to revise with your class" title={weakest.topic === "General" ? t("General") : weakest.topic}
            detail={t("{subject}: only {pct}% of the answers were right.", { subject: t(weakest.subject), pct: weakest.pct })}
          >
            <Button asChild><Link href="/instructor/reports">{t("See reports")}</Link></Button>
          </NextBox>
        ) : (
          <NextBox heading="Your questions" title={t("Add questions for your subjects")} detail={t("Students practise with the questions you write.")}>
            <Button asChild><Link href="/instructor/questions">{t("Open questions")}</Link></Button>
          </NextBox>
        )}
        <RingCard
          title="Pass rate" value={results.total ? percent(results.passed, results.total) : null}
          text={results.total ? t("{passed} of {total} attempts passed", { passed: results.passed, total: results.total }) : t("The pass rate appears after the first completed exam.")}
        />
      </div>

      <StatStrip
        items={[
          { label: "Subjects", value: instructor.subjects.length, href: "/instructor/questions" },
          { label: "Questions", value: stats.questionCount, href: "/instructor/questions" },
          { label: "Exams and practice", value: results.total, href: "/instructor/results" },
          { label: "Average score", value: results.total ? `${results.average}%` : "—", href: "/instructor/results" },
        ]}
      />

      <div className={BOXES}>
        <LastResults title="Latest results" results={results.items} base="/instructor" />

        <Section title="Accuracy by subject" action={<Link href="/instructor/reports" className={ROW_LINK}>{t("View All")}</Link>}>
          <ul className="-my-2 divide-y text-sm">
            {instructor.subjects.map((s) => {
              const stat = reports.subjects.find((r) => r.subjectId === s.id);
              return (
                <li key={s.id} className="flex min-h-12 items-center justify-between gap-4 py-2">
                  <span className="min-w-0">
                    <span className="block font-semibold break-words">{t(s.name)}</span>
                    <span className="block text-muted-foreground">{t("{n} question(s)", { n: s.questionCount ?? 0 })}</span>
                  </span>
                  {stat ? <PercentBar value={stat.pct} /> : <span className="shrink-0 text-muted-foreground">{t("Not practised yet")}</span>}
                </li>
              );
            })}
          </ul>
        </Section>

        {weak.length > 0 && <WeakTopics topics={weak} href="/instructor/reports" />}

        <Section title="Questions you added recently">
          {myQuestions.length === 0 ? <Empty>You have not added any questions yet.</Empty> : (
            <ul className="divide-y text-sm">
              {myQuestions.map((q) => (
                <li key={q.id} className="py-3 first:pt-0 last:pb-0">
                  <span className="line-clamp-2"><MathText text={q.questionText} /></span>
                  <span className="text-muted-foreground">{t(q.subject?.name)}{!q.isActive && ` · ${t("Retired")}`}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}
