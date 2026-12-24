"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { examApi, studentApi, StudentHome } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toaster";
import { PercentBar, RemarkList, Section } from "@/components/analysis";
import { CalendarClock } from "lucide-react";
import dayjs from "dayjs";
import { useI18n } from "@/hooks/use-i18n";

/** Unfinished work, scheduled exams, remarks and subjects on the student's home page. */
export function StudentHomeSections() {
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const [home, setHome] = useState<StudentHome | null>(null);
  const [starting, setStarting] = useState(false);

  const load = useCallback(
    () => studentApi.home().then(setHome).catch((err) => toast({ title: "Error", description: err.message, variant: "destructive" })),
    [toast]
  );
  useEffect(() => { void load(); }, [load]);

  const start = async (examId: string, title: string, minutes: number) => {
    if (!confirm(t("Start “{title}” now? You have {n} minutes and can take it only once.", { title, n: minutes }))) return;
    setStarting(true);
    try {
      const { attemptId } = await examApi.startScheduled(examId);
      router.push(`/student/attempt/${attemptId}`);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
      setStarting(false);
      void load();
    }
  };

  const discard = async (id: string) => {
    if (!confirm(t("Delete this unfinished practice?"))) return;
    try {
      await examApi.discard(id);
      await load();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  if (!home) return <div className="h-40 animate-pulse rounded-2xl bg-muted" />;

  return (
    <>
      {home.open.length > 0 && (
        <Section title="Continue where you stopped" className="ring-2 ring-orange-300">
          <ul className="divide-y">
            {home.open.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="font-semibold">{a.title ?? t(a.subject?.name)}{a.year ? ` · ${a.year}` : ""}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("{answered} of {total} answered", { answered: a.answered, total: a.totalQuestions })} · {t("Ends at {time}", { time: dayjs(a.endsAt).format("HH:mm") })}
                  </p>
                </div>
                <div className="flex gap-2 max-sm:ml-auto">
                  {a.mode === "PRACTICE" && <Button variant="ghost" size="sm" onClick={() => void discard(a.id)}>{t("Delete")}</Button>}
                  <Link href={`/student/attempt/${a.id}`}><Button size="sm">{t("Continue")}</Button></Link>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Exam schedule">
        {home.exams.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("No upcoming exams have been posted.")}</p>
        ) : (
          <ul className="divide-y">
            {home.exams.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex gap-3">
                  <CalendarClock className="mt-0.5 w-5 h-5 shrink-0 text-primary" />
                  <div>
                    <p className="font-semibold">{e.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {[t(e.subject.name), t("{n} question(s)", { n: e.questionCount }), t("{n} minutes", { n: e.durationMins }), t("{n} marks", { n: e.totalMarks })].join(" · ")}
                    </p>
                    <p className="text-sm">
                      {e.state === "OPEN"
                        ? t("Open until {date}", { date: dayjs(e.closesAt).format("MMM D, HH:mm") })
                        : t("Opens {date}", { date: dayjs(e.opensAt).format("MMM D, HH:mm") })}
                    </p>
                  </div>
                </div>
                {e.attempt?.isCompleted ? (
                  <Link href={`/student/results/${e.attempt.id}`}><Button variant="outline" size="sm">{t("See result")}</Button></Link>
                ) : e.attempt ? (
                  <Link href={`/student/attempt/${e.attempt.id}`}><Button size="sm">{t("Continue")}</Button></Link>
                ) : e.state === "OPEN" && (
                  <Button size="sm" disabled={starting} onClick={() => void start(e.id, e.title, e.durationMins)}>{t("Start exam")}</Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      {home.remarks.length > 0 && <Section title="Latest remarks"><RemarkList remarks={home.remarks} /></Section>}

      {home.subjects.length > 0 && (
        <Section title="Practise by subject">
          <div className="max-sm:divide-y sm:grid sm:gap-3 sm:grid-cols-2">
            {home.subjects.map((s) => (
              <Link key={s.id} href={`/student/exam?subject=${s.id}`} className="transition-shadow max-sm:flex max-sm:min-h-14 max-sm:items-center max-sm:justify-between max-sm:gap-3 max-sm:py-2.5 sm:rounded-xl sm:border sm:p-4 sm:hover:shadow-md">
                <span className="min-w-0">
                  <span className="block font-semibold">{t(s.name)}</span>
                  <span className="block sm:mb-2 text-xs text-muted-foreground">{t("{n} question(s)", { n: s.questionCount })}</span>
                </span>
                {s.pct === null ? <p className="text-xs text-muted-foreground max-sm:max-w-32 max-sm:text-right">{t("Not practised yet")}</p> : <PercentBar value={s.pct} />}
              </Link>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
