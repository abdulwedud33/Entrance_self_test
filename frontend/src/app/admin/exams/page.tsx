"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, ScheduledExam, Subject } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useToast } from "@/components/ui/toaster";
import { useSubjectLabel } from "@/components/question-form";
import { CalendarClock, Pencil, Plus, Trash2 } from "lucide-react";
import dayjs from "dayjs";
import { useConfirm } from "@/hooks/use-confirm";
import { useI18n } from "@/hooks/use-i18n";

// The date fields work in the administrator's own time; the API uses UTC.
const LOCAL = "YYYY-MM-DDTHH:mm";
const newForm = () => {
  const opens = dayjs().add(1, "day").hour(8).minute(0);
  return { title: "", subjectId: "", questionCount: "20", durationMins: "60", totalMarks: "20", opensAt: opens.format(LOCAL), closesAt: opens.add(10, "hour").format(LOCAL) };
};

const stateOf = (exam: ScheduledExam) => {
  const now = dayjs();
  if (now.isBefore(exam.opensAt)) return { label: "Upcoming", style: "bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200" };
  if (now.isBefore(exam.closesAt)) return { label: "Open", style: "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200" };
  return { label: "Closed", style: "bg-slate-200 dark:bg-muted text-slate-700 dark:text-slate-200" };
};

export default function ExamsPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const { confirm } = useConfirm();
  const subjectLabel = useSubjectLabel();
  const [exams, setExams] = useState<ScheduledExam[] | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduledExam | null>(null);
  const [form, setForm] = useState(newForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, subjectList] = await Promise.all([adminApi.exams(), adminApi.subjects()]);
      setExams(list);
      setSubjects(subjectList);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  }, [toast]);
  useEffect(() => { void load(); }, [load]);

  const edit = (exam: ScheduledExam | null) => {
    setEditing(exam);
    setForm(exam ? {
      title: exam.title, subjectId: exam.subjectId,
      questionCount: String(exam.questionCount), durationMins: String(exam.durationMins), totalMarks: String(exam.totalMarks),
      opensAt: dayjs(exam.opensAt).format(LOCAL), closesAt: dayjs(exam.closesAt).format(LOCAL),
    } : newForm());
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        ...form,
        questionCount: Number(form.questionCount), durationMins: Number(form.durationMins), totalMarks: Number(form.totalMarks),
        opensAt: dayjs(form.opensAt).toISOString(), closesAt: dayjs(form.closesAt).toISOString(),
      };
      await (editing ? adminApi.updateExam(editing.id, data) : adminApi.createExam(data));
      toast({ title: "Success", description: "Exam saved" });
      setOpen(false);
      await load();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (exam: ScheduledExam) => {
    if (!(await confirm({ message: t("Delete the exam “{title}”?", { title: exam.title }), action: "Delete", danger: true }))) return;
    try {
      await adminApi.deleteExam(exam.id);
      await load();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  // Fields that would make the exam unequal once somebody has started it.
  const locked = Boolean(editing?.attemptCount);
  const field = (name: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="space-y-2">
      <Label htmlFor={name}>{t(label)}</Label>
      <Input id={name} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} required {...props} />
    </div>
  );

  return (
    <div className="space-y-5 md:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 md:gap-3 text-2xl md:text-3xl font-extrabold tracking-tight"><CalendarClock className="w-6 h-6 md:w-8 md:h-8 shrink-0 text-primary" /> {t("Scheduled Exams")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("Each student gets random questions and can take the exam once, between the opening and closing times.")}</p>
        </div>
        <Button className="gap-2 rounded-xl max-sm:w-full" onClick={() => edit(null)}><Plus className="w-4 h-4" /> {t("Schedule an exam")}</Button>
      </div>

      {!exams ? <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      : exams.length === 0 ? <p className="py-16 text-center text-muted-foreground">{t("No exams scheduled yet.")}</p>
      : exams.map((exam) => {
        const state = stateOf(exam);
        return (
          <Card key={exam.id} className="border-0 shadow-sm rounded-2xl">
            <CardContent className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 p-4 md:p-5">
              <div className="space-y-1">
                <p className="flex flex-wrap items-center gap-2 text-lg font-bold">{exam.title} <Badge variant="outline" className={`border-transparent ${state.style}`}>{t(state.label)}</Badge></p>
                <p className="text-sm text-muted-foreground">
                  {[subjectLabel(exam.subject), t("{n} question(s)", { n: exam.questionCount }), t("{n} minutes", { n: exam.durationMins }), t("{n} marks", { n: exam.totalMarks })].join(" · ")}
                </p>
                <p className="text-sm">{dayjs(exam.opensAt).format("MMM D, YYYY HH:mm")} – {dayjs(exam.closesAt).format("MMM D, YYYY HH:mm")}</p>
                <p className="text-xs text-muted-foreground">{t("{n} student(s) started", { n: exam.attemptCount })}</p>
              </div>
              <div className="flex gap-1 max-sm:ml-auto">
                <Button variant="ghost" size="icon" title={t("Edit")} aria-label={t("Edit")} onClick={() => edit(exam)}><Pencil className="w-4 h-4" /></Button>
                {exam.attemptCount === 0 && (
                  <Button variant="ghost" size="icon" title={t("Delete")} aria-label={t("Delete")} className="text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400" onClick={() => void handleDelete(exam)}><Trash2 className="w-4 h-4" /></Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl md:text-2xl font-bold">{t(editing ? "Edit exam" : "Schedule an exam")}</DialogTitle>
            <DialogDescription>
              {t(locked ? "Students have already started this exam. Only its title and dates can be changed." : "Students of the subject's stream see the exam on their home page.")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            {field("title", "Title", { maxLength: 150, minLength: 2 })}
            <div className="space-y-2">
              <Label htmlFor="exam-subject">{t("Subject")}</Label>
              <NativeSelect id="exam-subject" className="w-full" value={form.subjectId} disabled={locked} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} required>
                <option value="">{t("Select subject")}</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{subjectLabel(s)}</option>)}
              </NativeSelect>
            </div>
            <div className="grid grid-cols-3 gap-3 sm:gap-4 [&_input]:max-sm:px-2">
              {field("questionCount", "Questions", { type: "number", min: 1, max: 200, disabled: locked })}
              {field("durationMins", "Minutes", { type: "number", min: 1, max: 360, disabled: locked })}
              {field("totalMarks", "Total marks", { type: "number", min: 1, max: 1000, disabled: locked })}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("opensAt", "Opens", { type: "datetime-local" })}
              {field("closesAt", "Closes", { type: "datetime-local", min: form.opensAt })}
            </div>
            <Button type="submit" className="w-full" disabled={saving}>{t(saving ? "Saving…" : "Save exam")}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
