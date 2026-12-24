"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ResultFilters, ResultPage, StaffFilters, staffApi } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { useToast } from "@/components/ui/toaster";
import { ROW_LINK, Table } from "@/components/analysis";
import { FilterBar } from "@/components/filter-bar";
import { BarChart2, Download } from "lucide-react";
import dayjs from "dayjs";
import { percent } from "@/lib/utils";
import { useI18n } from "@/hooks/use-i18n";

/** Loads the sections, subjects and exams used by the filter lists. */
export function useStaffFilters() {
  const [filters, setFilters] = useState<StaffFilters>({ sections: [], subjects: [], exams: [] });
  useEffect(() => { staffApi.filters().then(setFilters).catch(() => {}); }, []);
  return filters;
}

/** Waits until typing pauses before passing a value on. */
export function useDebounced<T>(value: T, ms = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

export function SectionSelect({ sections, value, onChange }: { sections: string[]; value?: string; onChange: (value: string) => void }) {
  const { t } = useI18n();
  if (sections.length === 0) return null;
  return (
    <NativeSelect value={value ?? ""} aria-label={t("Section")} onChange={(e) => onChange(e.target.value)}>
      <option value="">{t("All sections")}</option>
      {sections.map((s) => <option key={s} value={s}>{s}</option>)}
    </NativeSelect>
  );
}

export function StreamSelect({ value, onChange }: { value?: string; onChange: (value: string) => void }) {
  const { t } = useI18n();
  return (
    <NativeSelect value={value ?? ""} aria-label={t("Stream")} onChange={(e) => onChange(e.target.value)}>
      <option value="">{t("All streams")}</option>
      <option value="NATURAL_SCIENCE">{t("Natural Science")}</option>
      <option value="SOCIAL_SCIENCE">{t("Social Science")}</option>
    </NativeSelect>
  );
}

export function SubjectSelect({ subjects, value, onChange }: { subjects: StaffFilters["subjects"]; value?: string; onChange: (value: string) => void }) {
  const { t } = useI18n();
  if (subjects.length < 2) return null;
  return (
    <NativeSelect value={value ?? ""} aria-label={t("Subject")} onChange={(e) => onChange(e.target.value)}>
      <option value="">{t("All subjects")}</option>
      {subjects.map((s) => <option key={s.id} value={s.id}>{t(s.name)}</option>)}
    </NativeSelect>
  );
}

/** Results with filters, paging and CSV export. `base` is "/admin" or "/instructor". */
export function ResultsBrowser({ base }: { base: string }) {
  const { t } = useI18n();
  const { toast } = useToast();
  const lists = useStaffFilters();
  const [filters, setFilters] = useState<ResultFilters>({ page: 1 });
  const [data, setData] = useState<ResultPage | null>(null);
  const [exporting, setExporting] = useState(false);
  const settled = useDebounced(filters);

  useEffect(() => {
    let current = true;
    staffApi.results(settled)
      .then((page) => { if (current) setData(page); })
      .catch((err) => toast({ title: "Error", description: err.message, variant: "destructive" }));
    return () => { current = false; };
  }, [settled, toast]);

  const change = (patch: ResultFilters) => setFilters((prev) => ({ ...prev, page: 1, ...patch }));

  const handleExport = async () => {
    setExporting(true);
    try {
      await staffApi.exportResults(filters);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  const figures = [
    { label: "Total Submissions", value: data?.total ?? "—" },
    { label: "Successful Passes", value: data?.passed ?? "—" },
    { label: "Average score", value: data ? `${data.average}%` : "—" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 md:gap-3 text-2xl md:text-3xl font-extrabold tracking-tight"><BarChart2 className="w-6 h-6 md:w-8 md:h-8 shrink-0 text-primary" /> {t("Student results")}</h1>
        <Button variant="outline" className="gap-2 rounded-xl max-sm:w-full" onClick={handleExport} disabled={exporting || !data?.total}>
          <Download className="w-4 h-4" /> {t("Export CSV")}
        </Button>
      </div>

      <dl className="grid grid-cols-3 gap-2 md:gap-4">
        {figures.map((f) => (
          <Card key={f.label} className="border-0 shadow-sm rounded-2xl">
            <CardContent className="flex flex-col-reverse justify-end p-3 md:p-5">
              <dt className="text-xs md:text-sm leading-tight text-muted-foreground">{t(f.label)}</dt>
              <dd className="text-2xl md:text-3xl font-bold tabular-nums">{f.value}</dd>
            </CardContent>
          </Card>
        ))}
      </dl>

      <FilterBar
        search={{ value: filters.q ?? "", onChange: (q) => change({ q }), placeholder: "Search student or ID…" }}
        active={[filters.subjectId, filters.stream, filters.section, filters.type, filters.examId].filter(Boolean).length}
      >
        <SubjectSelect subjects={lists.subjects} value={filters.subjectId} onChange={(subjectId) => change({ subjectId })} />
        <StreamSelect value={filters.stream} onChange={(stream) => change({ stream })} />
        <SectionSelect sections={lists.sections} value={filters.section} onChange={(section) => change({ section })} />
        <NativeSelect value={filters.type ?? ""} aria-label={t("Type")} onChange={(e) => change({ type: e.target.value })}>
          <option value="">{t("Exams and practice")}</option>
          <option value="EXAM">{t("Exam Mode")}</option>
          <option value="PRACTICE">{t("Practice Mode")}</option>
          <option value="SCHEDULED">{t("Scheduled exam")}</option>
        </NativeSelect>
        {lists.exams.length > 0 && (
          <NativeSelect value={filters.examId ?? ""} aria-label={t("Scheduled exam")} onChange={(e) => change({ examId: e.target.value })} className="md:max-w-52">
            <option value="">{t("All exams")}</option>
            {lists.exams.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
          </NativeSelect>
        )}
      </FilterBar>

      <Card className="border-0 shadow-sm rounded-2xl">
        <CardContent className="p-4 md:p-5">
          {!data ? (
            <p className="py-10 text-center text-muted-foreground animate-pulse">{t("Loading…")}</p>
          ) : data.items.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground">{t("No results match your choice.")}</p>
          ) : (
            <Table head={["Student", "Section", "Subject", "Type", "Score", "Date", ""]}>
              {data.items.map((r) => {
                const pct = percent(r.score, r.totalQuestions);
                return (
                  <tr key={r.id}>
                    <td><p className="font-semibold">{r.student?.fullName}</p><p className="text-xs text-muted-foreground">{r.student?.studentId}</p></td>
                    <td>{r.student?.classSection ?? "—"}</td>
                    <td>{t(r.subject?.name ?? "Unknown Subject")}{r.year ? ` · ${r.year}` : ""}</td>
                    <td>{r.scheduledExam?.title ?? t(r.mode === "PRACTICE" ? "Practice Mode" : "Exam Mode")}</td>
                    <td className="whitespace-nowrap">
                      <span className="font-semibold tabular-nums">{r.score}/{r.totalQuestions}</span>{" "}
                      <Badge variant="outline" className={pct >= 50 ? "border-transparent bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200" : "border-transparent bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200"}>{pct}%</Badge>
                    </td>
                    <td className="whitespace-nowrap">{dayjs(r.startTime).format("MMM D, YYYY HH:mm")}</td>
                    <td><Link className={ROW_LINK} href={`${base}/results/${r.id}`}>{t("Review")}</Link></td>
                  </tr>
                );
              })}
            </Table>
          )}
        </CardContent>
      </Card>

      {data && data.pages > 1 && (
        <div className="flex items-center justify-center gap-4">
          <Button variant="outline" size="sm" disabled={data.page <= 1} onClick={() => setFilters((p) => ({ ...p, page: data.page - 1 }))}>{t("Previous")}</Button>
          <span className="text-sm">{t("Page {page} of {pages}", { page: data.page, pages: data.pages })}</span>
          <Button variant="outline" size="sm" disabled={data.page >= data.pages} onClick={() => setFilters((p) => ({ ...p, page: data.page + 1 }))}>{t("Next")}</Button>
        </div>
      )}
    </div>
  );
}
