"use client";

import { useEffect, useRef, useState } from "react";
import { adminApi, CreateQuestionData, Difficulty, Question, Subject } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/misc";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MathText } from "@/components/math-text";
import { QuestionImage } from "@/components/question-image";
import { ImportDialog } from "@/components/import-dialog";
import { useToast } from "@/components/ui/toaster";
import { Plus } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";

export const OPTIONS = ["A", "B", "C", "D"] as const;
export const DIFFICULTIES: { value: Difficulty; label: string }[] = [
  { value: "EASY", label: "Easy" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HARD", label: "Hard" },
];

const SYMBOLS = ["²", "³", "√", "π", "θ", "α", "β", "Δ", "λ", "Ω", "μ", "∞", "±", "×", "÷", "≤", "≥", "≠", "≈", "°", "∑", "∫", "→", "⇌", "½", "^{ }", "_{ }"];
const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

const TEMPLATE =
  "subject,topic,question,option_a,option_b,option_c,option_d,correct,explanation,difficulty,exam_year,source\n" +
  'Physics,Mechanics,What is the SI unit of force?,Joule,Watt,Newton,Pascal,C,Force is measured in newtons (N).,easy,2016,National Exam 2016 E.C.\n';

const blank = (subjectId: string): CreateQuestionData => ({
  questionText: "", optionA: "", optionB: "", optionC: "", optionD: "", correctAnswer: "A",
  year: null, subjectId, topic: "", difficulty: "MEDIUM", explanation: "", source: "", imageId: null,
});

const fromQuestion = (q: Question): CreateQuestionData => ({
  questionText: q.questionText, optionA: q.optionA, optionB: q.optionB, optionC: q.optionC, optionD: q.optionD,
  correctAnswer: q.correctAnswer as CreateQuestionData["correctAnswer"],
  year: q.year, subjectId: q.subjectId, topic: q.topic ?? "", difficulty: q.difficulty,
  explanation: q.explanation ?? "", source: q.source ?? "", imageId: q.imageId,
});

export function useSubjectLabel() {
  const { t } = useI18n();
  return (s: Subject) =>
    s.name.endsWith(")") // Already says which stream, as in "Mathematics (Natural)"
      ? t(s.name)
      : `${t(s.name)} (${t(s.type === "SHARED" ? "Shared" : s.stream === "NATURAL_SCIENCE" ? "Natural" : "Social")})`;
}

interface QuestionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subjects: Subject[];
  /** The question to edit; leave out to add a new one. */
  question?: Question | null;
  defaultSubjectId?: string;
  onSaved: () => void;
}

