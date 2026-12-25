"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import dayjs from "dayjs";
import { examApi, ExamMode, ExamSetup, studentApi, StudentHome } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useToast } from "@/components/ui/toaster";
import {
  ArrowRight, Atom, Book, Brain, Calculator, ChevronLeft, ChevronRight, Coins, FlaskConical, Globe, Landmark, Languages, Leaf,
  Loader2, LucideIcon, Target, Timer,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/hooks/use-i18n";

const MODES: { value: ExamMode; title: string; details: string; icon: LucideIcon }[] = [
  {
    value: "PRACTICE",
    title: "Practice Mode",
    icon: Target,
    details: "See instant right or wrong feedback after each answer, including the correct answer when you miss one.",
  },
  {
    value: "EXAM",
    title: "Exam Mode",
    icon: Timer,
    details: "No answers are revealed during the timed exam. Review your complete score and answers after submitting.",
  },
];
const COUNTS = [10, 20, 30, 50];

/** A picture for each usual subject, so it is found at a glance. */
const ICONS: [RegExp, LucideIcon][] = [
  [/math/i, Calculator], [/biology/i, Leaf], [/physics/i, Atom], [/chemistry/i, FlaskConical], [/english/i, Languages],
  [/aptitude/i, Brain], [/geography/i, Globe], [/history/i, Landmark], [/economics/i, Coins],
];
function SubjectIcon({ name }: { name: string }) {
  const Icon = ICONS.find(([pattern]) => pattern.test(name))?.[1] ?? Book;
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary" aria-hidden>
      <Icon className="h-5 w-5" />
    </span>
  );
}

