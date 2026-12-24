"use client";

import { Children, cloneElement, isValidElement } from "react";
import { Remark, SubjectStat, TopicStat } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2 } from "lucide-react";
import dayjs from "dayjs";
import { cn } from "@/lib/utils";
import { TranslateFn, useI18n } from "@/hooks/use-i18n";

const STRONG_PERCENT = 70;
const PASS_PERCENT = 50;
/** Answers needed before a subject is called strong or weak. */
const MIN_ANSWERS = 5;

export function Section({ title, hint, children, className }: { title: string; hint?: string; children: React.ReactNode; className?: string }) {
  const { t } = useI18n();
  return (
    <Card className={cn("min-w-0 border-0 shadow-sm rounded-2xl", className)}>
      <CardHeader className="p-4 pb-3 md:p-5 md:pb-3">
        <CardTitle className="text-lg font-bold">{t(title)}</CardTitle>
        {hint && <p className="text-sm text-muted-foreground">{t(hint)}</p>}
      </CardHeader>
      <CardContent className="p-4 pt-0 md:p-5 md:pt-0">{children}</CardContent>
    </Card>
  );
}

export function PercentBar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-20 md:w-24 md:shrink-0 rounded-full bg-secondary overflow-hidden" aria-hidden>
        <div className={cn("h-full", value >= PASS_PERCENT ? "bg-emerald-500" : "bg-red-400")} style={{ width: `${value}%` }} />
      </div>
      <span className="whitespace-nowrap tabular-nums text-sm font-semibold">{value}%</span>
    </div>
  );
}

function LevelBadge({ pct, answered }: { pct: number; answered: number }) {
  const { t } = useI18n();
  const [label, style] =
    answered < MIN_ANSWERS ? ["Too few answers", "bg-slate-100 dark:bg-muted text-slate-600 dark:text-slate-300"]
    : pct >= STRONG_PERCENT ? ["Strong", "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200"]
    : pct < PASS_PERCENT ? ["Weak", "bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200"]
    : ["Developing", "bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200"];
  return <Badge variant="outline" className={cn("border-transparent", style)}>{t(label)}</Badge>;
}

/** The link at the end of a table row. */
export const ROW_LINK = "tap inline-flex min-w-11 items-center font-semibold text-primary hover:underline";

/** Children are plain `<tr>` rows. On phones every row becomes a block whose cells carry their column name. */
export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  const { t } = useI18n();
  const rows = Children.map(children, (row) => {
    if (!isValidElement<React.PropsWithChildren>(row)) return row;
    const cells = Children.toArray(row.props.children).map((cell, i) =>
      isValidElement(cell) && head[i] ? cloneElement(cell as React.ReactElement, { "data-label": t(head[i]) }) : cell
    );
    return cloneElement(row, undefined, cells);
  });
  return (
    <div className="overflow-x-auto">
      <table className="stack-table w-full text-sm [&_td]:py-2.5 [&_td]:pr-4 [&_th]:py-2 [&_th]:pr-4">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            {head.map((h, i) => <th key={i} className="font-semibold whitespace-nowrap">{t(h)}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y">{rows}</tbody>
      </table>
    </div>
  );
}

export const Empty = ({ children }: { children: string }) => {
  const { t } = useI18n();
  return <p className="text-sm text-muted-foreground">{t(children)}</p>;
};

export function SubjectTable({ stats, title = "Performance by subject" }: { stats: SubjectStat[]; title?: string }) {
  const { t } = useI18n();
  return (
    <Section title={title}>
      {stats.length === 0 ? <Empty>No completed exam or practice yet.</Empty> : (
        <Table head={["Subject", "Questions", "Correct", "Result", "Level"]}>
          {stats.map((s) => (
            <tr key={s.subjectId}>
              <td className="font-medium">{t(s.subject)}</td>
              <td className="tabular-nums">{s.answered}</td>
              <td className="tabular-nums">{s.correct}</td>
              <td><PercentBar value={s.pct} /></td>
              <td><LevelBadge pct={s.pct} answered={s.answered} /></td>
            </tr>
          ))}
        </Table>
      )}
    </Section>
  );
}

export function TopicTable({ topics, hint }: { topics: TopicStat[]; hint?: string }) {
  const { t } = useI18n();
  return (
    <Section title="Weakest topics" hint={hint}>
      {topics.length === 0 ? <Empty>Not enough data yet.</Empty> : (
        <Table head={["Subject", "Topic", "Questions", "Correct"]}>
          {topics.map((s) => (
            <tr key={`${s.subject}/${s.topic}`}>
              <td>{t(s.subject)}</td>
              <td className="font-medium">{s.topic === "General" ? t("General") : s.topic}</td>
              <td className="tabular-nums">{s.answered}</td>
              <td><PercentBar value={s.pct} /></td>
            </tr>
          ))}
        </Table>
      )}
    </Section>
  );
}

function summaryLines(subjects: SubjectStat[], topics: TopicStat[], t: TranslateFn): string[] {
  const judged = subjects.filter((s) => s.answered >= MIN_ANSWERS).sort((a, b) => b.pct - a.pct);
  if (judged.length === 0) {
    return [t("Not enough data yet. Complete more exams or practice sessions to see strengths and weaknesses.")];
  }
  const strong = judged.filter((s) => s.pct >= STRONG_PERCENT);
  const weak = judged.filter((s) => s.pct < PASS_PERCENT);
  const revise = topics
    .filter((s) => s.pct < PASS_PERCENT)
    .slice(0, 5)
    .map((s) => `${t(s.subject)}: ${s.topic === "General" ? t("General") : s.topic}`);
  return [
    ...strong.map((s) => t("Strong in {subject} ({pct}% correct).", { subject: t(s.subject), pct: s.pct })),
    ...weak.map((s) => t("Needs improvement in {subject} ({pct}% correct).", { subject: t(s.subject), pct: s.pct })),
    ...(revise.length ? [t("Topics to revise: {topics}.", { topics: revise.join("; ") })] : []),
    ...(!strong.length && !weak.length ? [t("Results are average in all subjects. Keep practising to move to the strong level.")] : []),
  ];
}

export function SummaryCard({ subjects, topics }: { subjects: SubjectStat[]; topics: TopicStat[] }) {
  const { t } = useI18n();
  return (
    <Section title="Summary">
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {summaryLines(subjects, topics, t).map((line) => <li key={line}>{line}</li>)}
      </ul>
    </Section>
  );
}

const ROLE_LABEL = { ADMIN: "Director / Administrator", INSTRUCTOR: "Instructor", STUDENT: "Student" } as const;

export function RemarkList({ remarks, onDelete }: { remarks: Remark[]; onDelete?: (id: string) => void }) {
  const { t } = useI18n();
  if (remarks.length === 0) return <Empty>No remarks yet.</Empty>;
  return (
    <ul className="space-y-3">
      {remarks.map((r) => (
        <li key={r.id} className="flex items-start justify-between gap-3 rounded-xl bg-muted/50 p-3 md:p-4">
          <div>
            <p className="text-sm whitespace-pre-line">{r.message}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {r.authorName} ({t(ROLE_LABEL[r.authorRole])}) · {dayjs(r.createdAt).format("MMM D, YYYY")}
            </p>
          </div>
          {onDelete && r.canDelete && (
            <Button variant="ghost" size="icon" className="no-print shrink-0 text-red-500" aria-label={t("Delete")} onClick={() => onDelete(r.id)}>
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
