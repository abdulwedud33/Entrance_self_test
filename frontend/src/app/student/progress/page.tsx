"use client";

import { useEffect, useState } from "react";
import { Progress, studentApi } from "@/lib/api";
import { RemarkList, Section, SubjectTable, SummaryCard, TopicTable } from "@/components/analysis";
import { useI18n } from "@/hooks/use-i18n";
import { ProgressBones } from "@/components/skeletons";
import { useLoadFailed } from "@/components/load-failed";

export default function ProgressPage() {
  const { t } = useI18n();
  const [data, setData] = useState<Progress | null>(null);
  const loadFailed = useLoadFailed(data !== null);

  useEffect(() => { studentApi.progress().then(setData).catch(loadFailed); }, [loadFailed]);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t("My Progress")}</h1>
      {!data ? <ProgressBones /> : (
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