const NOTICE = "flex min-h-14 items-center justify-between gap-3 rounded-xl bg-feature px-4 py-3 text-feature-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function ExamPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  // The chosen subject is part of the address, so the phone's back button returns to the list.
  const subjectId = useSearchParams().get("subject");
  const [home, setHome] = useState<StudentHome | null>(null);
  const [setup, setSetup] = useState<ExamSetup | null>(null);
  const [mode, setMode] = useState<ExamMode>("PRACTICE");
  const [year, setYear] = useState("");
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState("");
  const [unseenFirst, setUnseenFirst] = useState(true);
  const [password, setPassword] = useState("");
  const [starting, setStarting] = useState(false);

  const open = (id: string | null) => window.history.pushState(null, "", id ? `/student/exam?subject=${id}` : "/student/exam");

  useEffect(() => {
    studentApi.home().then(setHome)
      .catch(() => toast({ title: "Error", description: "Failed to load subjects", variant: "destructive" }));
  }, [toast]);

  useEffect(() => {
    document.querySelector("main")?.scrollTo(0, 0);
    setSetup(null);
    if (!subjectId) return;
    let current = true;
    examApi.setup(subjectId)
      .then((options) => {
        if (!current) return;
        setSetup(options);
        setMode("PRACTICE");
        setYear("");
        setTopic("");
        setCount(options.questionCount > 20 ? "20" : "");
        setPassword("");
      })
      .catch((err) => {
        if (!current) return;
        toast({ title: "Error", description: err.message, variant: "destructive" });
        window.history.replaceState(null, "", "/student/exam");
      });
    return () => { current = false; };
  }, [subjectId, toast]);

  const subject = home?.subjects.find((s) => s.id === subjectId);
  const practice = mode === "PRACTICE";
  const needsPassword = !practice || setup?.practiceNeedsPassword;

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject) return;
    setStarting(true);
    try {
      const { attemptId } = await examApi.start({
        subjectId: subject.id,
        mode,
        password: needsPassword ? password : "",
        year: year ? Number(year) : null,
        ...(practice && { topic: topic || null, count: count ? Number(count) : null, unseenFirst }),
      });
      router.push(`/student/attempt/${attemptId}`);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
      setStarting(false);
    }
  };

  if (!subject) {
    const running = home?.open[0];
    const exam = running ? undefined : home?.exams.find((e) => e.state === "OPEN" && !e.attempt);
    return (
      <div className="space-y-4 md:space-y-6">
        <div>
          <h1 className="text-2xl font-bold">{t("Choose Your Subject")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("Tap a subject to practise or take a past paper.")}</p>
        </div>

        {running && (
          <Link href={`/student/attempt/${running.id}`} className={NOTICE}>
            <span className="min-w-0">
              <span className="block text-xs font-semibold">{t("Continue where you stopped")}</span>
              <span className="block font-bold break-words">{running.title ?? t(running.subject?.name)}</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0" aria-hidden />
          </Link>
        )}
        {exam && (
          <Link href="/student" className={NOTICE}>
            <span className="min-w-0">
              <span className="block text-xs font-semibold">{t("Exam open now")} · {t("Open until {date}", { date: dayjs(exam.closesAt).format("MMM D, HH:mm") })}</span>
              <span className="block font-bold break-words">{exam.title}</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0" aria-hidden />
          </Link>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
          {!home ? Array.from({ length: 6 }, (_, i) => <div key={i} className="h-36 animate-pulse rounded-xl bg-muted" />)
          : home.subjects.length === 0 ? <p className="col-span-full py-16 text-center text-muted-foreground">{t("No subjects available for your stream yet.")}</p>
          : home.subjects.map((s) => (
            <button
              key={s.id} onClick={() => open(s.id)}
              className="flex min-w-0 flex-col rounded-xl border bg-card p-3.5 text-left transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5"
            >
              <SubjectIcon name={s.name} />
              <span className="mt-3 block font-bold leading-snug break-words">{t(s.name)}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground sm:text-sm">{t("{n} question(s)", { n: s.questionCount })}</span>
              <span className="mt-auto flex w-full items-center gap-2 pt-3">
                {s.pct === null ? <span className="text-xs text-muted-foreground">{t("Not practised yet")}</span> : (
                  <>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                      <span className={cn("block h-full", s.pct >= 50 ? "bg-success" : "bg-destructive")} style={{ width: `${s.pct}%` }} />
                    </span>
                    <span className="text-xs font-semibold tabular-nums">{s.pct}%</span>
                  </>
                )}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const counts = [...COUNTS.filter((n) => n < (setup?.questionCount ?? 0)).map(String), ""];
  const empty = setup?.questionCount === 0;
  return (
    <div className="mx-auto max-w-2xl space-y-4 md:space-y-6">
      <div className="flex items-center gap-2 md:gap-3">
        <Button variant="ghost" size="icon" className="max-md:-ml-2 shrink-0" aria-label={t("Back")} onClick={() => open(null)}><ChevronLeft className="w-5 h-5" /></Button>
        <SubjectIcon name={subject.name} />
        <div className="min-w-0">
          <h1 className="text-lg font-bold leading-snug break-words md:text-2xl">{t(subject.name)}</h1>
          <p className="text-xs text-muted-foreground md:text-sm">{t("{n} question(s)", { n: subject.questionCount })}</p>
        </div>
      </div>

      {!setup ? <div className="h-72 animate-pulse rounded-xl bg-muted" /> : empty ? (
        <p className="rounded-xl border bg-card p-10 text-center text-muted-foreground">{t("No question banks available for this subject.")}</p>
      ) : (
        <form onSubmit={handleStart} className="space-y-4 md:space-y-6">
          <fieldset>
            <legend className="sr-only">{t("Choose your exam mode")}</legend>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              {MODES.map(({ value, title, icon: Icon }) => (
                <label
                  key={value}
                  className={cn(
                    "flex min-h-14 cursor-pointer items-center gap-2.5 rounded-xl border-2 bg-card px-3.5 py-2.5 font-bold leading-tight transition-colors focus-within:ring-2 focus-within:ring-ring sm:px-5",
                    mode === value ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground"
                  )}
                >
                  <input type="radio" name="mode" className="sr-only" checked={mode === value} onChange={() => { setMode(value); setYear(value === "EXAM" ? String(setup.years[0] ?? "") : ""); }} />
                  <Icon className="h-5 w-5 shrink-0" aria-hidden /> {t(title)}
                </label>
              ))}
            </div>
            <p className="mt-2.5 text-sm text-muted-foreground" aria-live="polite">{t(MODES.find((m) => m.value === mode)?.details)}</p>
          </fieldset>

          <Card>
            <CardContent className="grid grid-cols-2 gap-x-3 gap-y-4 p-4 md:gap-5 md:p-6">
              {practice && counts.length > 1 && (
                <fieldset className="col-span-2">
                  <legend className="mb-2 text-sm font-medium">{t("Number of questions")}</legend>
                  <div className="flex gap-1.5 sm:gap-2">
                    {counts.map((n) => (
                      <label
                        key={n}
                        className={cn(
                          "tap flex min-w-0 flex-1 cursor-pointer items-center justify-center rounded-lg border px-1 py-2 text-sm font-semibold tabular-nums transition-colors focus-within:ring-2 focus-within:ring-ring",
                          count === n ? "border-primary bg-primary text-primary-foreground" : "border-input"
                        )}
                      >
                        <input type="radio" name="count" className="sr-only" checked={count === n} onChange={() => setCount(n)} />
                        {n || t("All")}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <div className="min-w-0 space-y-2">
                <Label htmlFor="year">{t("Year")}</Label>
                <NativeSelect id="year" className="w-full" value={year} onChange={(e) => setYear(e.target.value)} required={!practice}>
                  {practice && <option value="">{t("All years")}</option>}
                  {setup.years.map((y) => <option key={y} value={y}>{y}</option>)}
                </NativeSelect>
              </div>
              {practice ? (
                <>
                  <div className="min-w-0 space-y-2">
                    <Label htmlFor="topic">{t("Topic")}</Label>
                    <NativeSelect id="topic" className="w-full" value={topic} onChange={(e) => setTopic(e.target.value)}>
                      <option value="">{t("All topics")}</option>
                      {setup.topics.map((name) => <option key={name} value={name}>{name}</option>)}
                    </NativeSelect>
                  </div>
                  <label className="tap col-span-2 flex items-center gap-3 text-sm">
                    <input type="checkbox" className="h-5 w-5 shrink-0 accent-primary" checked={unseenFirst} onChange={(e) => setUnseenFirst(e.target.checked)} />
                    {t("New questions first")}
                  </label>
                </>
              ) : (
                <p className="self-end pb-2 text-sm text-muted-foreground">
                  {setup.years.length ? t("Time limit: {n} minutes", { n: setup.durationMins }) : t("There are no past papers for this subject yet. Use practice mode.")}
                </p>
              )}
              {needsPassword && (
                <div className="col-span-2 space-y-2 border-t pt-4">
                  <Label htmlFor="exam-password">{t("Exam password")}</Label>
                  <Input id="exam-password" className="max-md:scroll-mb-28" type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} required />
                  <p className="text-xs text-muted-foreground">{t("Ask your administrator for it.")}</p>
                </div>
              )}
            </CardContent>
          </Card>
          {practice && <p className="text-xs text-muted-foreground">{t("You get 1.5 minutes for each question, and your answers are saved.")}</p>}

          <div className="max-md:sticky max-md:-bottom-4 max-md:-mx-4 max-md:border-t max-md:bg-card max-md:px-4 max-md:py-3 max-md:shadow-[0_-4px_12px_rgba(0,0,0,0.08)]">
            <Button type="submit" size="lg" className="w-full rounded-lg text-base font-bold max-md:h-12" disabled={starting || (!practice && !year)}>
              {starting ? <Loader2 className="w-5 h-5 animate-spin" /> : <>{t(practice ? "Start practice" : "Start exam")} <ArrowRight className="ml-2 w-5 h-5" /></>}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
