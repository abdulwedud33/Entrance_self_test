"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { Event, ExamAttempt, examApi, Progress, studentApi, StudentHome } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toaster";
import { PercentBar, RemarkList, ROW_LINK, Section, StatStrip } from "@/components/analysis";
import { BOXES, LastResults, NextBox, RingCard, WeakTopics } from "@/components/dashboard";
import { useConfirm } from "@/hooks/use-confirm";
import { useI18n } from "@/hooks/use-i18n";
import { percent } from "@/lib/utils";
import { StudentHomeBones } from "@/components/skeletons";
import { useLoadFailed } from "@/components/load-failed";
dayjs.extend(relativeTime);

const PASS_PERCENT = 50;
type Exam = StudentHome["exams"][number];

/** Everything on the student's dashboard below the greeting. */
export function StudentHomeSections() {
  const { t } = useI18n();
  const { toast } = useToast();
  const { confirm } = useConfirm();
  const router = useRouter();
  const [home, setHome] = useState<StudentHome | null>(null);
  const [results, setResults] = useState<ExamAttempt[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [starting, setStarting] = useState(false);
  const loadFailed = useLoadFailed(home !== null);

  const load = useCallback(async () => {
    try {
      const [homeData, resultList, progressData, eventList] = await Promise.all([
        studentApi.home(), studentApi.results(), studentApi.progress(), studentApi.events(),
      ]);
      setResults(resultList);
      setProgress(progressData);
      setEvents(eventList);
      setHome(homeData);
    } catch (err: any) {
      loadFailed(err);
    }
  }, [loadFailed]);
  useEffect(() => { void load(); }, [load]);

  const start = async (examId: string, title: string, minutes: number) => {
    if (!(await confirm({ message: t("Start “{title}” now? You have {n} minutes and can take it only once.", { title, n: minutes }), action: "Start exam" }))) return;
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
    if (!(await confirm({ message: t("Delete this unfinished practice?"), action: "Delete", danger: true }))) return;
    try {
      await examApi.discard(id);
      await load();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  if (!home || !progress) return <StudentHomeBones />;

  const examFacts = (e: Exam) => [
    t(e.subject.name), t("{n} question(s)", { n: e.questionCount }), t("{n} minutes", { n: e.durationMins }), t("{n} marks", { n: e.totalMarks }),
  ].join(" · ");
  const examTime = (e: Exam) => e.state === "OPEN"
    ? t("Open until {date}", { date: dayjs(e.closesAt).format("MMM D, HH:mm") })
    : t("Opens {date}", { date: dayjs(e.opensAt).format("MMM D, HH:mm") });

  const answered = progress.subjects.reduce((sum, s) => sum + s.answered, 0);
  const correct = progress.subjects.reduce((sum, s) => sum + s.correct, 0);
  const scores = results.map((r) => percent(r.score, r.totalQuestions));
  const weak = progress.topics.filter((s) => s.pct < PASS_PERCENT).slice(0, 4);
  const upcoming = events.filter((e) => dayjs(e.date).isAfter(dayjs())).sort((a, b) => dayjs(a.date).diff(b.date)).slice(0, 3);

  // The one thing to do next: unfinished work, then an exam that is open, then the next exam, then practice.
  const [running, ...otherRunning] = home.open;
  const nextExam = running ? undefined
    : home.exams.find((e) => e.state === "OPEN" && !e.attempt) ?? home.exams.find((e) => e.state === "UPCOMING" && !e.attempt);
  const otherExams = home.exams.filter((e) => e.id !== nextExam?.id);

  const heading = running ? "Continue where you stopped" : nextExam ? (nextExam.state === "OPEN" ? "Exam open now" : "Next exam") : "Ready to practise?";

  return (
    <>
      <div className="grid gap-5 lg:grid-cols-3">
        <NextBox
          heading={heading}
          title={running ? <>{running.title ?? t(running.subject?.name)}{running.year ? ` · ${running.year}` : ""}</> : nextExam?.title ?? t("Choose a subject and test yourself")}
          detail={running ? <>{t("{answered} of {total} answered", { answered: running.answered, total: running.totalQuestions })} · {t("Ends at {time}", { time: dayjs(running.endsAt).format("HH:mm") })}</>
            : nextExam ? examFacts(nextExam) : t("Each practice is saved, so you can see how you improve.")}
          progress={running && percent(running.answered, running.totalQuestions)}
          note={nextExam && examTime(nextExam)}
        >
          {running ? (
            <>
              <Button asChild><Link href={`/student/attempt/${running.id}`}>{t("Continue")}</Link></Button>
              {running.mode === "PRACTICE" && <Button variant="ghost" className="hover:bg-feature-foreground/10 hover:text-feature-foreground" onClick={() => void discard(running.id)}>{t("Delete")}</Button>}
            </>
          ) : nextExam?.state === "OPEN" ? (
            <Button disabled={starting} onClick={() => void start(nextExam.id, nextExam.title, nextExam.durationMins)}>{t("Start exam")}</Button>
          ) : (
            <Button asChild><Link href="/student/exam">{t("Start practice")}</Link></Button>
          )}
        </NextBox>
        <RingCard
          title="Correct answers" value={answered ? percent(correct, answered) : null}
          text={answered ? t("{correct} right out of {total} answers", { correct, total: answered }) : t("Your score appears here after your first practice.")}
        />
      </div>

      <StatStrip
        items={[
          { label: "Exams and practice", value: results.length, href: "/student/results" },
          { label: "Passed", value: scores.filter((s) => s >= PASS_PERCENT).length, href: "/student/results" },
          { label: "Best Score", value: scores.length ? `${Math.max(...scores)}%` : "—", href: "/student/results" },
          { label: "Subjects practised", value: `${home.subjects.filter((s) => s.pct !== null).length}/${home.subjects.length}`, href: "/student/progress" },
        ]}
      />

      <div className={BOXES}>
        <LastResults title="Your last results" results={results} base="/student" />

        <Section title="Practise by subject">
          <ul className="-my-2 divide-y">
            {home.subjects.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/student/exam?subject=${s.id}`}
                  className="group flex min-h-12 items-center justify-between gap-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="min-w-0 font-semibold break-words group-hover:underline">{t(s.name)}</span>
                  {s.pct === null ? <span className="shrink-0 text-muted-foreground">{t("Not practised yet")}</span> : <PercentBar value={s.pct} />}
                </Link>
              </li>
            ))}
          </ul>
        </Section>

        {(otherRunning.length > 0 || otherExams.length > 0) && (
          <Section title="Exam schedule">
            <ul className="divide-y text-sm">
              {otherRunning.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-semibold break-words">{a.title ?? t(a.subject?.name)}{a.year ? ` · ${a.year}` : ""}</p>
                    <p className="text-muted-foreground">{t("{answered} of {total} answered", { answered: a.answered, total: a.totalQuestions })} · {t("Ends at {time}", { time: dayjs(a.endsAt).format("HH:mm") })}</p>
                  </div>
                  <Button asChild size="sm"><Link href={`/student/attempt/${a.id}`}>{t("Continue")}</Link></Button>
                </li>
              ))}
              {otherExams.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-semibold break-words">{e.title}</p>
                    <p className="text-muted-foreground">{examFacts(e)}</p>
                    <p className="font-medium">{examTime(e)}</p>
                  </div>
                  {e.attempt?.isCompleted ? (
                    <Button asChild variant="outline" size="sm"><Link href={`/student/results/${e.attempt.id}`}>{t("See result")}</Link></Button>
                  ) : e.attempt ? (
                    <Button asChild size="sm"><Link href={`/student/attempt/${e.attempt.id}`}>{t("Continue")}</Link></Button>
                  ) : e.state === "OPEN" && (
                    <Button size="sm" disabled={starting} onClick={() => void start(e.id, e.title, e.durationMins)}>{t("Start exam")}</Button>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {weak.length > 0 && <WeakTopics topics={weak} href="/student/progress" />}

        {upcoming.length > 0 && (
          <Section title="Events" action={<Link href="/student/events" className={ROW_LINK}>{t("View All")}</Link>}>
            <ul className="space-y-3 text-sm">
              {upcoming.map((e) => (
                <li key={e.id} className="flex items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <span className="text-lg font-bold leading-none">{dayjs(e.date).format("D")}</span>
                    <span className="text-xs">{dayjs(e.date).format("MMM")}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold break-words">{e.title}</span>
                    <span className="block text-muted-foreground">{dayjs(e.date).fromNow()}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {home.remarks.length > 0 && <Section title="Latest remarks"><RemarkList remarks={home.remarks} /></Section>}
      </div>
    </>
  );
}
