"use client";

import { useMemo, useState } from "react";
import { adminApi, Question, Subject } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FilterBar } from "@/components/filter-bar";
import { NativeSelect } from "@/components/ui/native-select";
import { MathText } from "@/components/math-text";
import { QuestionImage } from "@/components/question-image";
import { DIFFICULTIES, OPTIONS, QuestionDialog } from "@/components/question-form";
import { useToast } from "@/components/ui/toaster";
import { Archive, ArchiveRestore, BookOpen, CheckCircle, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useConfirm } from "@/hooks/use-confirm";
import { useI18n } from "@/hooks/use-i18n";

const PAGE = 30;

interface QuestionListProps {
  questions: Question[];
  subjects: Subject[];
  /** Adds the subject to each question and to the filters. */
  showSubject?: boolean;
  onChanged: () => void;
}

export function QuestionList({ questions, subjects, showSubject, onChanged }: QuestionListProps) {
  const { t } = useI18n();
  const { toast } = useToast();
  const { confirm } = useConfirm();
  const [filter, setFilter] = useState({ text: "", subject: "", topic: "", year: "", difficulty: "", status: "" });
  const [shown, setShown] = useState(PAGE);
  const [editing, setEditing] = useState<Question | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const change = (patch: Partial<typeof filter>) => { setFilter((prev) => ({ ...prev, ...patch })); setShown(PAGE); };

  const years = useMemo(() => [...new Set(questions.flatMap((q) => q.year ?? []))].sort((a, b) => b - a), [questions]);
  const topics = useMemo(() => [...new Set(questions.flatMap((q) => q.topic || []))].sort(), [questions]);

  const visible = questions.filter((q) => {
    const text = filter.text.toLowerCase();
    return (
      (!text || [q.questionText, q.topic, q.source].some((v) => v?.toLowerCase().includes(text))) &&
      (!filter.subject || q.subjectId === filter.subject) &&
      (!filter.topic || q.topic === filter.topic) &&
      (!filter.year || (filter.year === "none" ? q.year === null : String(q.year) === filter.year)) &&
      (!filter.difficulty || q.difficulty === filter.difficulty) &&
      (!filter.status || q.isActive === (filter.status === "active"))
    );
  });

  const run = async (action: () => Promise<string>) => {
    try {
      const description = await action();
      toast({ title: "Success", description });
      onChanged();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const toggle = (q: Question) => run(async () => {
    await adminApi.setQuestionActive(q.id, !q.isActive);
    return q.isActive ? "Question retired. It will not appear in new exams." : "Question restored";
  });

  const remove = async (q: Question) => {
    if (!(await confirm({ message: t("Delete this question?"), action: "Delete", danger: true }))) return;
    void run(async () => {
      const { retired } = await adminApi.deleteQuestion(q.id);
      return retired ? "Students have already answered this question, so it was retired instead of deleted." : "Question removed";
    });
  };

  return (
    <div className="space-y-4">
      <FilterBar
        search={{ value: filter.text, onChange: (text) => change({ text }), placeholder: "Search text or topic" }}
        active={[filter.subject, filter.topic, filter.year, filter.difficulty, filter.status].filter(Boolean).length}
      >
        {showSubject && subjects.length > 1 && (
          <NativeSelect value={filter.subject} aria-label={t("Subject")} onChange={(e) => change({ subject: e.target.value })}>
            <option value="">{t("All subjects")}</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{t(s.name)}</option>)}
          </NativeSelect>
        )}
        {topics.length > 0 && (
          <NativeSelect value={filter.topic} aria-label={t("Topic")} onChange={(e) => change({ topic: e.target.value })} className="md:max-w-52">
            <option value="">{t("All topics")}</option>
            {topics.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
          </NativeSelect>
        )}
        <NativeSelect value={filter.year} aria-label={t("Year")} onChange={(e) => change({ year: e.target.value })}>
          <option value="">{t("All years")}</option>
          {years.map((year) => <option key={year} value={year}>{year}</option>)}
          <option value="none">{t("No year")}</option>
        </NativeSelect>
        <NativeSelect value={filter.difficulty} aria-label={t("Difficulty")} onChange={(e) => change({ difficulty: e.target.value })}>
          <option value="">{t("Any difficulty")}</option>
          {DIFFICULTIES.map((d) => <option key={d.value} value={d.value}>{t(d.label)}</option>)}
        </NativeSelect>
        <NativeSelect value={filter.status} aria-label={t("Status")} onChange={(e) => change({ status: e.target.value })}>
          <option value="">{t("Active and retired")}</option>
          <option value="active">{t("Active")}</option>
          <option value="retired">{t("Retired")}</option>
        </NativeSelect>
      </FilterBar>

      <p className="text-sm text-muted-foreground">{t("{n} question(s)", { n: visible.length })}</p>

      {visible.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-8 md:p-14 text-center text-muted-foreground">
            <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-30" />
            {t("No questions found for the selected criteria")}
          </CardContent>
        </Card>
      ) : visible.slice(0, shown).map((q) => (
        <Card key={q.id} className={cn("border-0 shadow-sm rounded-2xl", !q.isActive && "opacity-60")}>
          <CardContent className="p-4 md:p-5 space-y-3">
            <div className="flex items-start justify-between gap-x-3 gap-y-1 max-sm:flex-wrap">
              <div className="flex flex-wrap gap-1.5">
                {!q.isActive && <Badge variant="destructive">{t("Retired")}</Badge>}
                {showSubject && <Badge variant="outline">{t(q.subject?.name)}</Badge>}
                {q.year !== null && <Badge variant="secondary">{q.year}</Badge>}
                {q.topic && <Badge variant="outline">{q.topic}</Badge>}
                <Badge variant="outline">{t(DIFFICULTIES.find((d) => d.value === q.difficulty)?.label)}</Badge>
              </div>
              <div className="flex shrink-0 gap-1 max-sm:ml-auto max-sm:-my-1">
                <Button variant="ghost" size="icon" title={t("Edit")} aria-label={t("Edit")} onClick={() => { setEditing(q); setDialogOpen(true); }}><Pencil className="w-4 h-4" /></Button>
                <Button variant="ghost" size="icon" title={t(q.isActive ? "Retire" : "Restore")} aria-label={t(q.isActive ? "Retire" : "Restore")} onClick={() => void toggle(q)}>
                  {q.isActive ? <Archive className="w-4 h-4" /> : <ArchiveRestore className="w-4 h-4" />}
                </Button>
                <Button variant="ghost" size="icon" title={t("Delete")} aria-label={t("Delete")} className="text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400" onClick={() => remove(q)}><Trash2 className="w-4 h-4" /></Button>
              </div>
            </div>
            <p className="font-semibold leading-relaxed"><MathText text={q.questionText} /></p>
            <QuestionImage id={q.imageId} alt={t("Picture for the question")} className="max-h-56" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {OPTIONS.map((option) => {
                const correct = q.correctAnswer === option;
                return (
                  <div key={option} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2 text-sm", correct && "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200")}>
                    <span className="font-bold">{option}.</span>
                    <span className="min-w-0 flex-1 break-words"><MathText text={q[`option${option}`]} /></span>
                    {correct && <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-label={t("Correct")} />}
                  </div>
                );
              })}
            </div>
            {q.explanation && <p className="text-sm text-muted-foreground"><span className="font-semibold">{t("Explanation")}:</span> <MathText text={q.explanation} /></p>}
            <p className="text-xs text-muted-foreground">
              {[q.source, q.createdByName && `${t("Added by")} ${q.createdByName}`].filter(Boolean).join(" · ")}
            </p>
          </CardContent>
        </Card>
      ))}

      {visible.length > shown && (
        <Button variant="outline" className="w-full" onClick={() => setShown((n) => n + PAGE)}>{t("Show more")}</Button>
      )}
      <QuestionDialog open={dialogOpen} onOpenChange={setDialogOpen} subjects={subjects} question={editing} onSaved={onChanged} />
    </div>
  );
}