export function QuestionDialog({ open, onOpenChange, subjects, question, defaultSubjectId, onSaved }: QuestionDialogProps) {
  const { t } = useI18n();
  const { toast } = useToast();
  const subjectLabel = useSubjectLabel();
  const [form, setForm] = useState<CreateQuestionData>(blank(""));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const lastField = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (open) setForm(question ? fromQuestion(question) : blank(defaultSubjectId ?? (subjects.length === 1 ? subjects[0].id : "")));
    // Only when the dialog opens: a background refresh must not wipe what is being typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (patch: Partial<CreateQuestionData>) => setForm((prev) => ({ ...prev, ...patch }));

  const insertSymbol = (symbol: string) => {
    const field = lastField.current;
    if (!field) return;
    const name = field.name as "questionText";
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    // Leave the cursor between the braces of ^{ } and _{ }.
    const text = symbol.replace(" ", "");
    set({ [name]: field.value.slice(0, start) + text + field.value.slice(end) });
    const cursor = start + (symbol.includes("{") ? 2 : text.length);
    requestAnimationFrame(() => { field.focus(); field.setSelectionRange(cursor, cursor); });
  };

  const handleImage = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      toast({ title: "Error", description: "The image is too large (maximum 1.5 MB)", variant: "destructive" });
      return;
    }
    setUploading(true);
    try {
      const { id } = await adminApi.uploadImage(file);
      set({ imageId: id });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (question) await adminApi.updateQuestion(question.id, form);
      else await adminApi.createQuestion(form);
      toast({ title: "Success", description: question ? "Question updated successfully" : "Question added successfully" });
      onOpenChange(false);
      onSaved();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const track = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => { lastField.current = e.target; };
  const preview = [form.questionText, ...OPTIONS.map((o) => form[`option${o}`]), form.explanation].some((v) => /[\^_]/.test(v));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl md:text-2xl font-bold">{question ? t("Edit Question") : t("Add Question")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5 mt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="q-subject">{t("Subject")}</Label>
              <NativeSelect id="q-subject" className="w-full" value={form.subjectId} onChange={(e) => set({ subjectId: e.target.value })} required>
                <option value="">{t("Select subject")}</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{subjectLabel(s)}</option>)}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor="q-topic">{t("Topic")}</Label>
              <Input id="q-topic" value={form.topic} maxLength={100} onChange={(e) => set({ topic: e.target.value })} placeholder={t("e.g. Algebra")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="q-difficulty">{t("Difficulty")}</Label>
              <NativeSelect id="q-difficulty" className="w-full" value={form.difficulty} onChange={(e) => set({ difficulty: e.target.value as Difficulty })}>
                {DIFFICULTIES.map((d) => <option key={d.value} value={d.value}>{t(d.label)}</option>)}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor="q-year">{t("Past paper year")}</Label>
              <Input id="q-year" type="number" min={1990} max={2100} value={form.year ?? ""} onChange={(e) => set({ year: e.target.value ? Number(e.target.value) : null })} />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("Leave the year empty for questions you wrote yourself. Maths notation: x^2, x^{n+1}, H_2O, a_{n}.")}
          </p>

          <div role="group" aria-label={t("Maths symbols")} className="flex flex-wrap gap-1">
            {SYMBOLS.map((symbol) => (
              <button
                key={symbol} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insertSymbol(symbol)}
                className="tap min-w-8 max-lg:min-w-11 rounded-md border bg-muted px-2 py-1 text-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {symbol}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor="q-text">{t("Question Text")}</Label>
            <Textarea id="q-text" name="questionText" rows={4} value={form.questionText} onFocus={track} onChange={(e) => set({ questionText: e.target.value })} placeholder={t("Enter the question fully here…")} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="q-image">{t("Picture or diagram (optional)")}</Label>
            {form.imageId ? (
              <div className="space-y-2">
                <QuestionImage id={form.imageId} alt={t("Picture for the question")} className="max-h-48" />
                <Button type="button" variant="outline" size="sm" onClick={() => set({ imageId: null })}>{t("Remove the picture")}</Button>
              </div>
            ) : (
              <Input id="q-image" type="file" accept="image/jpeg,image/png,image/gif,image/webp" disabled={uploading} onChange={(e) => handleImage(e.target.files?.[0])} />
            )}
            {uploading && <p className="text-xs text-muted-foreground">{t("Uploading…")}</p>}
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium mb-2">{t("Options (select the correct one)")}</legend>
            {OPTIONS.map((option) => (
              <div key={option} className="flex items-center gap-3">
                <input
                  type="radio" name="correct" className="h-6 w-6 shrink-0 md:h-5 md:w-5 accent-emerald-600" checked={form.correctAnswer === option}
                  onChange={() => set({ correctAnswer: option })} aria-label={t("Option {option} is correct", { option })}
                />
                <span className="font-bold w-4">{option}</span>
                <Input name={`option${option}`} aria-label={`${t("Option")} ${option}`} value={form[`option${option}`]} onFocus={track} onChange={(e) => set({ [`option${option}`]: e.target.value })} required />
              </div>
            ))}
          </fieldset>

          <div className="space-y-2">
            <Label htmlFor="q-explanation">{t("Explanation shown after the exam (optional)")}</Label>
            <Textarea id="q-explanation" name="explanation" rows={2} value={form.explanation} onFocus={track} onChange={(e) => set({ explanation: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="q-source">{t("Source (optional)")}</Label>
            <Input id="q-source" value={form.source} maxLength={200} onChange={(e) => set({ source: e.target.value })} placeholder={t("e.g. National Exam 2016 E.C.")} />
          </div>

          {preview && (
            <div className="rounded-xl border bg-muted/40 p-4 text-sm space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">{t("Preview")}</p>
              <p className="font-semibold"><MathText text={form.questionText} /></p>
              {OPTIONS.map((o) => <p key={o}>{o}. <MathText text={form[`option${o}`]} /></p>)}
              <p className="text-muted-foreground"><MathText text={form.explanation} /></p>
            </div>
          )}

          <div className="flex gap-3 max-sm:sticky max-sm:-bottom-5 max-sm:-mx-5 max-sm:border-t max-sm:bg-background max-sm:px-5 max-sm:py-3">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => onOpenChange(false)}>{t("Cancel")}</Button>
            <Button type="submit" className="flex-1" disabled={saving || uploading}>{saving ? t("Saving…") : t("Save Question")}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** The "Import CSV" and "Add Question" buttons. */
export function QuestionTools({ subjects, subjectId, onSaved }: { subjects: Subject[]; subjectId?: string; onSaved: () => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap gap-2 max-sm:w-full [&>button]:max-sm:flex-1">
      <ImportDialog
        title="Import questions from CSV"
        template={TEMPLATE}
        templateName="questions-example.csv"
        hint="Topic, explanation, difficulty (easy, medium or hard), exam_year and source may be empty. Subject names must match the English names in this system. Pictures cannot be imported; add them afterwards by editing the question. Save Excel files as “CSV UTF-8”."
        onImport={(file) => adminApi.importQuestions(file, subjectId)}
        onDone={onSaved}
      />
      <Button className="gap-2 rounded-xl" onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> {t("Add Question")}</Button>
      <QuestionDialog open={open} onOpenChange={setOpen} subjects={subjects} defaultSubjectId={subjectId} onSaved={onSaved} />
    </div>
  );
}
