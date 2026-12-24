"use client";

import { useEffect, useState } from "react";
import { Reports, staffApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toaster";
import { MathText } from "@/components/math-text";
import { Empty, PercentBar, Section, SubjectTable, Table, TopicTable } from "@/components/analysis";
import { FilterBar } from "@/components/filter-bar";
import { SectionSelect, StreamSelect, SubjectSelect, useStaffFilters } from "@/components/results-browser";
import { PieChart, Printer } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";

export function ReportsView() {
  const { t } = useI18n();
  const { toast } = useToast();
  const lists = useStaffFilters();
  const [filters, setFilters] = useState({ subjectId: "", section: "", stream: "" });
  const [data, setData] = useState<Reports | null>(null);

  useEffect(() => {
    let current = true;
    staffApi.reports(filters)
      .then((reports) => { if (current) setData(reports); })
      .catch((err) => toast({ title: "Error", description: err.message, variant: "destructive" }));
    return () => { current = false; };
  }, [filters, toast]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 md:gap-3 text-2xl md:text-3xl font-extrabold tracking-tight"><PieChart className="w-6 h-6 md:w-8 md:h-8 shrink-0 text-primary" /> {t("Performance reports")}</h1>
        <Button variant="outline" className="no-print gap-2" onClick={() => window.print()}><Printer className="w-4 h-4" /> {t("Print")}</Button>
      </div>
      <FilterBar active={Object.values(filters).filter(Boolean).length}>
        <SubjectSelect subjects={lists.subjects} value={filters.subjectId} onChange={(subjectId) => setFilters({ ...filters, subjectId })} />
        <StreamSelect value={filters.stream} onChange={(stream) => setFilters({ ...filters, stream })} />
        <SectionSelect sections={lists.sections} value={filters.section} onChange={(section) => setFilters({ ...filters, section })} />
      </FilterBar>

      {!data ? <p className="animate-pulse text-muted-foreground">{t("Loading…")}</p> : (
        <>
          <div className="grid gap-5 xl:grid-cols-2">
            <SubjectTable stats={data.subjects} title="Accuracy by subject" />
            <TopicTable topics={data.topics} hint="Topics with the lowest share of correct answers (at least 5 answers). Use this to plan revision classes." />
          </div>

          <Section title="Hardest questions" hint="Questions answered wrongly most often (at least 3 answers). Check that they are clear and the answer key is correct.">
            {data.hardest.length === 0 ? <Empty>Not enough data yet.</Empty> : (
              <Table head={["Question", "Subject", "Topic", "Answers", "Correct"]}>
                {data.hardest.map((q) => (
                  <tr key={q.id}>
                    <td className="min-w-64"><MathText text={q.questionText} /></td>
                    <td>{t(q.subject)}</td>
                    <td>{q.topic === "General" ? t("General") : q.topic}</td>
                    <td className="tabular-nums">{q.answered}</td>
                    <td><PercentBar value={q.pct} /></td>
                  </tr>
                ))}
              </Table>
            )}
          </Section>

          <div className="grid gap-5 xl:grid-cols-2">
            <Section title="Past papers by year">
              {data.years.length === 0 ? <Empty>Not enough data yet.</Empty> : (
                <Table head={["Year", "Answers", "Correct"]}>
                  {data.years.map((y) => (
                    <tr key={y.year}><td className="font-medium">{y.year}</td><td className="tabular-nums">{y.answered}</td><td><PercentBar value={y.pct} /></td></tr>
                  ))}
                </Table>
              )}
            </Section>
            <Section title="Results by scheduled exam">
              {data.exams.length === 0 ? <Empty>No exams scheduled.</Empty> : (
                <Table head={["Exam", "Subject", "Submitted", "Average", "Highest", "Lowest", "Pass rate"]}>
                  {data.exams.map((e) => (
                    <tr key={e.id} className="tabular-nums">
                      <td className="font-medium">{e.title}</td>
                      <td>{t(e.subject)}</td>
                      <td>{e.taken}</td>
                      {[e.average, e.highest, e.lowest, e.passRate].map((v, i) => <td key={i}>{v === null ? "—" : `${v}%`}</td>)}
                    </tr>
                  ))}
                </Table>
              )}
            </Section>
          </div>
        </>
      )}
    </div>
  );
}
