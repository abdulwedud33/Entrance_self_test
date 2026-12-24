"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, instructorApi, Question, Subject } from "@/lib/api";
import { useToast } from "@/components/ui/toaster";
import { QuestionTools } from "@/components/question-form";
import { QuestionList } from "@/components/question-list";
import { BookOpen } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";

export default function InstructorQuestionsPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [data, setData] = useState<{ questions: Question[]; subjects: Subject[] } | null>(null);

  const load = useCallback(async () => {
    try {
      // The API limits both lists to the instructor's own subjects.
      const [questions, { instructor }] = await Promise.all([adminApi.questions(), instructorApi.dashboard()]);
      setData({ questions, subjects: instructor.subjects });
    } catch {
      toast({ title: "Error", description: "Failed to load questions", variant: "destructive" });
    }
  }, [toast]);
  useEffect(() => { void load(); }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 md:gap-3 text-2xl md:text-3xl font-extrabold tracking-tight"><BookOpen className="w-6 h-6 md:w-8 md:h-8 shrink-0 text-primary" /> {t("My Questions")}</h1>
        {data && <QuestionTools subjects={data.subjects} subjectId={data.subjects.length === 1 ? data.subjects[0].id : undefined} onSaved={load} />}
      </div>
      {data
        ? <QuestionList questions={data.questions} subjects={data.subjects} showSubject onChanged={load} />
        : <div className="h-72 animate-pulse rounded-2xl bg-muted" />}
    </div>
  );
}
