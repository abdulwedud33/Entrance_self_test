"use client";

import { useEffect, useState } from "react";
import { Progress, studentApi } from "@/lib/api";
import { RemarkList, Section, SubjectTable, SummaryCard, TopicTable } from "@/components/analysis";
import { TrendingUp } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";

export default function ProgressPage() {
  const { t } = useI18n();
  const [data, setData] = useState<Progress | null>(null);
  const [error, setError] = useState("");

  useEffect(() => { studentApi.progress().then(setData).catch((err) => setError(err.message)); }, []);

  return (
    <div className="space-y-5">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><TrendingUp className="w-6 h-6" /> {t("My Progress")}</h1>
      {error ? <p className="text-destructive">{t(error)}</p> : !data ? <div className="h-72 animate-pulse rounded-2xl bg-muted" /> : (
        <>
          <SummaryCard subjects={data.subjects} topics={data.topics} />
          <SubjectTable stats={data.subjects} />
          <TopicTable topics={data.topics} />
          <Section title="Remarks from teachers and the director"><RemarkList remarks={data.remarks} /></Section>
        </>
      )}
    </div>
  );
}
