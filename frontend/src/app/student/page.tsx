"use client";

import dayjs from "dayjs";
import { useAuth } from "@/hooks/use-auth";
import { StudentHomeSections } from "@/components/student-home";
import { useI18n } from "@/hooks/use-i18n";

export default function StudentDashboard() {
  const { t } = useI18n();
  const { user } = useAuth();
  const s = user?.student;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{t("Welcome, {name}", { name: s?.fullName ?? user?.username ?? "" })}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {[dayjs().format("dddd, MMMM D, YYYY"), s?.studentId].filter(Boolean).join(" · ")}
        </p>
      </div>

      <StudentHomeSections />

      <details className="rounded-xl border bg-card px-4 md:px-5">
        <summary className="cursor-pointer py-4 font-semibold">{t("Before you start an exam")}</summary>
        <ul className="list-disc pb-5 space-y-1.5 pl-5 text-sm text-muted-foreground marker:text-border">
          <li>{t("Obtain the exam password from your administrator before starting.")}</li>
          <li>{t("Once started, the timer cannot be paused. Your answers are saved, so you can continue after a power or internet cut while time remains.")}</li>
          <li>{t("You may repeat practice and past papers as often as you like. A scheduled exam can be taken only once.")}</li>
          <li>{t("Results are shown immediately after submission with correct answers.")}</li>
        </ul>
      </details>
    </div>
  );
}
