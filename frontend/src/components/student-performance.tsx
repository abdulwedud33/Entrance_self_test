"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { StudentPerformance, StudentSummary, staffApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toaster";
import { Empty, PercentBar, RemarkList, Section, SubjectTable, SummaryCard, Table, TopicTable } from "@/components/analysis";
import { SectionSelect, StreamSelect, useDebounced, useStaffFilters } from "@/components/results-browser";
import { Printer, Search, TrendingUp } from "lucide-react";
import dayjs from "dayjs";
import { percent } from "@/lib/utils";
import { useI18n } from "@/hooks/use-i18n";

/** All students with their accuracy and strongest and weakest subject. */
export function StudentPerformanceList({ base, showStream }: { base: string; showStream?: boolean }) {
  const { t } = useI18n();
  const { toast } = useToast();
  const { sections } = useStaffFilters();
  const [filters, setFilters] = useState({ q: "", section: "", stream: "" });
  const [students, setStudents] = useState<StudentSummary[] | null>(null);
  const settled = useDebounced(filters);

  useEffect(() => {
    let current = true;
    staffApi.students(settled)
      .then((list) => { if (current) setStudents(list); })
      .catch((err) => toast({ title: "Error", description: err.message, variant: "destructive" }));
    return () => { current = false; };
  }, [settled, toast]);

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 text-3xl font-extrabold tracking-tight"><TrendingUp className="w-8 h-8 text-primary" /> {t("Student performance")}</h1>
      <div className="flex flex-wrap gap-2">
        <div className="relative grow basis-56">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} placeholder={t("Search student or ID…")} aria-label={t("Search student or ID…")} className="pl-9 rounded-xl" />
        </div>
        {showStream && <StreamSelect value={filters.stream} onChange={(stream) => setFilters({ ...filters, stream })} />}
        <SectionSelect sections={sections} value={filters.section} onChange={(section) => setFilters({ ...filters, section })} />
      </div>
      <Card className="border-0 shadow-sm rounded-2xl">
        <CardContent className="p-5">
          {!students ? <p className="py-10 text-center text-muted-foreground animate-pulse">{t("Loading…")}</p>
          : students.length === 0 ? <p className="py-10 text-center text-muted-foreground">{t("No students found.")}</p> : (
            <Table head={["Student", "Section", "Attempts", "Correct answers", "Strongest subject", "Weakest subject", ""]}>
              {students.map((s) => (
                <tr key={s.id}>
                  <td><p className="font-semibold">{s.fullName}</p><p className="text-xs text-muted-foreground">{s.studentId}</p></td>
                  <td>{s.classSection ?? "—"}</td>
                  <td className="tabular-nums">{s.attempts}</td>
                  <td>{s.accuracy === null ? "—" : <PercentBar value={s.accuracy} />}</td>
                  <td>{s.strongest ? `${t(s.strongest.subject)} (${s.strongest.pct}%)` : "—"}</td>
                  <td>{s.weakest ? `${t(s.weakest.subject)} (${s.weakest.pct}%)` : "—"}</td>
                  <td><Link className="font-semibold text-primary hover:underline" href={`${base}/students/${s.id}`}>{t("Details")}</Link></td>
                </tr>
              ))}
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/** Strengths, weaknesses, attempts and remarks of one student. */
export function StudentPerformanceDetail({ studentId, base, showHeader }: { studentId: string; base: string; showHeader?: boolean }) {
  const { t } = useI18n();
  const { toast } = useToast();
  const [data, setData] = useState<StudentPerformance | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(
    () => staffApi.student(studentId).then(setData).catch((err) => setError(err.message)),
    [studentId]
  );
  useEffect(() => { void load(); }, [load]);

  const handleRemark = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await staffApi.addRemark(studentId, message);
      setMessage("");
      toast({ title: "Success", description: "Remark saved. The student can now see it." });
      await load();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("Delete this remark?"))) return;
    try {
      await staffApi.deleteRemark(id);
      await load();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  if (error) return <p className="text-destructive">{t(error)}</p>;
  if (!data) return <p className="animate-pulse text-muted-foreground">{t("Loading…")}</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {showHeader ? (
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{data.student.fullName}</h1>
            <p className="text-sm text-muted-foreground">
              {[data.student.studentId, data.student.classSection, t(data.student.stream === "NATURAL_SCIENCE" ? "Natural Science" : "Social Science")].filter(Boolean).join(" · ")}
            </p>
          </div>
        ) : <h2 className="text-xl font-bold">{t("Strengths and weaknesses")}</h2>}
        <Button variant="outline" className="no-print gap-2" onClick={() => window.print()}><Printer className="w-4 h-4" /> {t("Print")}</Button>
      </div>

      <SummaryCard subjects={data.subjects} topics={data.topics} />
      <div className="grid gap-5 xl:grid-cols-2">
        <SubjectTable stats={data.subjects} />
        <TopicTable topics={data.topics} />
      </div>

      <Section title="Remarks from teachers and the director">
        <RemarkList remarks={data.remarks} onDelete={handleDelete} />
        <form onSubmit={handleRemark} className="no-print mt-4 space-y-3">
          <Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t("Write a remark for this student")} aria-label={t("Write a remark for this student")} minLength={3} maxLength={2000} required />
          <Button type="submit" disabled={saving}>{saving ? t("Saving…") : t("Save remark")}</Button>
        </form>
      </Section>

      <Section title="Exam History">
        {data.attempts.length === 0 ? <Empty>No completed exam or practice yet.</Empty> : (
          <Table head={["Subject", "Type", "Score", "Date", ""]}>
            {data.attempts.map((a) => (
              <tr key={a.id}>
                <td className="font-medium">{t(a.subject?.name ?? "Unknown Subject")}{a.year ? ` · ${a.year}` : ""}</td>
                <td>{a.scheduledExam?.title ?? t(a.mode === "PRACTICE" ? "Practice Mode" : "Exam Mode")}</td>
                <td className="tabular-nums whitespace-nowrap">{a.score}/{a.totalQuestions} ({percent(a.score, a.totalQuestions)}%)</td>
                <td className="whitespace-nowrap">{dayjs(a.startTime).format("MMM D, YYYY")}</td>
                <td className="no-print"><Link className="font-semibold text-primary hover:underline" href={`${base}/results/${a.id}`}>{t("Review")}</Link></td>
              </tr>
            ))}
          </Table>
        )}
      </Section>
    </div>
  );
}
