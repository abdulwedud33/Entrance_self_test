"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, instructorApi, Question, Subject } from "@/lib/api";
import { useToast } from "@/components/ui/toaster";
import { QuestionTools } from "@/components/question-form";
import { QuestionList } from "@/components/question-list";
import { useI18n } from "@/hooks/use-i18n";
import { QuestionListBones, ToolBones } from "@/components/skeletons";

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
        <h1 className="text-2xl font-bold">{t("My Questions")}</h1>
        {data ? <QuestionTools subjects={data.subjects} subjectId={data.subjects.length === 1 ? data.subjects[0].id : undefined} onSaved={load} /> : <ToolBones />}
      </div>
      {data
        ? <QuestionList questions={data.questions} subjects={data.subjects} showSubject onChanged={load} />
        : <QuestionListBones />}
    </div>
  );
}
