"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ApiError, examApi, ExamSession } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { MathText } from "@/components/math-text";
import { QuestionImage } from "@/components/question-image";
import { OPTIONS } from "@/components/question-form";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, CloudOff, Flag, LayoutGrid, Send, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/hooks/use-i18n";

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/** Questions marked "look at this again". Kept on this phone only; losing them does no harm. */
const flagKey = (attemptId: string) => `flags:${attemptId}`;
function readFlags(attemptId: string): string[] {
  try { return JSON.parse(localStorage.getItem(flagKey(attemptId)) ?? "[]"); } catch { return []; }
}
function writeFlags(attemptId: string, flags: string[]) {
  try {
    if (flags.length) localStorage.setItem(flagKey(attemptId), JSON.stringify(flags));
    else localStorage.removeItem(flagKey(attemptId));
  } catch {} // Private browsing or a full phone
}

type Show = "all" | "blank" | "flagged";

export default function AttemptPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [session, setSession] = useState<ExamSession | null>(null);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [current, setCurrent] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "failed">("saved");
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  /** True from the first failed save until everything is saved, also while trying again. */
  const [offline, setOffline] = useState(false);
  const [flags, setFlags] = useState<string[]>([]);
  const [show, setShow] = useState<Show>("all");

  const topRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  const answersRef = useRef<Record<string, string>>({});
  const unsaved = useRef(new Map<string, string>());
  const saving = useRef(false);
  const submitted = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const showResult = useCallback(() => {
    writeFlags(id, []);
    router.replace(`/student/results/${id}`);
  }, [id, router]);

  useEffect(() => {
    let live = true;
    examApi.session(id)
      .then((s) => {
        if (!live) return;
        answersRef.current = s.answers;
        setAnswers(s.answers);
        // Continue at the first question without an answer.
        setCurrent(Math.max(0, s.questions.findIndex((q) => !s.answers[q.id])));
        setTimeLeft(s.secondsLeft);
        setFlags(readFlags(id));
        setSession(s);
      })
      .catch((err) => {
        if (!live) return;
        if (err instanceof ApiError && err.status === 409) showResult();
        else setError(err.message);
      });
    return () => { live = false; };
  }, [id, showResult]);

  const submit = useCallback(async (timeIsUp = false) => {
    if (submitted.current) return;
    submitted.current = true;
    setSubmitting(true);
    try {
      await examApi.submit(id, answersRef.current);
      unsaved.current.clear();
      if (timeIsUp) toast({ title: "Time is up", description: "Your exam was submitted automatically." });
      showResult();
    } catch (err: any) {
      submitted.current = false;
      setSubmitting(false);
      toast({ title: "Error", description: err.message, variant: "destructive" });
      // Saved answers are safe on the server; keep trying to hand in the rest.
      if (timeIsUp) setTimeout(() => void submit(true), 5000);
    }
  }, [id, showResult, toast]);

  // The end time is fixed once, so a sleeping tab still shows the right time when it wakes.
  useEffect(() => {
    if (!session) return;
    const end = Date.now() + session.secondsLeft * 1000;
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setTimeLeft(left);
      if (left === 0) {
        clearInterval(timer);
        void submit(true);
      }
    };
    const timer = setInterval(tick, 1000);
    tick();
    return () => clearInterval(timer);
  }, [session, submit]);

  /** Sends waiting answers one at a time so a later choice always wins. */
  const flush = useCallback(async () => {
    if (saving.current) return;
    saving.current = true;
    setSaveState("saving");
    try {
      while (unsaved.current.size > 0 && !submitted.current) {
        const [questionId, selected] = unsaved.current.entries().next().value!;
        await examApi.saveAnswer(id, questionId, selected);
        if (unsaved.current.get(questionId) === selected) unsaved.current.delete(questionId);
      }
      setSaveState("saved");
      setOffline(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) showResult(); // Submitted in another tab
      else { setSaveState("failed"); setOffline(true); }
    } finally {
      saving.current = false;
    }
  }, [id, showResult]);

  useEffect(() => {
    if (saveState !== "failed") return;
    const retry = setTimeout(() => void flush(), 5000);
    return () => clearTimeout(retry);
  }, [saveState, flush]);

  useEffect(() => {
    const online = () => { if (unsaved.current.size > 0) void flush(); };
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, [flush]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (unsaved.current.size > 0) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  // A new question starts at its first line, not where the last one was scrolled to.
  useEffect(() => { topRef.current?.closest("main")?.scrollTo({ top: 0, behavior: "instant" }); }, [current]);

  if (error) {
    return (
      <div className="py-20 text-center space-y-4">
        <p>{t(error)}</p>
        <Button onClick={() => router.push("/student")}>{t("Return to Home")}</Button>
      </div>
    );
  }
  if (!session) return <div className="h-96 animate-pulse rounded-2xl bg-muted" />;

  const practice = session.mode === "PRACTICE";
  const q = session.questions[current];
  const chosen = answers[q.id];
  const revealed = practice && Boolean(chosen);
  const blank = session.questions.length - session.questions.filter((x) => answers[x.id]).length;
  const last = current === session.questions.length - 1;

  const select = (option: string) => {
    if (revealed || submitting) return;
    answersRef.current = { ...answersRef.current, [q.id]: option };
    setAnswers(answersRef.current);
    unsaved.current.set(q.id, option);
    void flush();
    if (practice) requestAnimationFrame(() => feedbackRef.current?.scrollIntoView({ block: "nearest" }));
  };

  const goTo = (index: number) => { setCurrent(index); setListOpen(false); };

  const flagged = flags.includes(q.id);
  const toggleFlag = () => {
    const next = flagged ? flags.filter((x) => x !== q.id) : [...flags, q.id];
    setFlags(next);
    writeFlags(id, next);
  };

  const done = session.questions.length - blank;
  const counts: Record<Show, number> = { all: session.questions.length, blank, flagged: flags.length };
  const listed = session.questions
    .map((x, i) => ({ x, i }))
    .filter(({ x }) => show === "all" || (show === "blank" ? !answers[x.id] : flags.includes(x.id)));

  const questionList = (
    <>
      <div role="group" aria-label={t("Show")} className="flex w-full flex-wrap gap-2">
        {([["all", "All"], ["blank", "Not answered"], ["flagged", "Flagged"]] as [Show, string][]).map(([value, label]) => (
          <button
            key={value} type="button" aria-pressed={show === value} onClick={() => setShow(value)}
            className={cn("tap rounded-full border px-3.5 py-1 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", show === value ? "border-foreground bg-foreground text-background" : "bg-card text-foreground")}
          >
            {t(label)} ({counts[value]})
          </button>
        ))}
      </div>
      <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2.5 p-0.5 md:flex md:flex-wrap md:gap-2">
        {listed.map(({ x, i }) => {
          const answer = answers[x.id];
          const marked = flags.includes(x.id);
          return (
            <button
              key={x.id} type="button" onClick={() => goTo(i)} aria-current={i === current ? "true" : undefined}
              aria-label={`${t("Question {n}", { n: i + 1 })}: ${t(answer ? "Answered" : "Not answered")}${marked ? `, ${t("Flagged")}` : ""}`}
              className={cn(
                "relative h-11 md:h-9 md:w-9 rounded-lg border text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                answer && (!practice ? "border-primary bg-primary text-primary-foreground" : answer === x.correctAnswer ? "border-emerald-700 bg-emerald-700 text-white" : "border-red-600 bg-red-600 text-white"),
                i === current && "ring-2 ring-foreground ring-offset-2 ring-offset-background"
              )}
            >
              {i + 1}
              {marked && <span className="absolute -right-1.5 -top-1.5 rounded-full bg-amber-400 p-0.5 text-slate-900 ring-2 ring-card"><Flag className="h-3 w-3" fill="currentColor" aria-hidden /></span>}
            </button>
          );
        })}
        {listed.length === 0 && <p className="col-span-full py-2 text-sm text-muted-foreground">{t("No questions here.")}</p>}
      </div>
      <p className="text-xs text-muted-foreground">{t("Coloured numbers are answered. You can close this page and continue later while time remains.")}</p>
    </>
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartRef.current = null;
    // The full-screen picture is a React child of the card, but moving it around is not a swipe.
    if (e.touches.length !== 1 || !e.currentTarget.contains(e.target as Node)) return;
    const t0 = e.touches[0];
    touchStartRef.current = { x: t0.clientX, y: t0.clientY };
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    // Require a clear horizontal swipe so vertical scrolling is never hijacked.
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (dx < 0 && current < session.questions.length - 1) goTo(current + 1);
    else if (dx > 0 && current > 0) goTo(current - 1);
  };

  return (
    <div ref={topRef} className="mx-auto max-w-4xl space-y-4 pb-20 md:space-y-5 md:pb-0">
      <div className="sticky top-0 max-md:-top-4 z-10 overflow-hidden border-b bg-card shadow-sm max-md:-mx-4 max-md:-mt-4 md:rounded-2xl md:border">
      <div className="safe-top flex items-center gap-3 px-4 py-2 md:px-5 md:py-3">
        <Link href="/student" aria-label={t("Return to Home")} title={t("Return to Home")} className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-accent lg:hidden">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-bold">{session.title ?? t(session.subject?.name)}{session.year ? ` · ${session.year}` : ""}</h1>
          <p className="flex flex-wrap items-center gap-x-3 text-xs">
            <span className={practice ? "text-emerald-700 dark:text-emerald-400" : "text-blue-700 dark:text-blue-400"}>
              <span className="md:hidden">{t(practice ? "Practice Mode" : "Exam Mode")}</span>
              <span className="hidden md:inline">{t(practice ? "Practice Mode • Instant feedback" : "Exam Mode • Feedback after submit")}</span>
            </span>
            {!offline && (
              <span role="status" className="flex items-center gap-1 text-muted-foreground">
                {saveState === "saved" && <Check className="w-3.5 h-3.5" />}
                {t(saveState === "saved" ? "Saved" : "Saving…")}
              </span>
            )}
          </p>
        </div>
        <span role="timer" className={cn("shrink-0 rounded-xl px-3 md:px-4 py-1.5 text-lg md:text-xl font-bold tabular-nums", timeLeft < 60 ? "bg-red-600 text-white" : timeLeft < 300 ? "bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-100" : "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900")}>
          {clock(timeLeft)}
        </span>
      </div>
      {offline && (
        <div role="status" className="flex items-center justify-between gap-3 bg-red-50 dark:bg-red-950/50 py-1 pl-4 pr-2 text-sm font-semibold text-red-800 dark:text-red-200 md:px-5">
          <span className="flex items-center gap-2"><CloudOff className="w-4 h-4 shrink-0" /> {t("Not saved yet - trying again")}</span>
          <Button variant="outline" size="sm" className="shrink-0 rounded-full border-red-300 bg-card text-red-800 dark:border-red-700 dark:text-red-200" disabled={saveState === "saving"} onClick={() => void flush()}>{t("Retry")}</Button>
        </div>
      )}
      <div role="progressbar" aria-label={t("Answered")} aria-valuemin={0} aria-valuemax={session.questions.length} aria-valuenow={done} className="h-1 bg-muted">
        <div className="h-full bg-primary transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(done / session.questions.length) * 100}%` }} />
      </div>
      </div>

      <Card className="border-0 shadow-sm rounded-2xl" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        <CardContent className="space-y-5 p-4 md:space-y-6 md:p-8">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-primary">{t("Question {n} of {total}", { n: current + 1, total: session.questions.length })}</p>
              <button
                type="button" aria-pressed={flagged} onClick={toggleFlag}
                className={cn("tap -my-1.5 flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", flagged ? "border-amber-400 bg-amber-100 text-amber-950 dark:bg-amber-900/50 dark:text-amber-100" : "text-muted-foreground")}
              >
                <Flag className="h-4 w-4" fill={flagged ? "currentColor" : "none"} aria-hidden /> {t(flagged ? "Flagged" : "Flag for review")}
              </button>
            </div>
            <h2 className="text-lg md:text-xl font-bold leading-relaxed overflow-x-auto"><MathText text={q.questionText} /></h2>
            <QuestionImage id={q.imageId} alt={t("Picture for the question")} />
          </div>
          <div role="radiogroup" aria-label={t("Options")} className="grid gap-2.5 md:gap-3">
            {OPTIONS.map((option) => {
              const selected = chosen === option;
              const correct = revealed && q.correctAnswer === option;
              return (
                <button
                  key={option} type="button" role="radio" aria-checked={selected} disabled={revealed} onClick={() => select(option)}
                  className={cn(
                    "flex min-h-14 items-center gap-3 md:gap-4 rounded-xl border-2 p-3 md:p-4 text-left transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    correct ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40"
                    : revealed && selected ? "border-red-500 bg-red-50 dark:bg-red-950/40"
                    : selected ? "border-primary bg-primary/10"
                    : "border-border bg-card enabled:hover:border-primary/40"
                  )}
                >
                  <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-bold", selected && !revealed && "border-primary bg-primary text-primary-foreground")}>{option}</span>
                  <span className="min-w-0 flex-1 break-words overflow-x-auto"><MathText text={q[`option${option}`]} /></span>
                  {correct ? <Check className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /> : revealed && selected && <X className="w-5 h-5 text-red-600 dark:text-red-400" />}
                </button>
              );
            })}
          </div>
          {revealed && (
            <div ref={feedbackRef} role="status" className={cn("scroll-mb-24 space-y-1 rounded-xl p-4 text-sm", chosen === q.correctAnswer ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200" : "bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200")}>
              <p className="font-bold">
                {chosen === q.correctAnswer ? t("Excellent Work!") : <>{t("Incorrect Option")} · {t("Correct Answer is")} {q.correctAnswer}</>}
              </p>
              {q.explanation && <p><MathText text={q.explanation} /></p>}
            </div>
          )}
        </CardContent>
      </Card>

      {/* On phones this bar stays at the bottom edge and holds either Next or, on the last question, Submit. */}
      <div className="flex items-center gap-2 md:gap-3 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-10 max-md:border-t max-md:bg-card max-md:px-4 max-md:pt-2.5 max-md:pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <Button variant="outline" size="lg" className="rounded-xl max-md:h-12 max-md:w-12 max-md:px-0" onClick={() => goTo(current - 1)} disabled={current === 0}>
          <ChevronLeft className="w-5 h-5 md:mr-1" /> <span className="max-md:sr-only">{t("Previous")}</span>
        </Button>
        <Button variant="outline" size="lg" className="h-12 gap-2 rounded-xl px-4 tabular-nums md:hidden" aria-haspopup="dialog" aria-label={t("Questions")} onClick={() => setListOpen(true)}>
          <LayoutGrid className="w-4 h-4" /> {current + 1}/{session.questions.length}
        </Button>
        <Button size="lg" className={cn("flex-1 rounded-xl max-md:h-12", last && "max-md:hidden")} onClick={() => goTo(current + 1)} disabled={last}>
          {t("Next")} <ChevronRight className="ml-1 w-5 h-5" />
        </Button>
        <Button size="lg" className={cn("rounded-xl max-md:h-12 max-md:flex-1", last ? "bg-orange-700 text-white hover:bg-orange-800" : "bg-slate-700 text-white hover:bg-slate-800 max-md:hidden")} onClick={() => setConfirming(true)}>
          {t("Submit")} <Send className="ml-2 w-4 h-4" />
        </Button>
      </div>

      <nav aria-label={t("Questions")} className="hidden flex-wrap gap-2 rounded-2xl bg-card p-5 shadow-sm md:flex">
        {questionList}
      </nav>

      <Dialog open={listOpen} onOpenChange={setListOpen}>
        <DialogContent className="md:hidden">
          <DialogHeader>
            <DialogTitle>{t("Questions")}</DialogTitle>
            <DialogDescription>{t("{answered} of {total} answered", { answered: done, total: session.questions.length })}</DialogDescription>
          </DialogHeader>
          {questionList}
          <Button size="lg" className="h-12 rounded-xl bg-orange-700 text-white hover:bg-orange-800" onClick={() => { setListOpen(false); setConfirming(true); }}>
            {t("Submit")} <Send className="ml-2 w-4 h-4" />
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-xl">{t("Final Submission?")}</DialogTitle>
            <DialogDescription>
              {blank > 0
                ? t("You have {n} unanswered question(s). They will be counted as wrong.", { n: blank })
                : t("You have completed all questions. Once submitted, your score will be permanently archived.")}
              {flags.length > 0 && ` ${t("You flagged {n} question(s) for review.", { n: flags.length })}`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setConfirming(false)}>{t("Go back")}</Button>
            <Button className="flex-1 bg-emerald-700 text-white hover:bg-emerald-800" disabled={submitting} onClick={() => void submit()}>{t(submitting ? "Submitting…" : "Submit now")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
