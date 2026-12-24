"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { examApi, ExamMode, ExamSetup, Subject } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useToast } from "@/components/ui/toaster";
import { ArrowRight, BookOpen, ChevronLeft, Loader2, ShieldCheck, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/hooks/use-i18n";

const MODES: { value: ExamMode; title: string; details: string; icon: typeof Target; style: string }[] = [
  {
    value: "PRACTICE",
    title: "Practice Mode",
    details: "See instant right or wrong feedback after each answer, including the correct answer when you miss one.",
    icon: Target,
    style: "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40",
  },
  {
    value: "EXAM",
    title: "Exam Mode",
    details: "No answers are revealed during the timed exam. Review your complete score and answers after submitting.",
    icon: ShieldCheck,
    style: "border-blue-500 bg-blue-50 dark:bg-blue-950/40",
  },
];
const COUNTS = [10, 20, 30, 50];

type SubjectWithCount = Subject & { questionCount: number };

export default function ExamPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const [subjects, setSubjects] = useState<SubjectWithCount[] | null>(null);
  const [subject, setSubject] = useState<SubjectWithCount | null>(null);
  const [setup, setSetup] = useState<ExamSetup | null>(null);
  const [mode, setMode] = useState<ExamMode>("PRACTICE");
  const [year, setYear] = useState("");
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState("20");
  const [unseenFirst, setUnseenFirst] = useState(true);
  const [password, setPassword] = useState("");
  const [starting, setStarting] = useState(false);

  const choose = async (next: SubjectWithCount) => {
    setSubject(next);
    setSetup(null);
    try {
      const options = await examApi.setup(next.id);
      setSetup(options);
      setYear("");
      setTopic("");
      setPassword("");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
      setSubject(null);
    }
  };

  useEffect(() => {
    examApi.getSubjects()
      .then((list) => {
        setSubjects(list as SubjectWithCount[]);
        // The home page links here with ?subject=…
        const wanted = new URLSearchParams(window.location.search).get("subject");
        const found = list.find((s) => s.id === wanted);
        if (found) void choose(found as SubjectWithCount);
      })
      .catch(() => {
        setSubjects([]);
        toast({ title: "Error", description: "Failed to load subjects", variant: "destructive" });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    return (
      <div className="space-y-4 md:space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">{t("Choose Your Subject")}</h1>
          <p className="mt-1 text-muted-foreground">{t("Select the subject from your stream to begin the examination process.")}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
          {!subjects ? Array.from({ length: 6 }, (_, i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-muted" />)
          : subjects.length === 0 ? <p className="col-span-full py-16 text-center text-muted-foreground">{t("No subjects available for your stream yet.")}</p>
          : subjects.map((s) => (
            <button
              key={s.id} onClick={() => void choose(s)}
              className="flex items-center gap-4 rounded-2xl border bg-card p-3.5 sm:p-5 text-left shadow-sm transition-all hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><BookOpen className="w-6 h-6" /></span>
              <span className="min-w-0">
                <span className="block font-bold break-words">{t(s.name)}</span>
                <span className="block text-sm text-muted-foreground">{t("{n} question(s)", { n: s.questionCount })}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const empty = setup?.questionCount === 0;
  return (
    <div className="mx-auto max-w-2xl space-y-4 md:space-y-6">
      <div className="flex items-center gap-2 md:gap-3">
        <Button variant="ghost" size="icon" className="max-md:-ml-2" aria-label={t("Back")} onClick={() => setSubject(null)}><ChevronLeft className="w-5 h-5" /></Button>
        <h1 className="text-2xl font-extrabold tracking-tight break-words">{t(subject.name)}</h1>
      </div>

      {!setup ? <div className="h-72 animate-pulse rounded-2xl bg-muted" /> : empty ? (
        <p className="rounded-2xl border bg-card p-10 text-center text-muted-foreground">{t("No question banks available for this subject.")}</p>
      ) : (
        <form onSubmit={handleStart} className="space-y-4 md:space-y-6">
          <fieldset>
            <legend className="mb-3 font-bold">{t("Choose your exam mode")}</legend>
            <div className="grid gap-2.5 sm:gap-4 sm:grid-cols-2">
              {MODES.map(({ value, title, details, icon: Icon, style }) => (
                <label
                  key={value}
                  className={cn(
                    "cursor-pointer rounded-2xl border-2 bg-card p-3.5 sm:p-5 transition-all active:scale-[0.98] focus-within:ring-2 focus-within:ring-ring",
                    mode === value && style
                  )}
                >
                  <input type="radio" name="mode" className="sr-only" checked={mode === value} onChange={() => { setMode(value); setYear(value === "EXAM" ? String(setup.years[0] ?? "") : ""); }} />
                  <span className="flex items-center gap-2 font-bold"><Icon className="w-5 h-5 shrink-0" /> {t(title)}</span>
                  <span className="mt-1 sm:mt-2 block text-sm text-muted-foreground">{t(details)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <Card className="border-0 shadow-sm rounded-2xl">
            <CardContent className="grid grid-cols-2 gap-4 p-4 md:gap-5 md:p-6">
              <div className="flex flex-col justify-end gap-2">
                <Label htmlFor="year">{t("Year")}</Label>
                <NativeSelect id="year" className="w-full" value={year} onChange={(e) => setYear(e.target.value)} required={!practice}>
                  {practice && <option value="">{t("All years")}</option>}
                  {setup.years.map((y) => <option key={y} value={y}>{y}</option>)}
                </NativeSelect>
              </div>
              {practice ? (
                <>
                  <div className="flex flex-col justify-end gap-2">
                    <Label htmlFor="count">{t("Number of questions")}</Label>
                    <NativeSelect id="count" className="w-full" value={count} onChange={(e) => setCount(e.target.value)}>
                      {COUNTS.map((n) => <option key={n} value={n}>{n}</option>)}
                      <option value="">{t("All")}</option>
                    </NativeSelect>
                  </div>
                  <div className="space-y-2 max-sm:col-span-2">
                    <Label htmlFor="topic">{t("Topic")}</Label>
                    <NativeSelect id="topic" className="w-full" value={topic} onChange={(e) => setTopic(e.target.value)}>
                      <option value="">{t("All topics")}</option>
                      {setup.topics.map((name) => <option key={name} value={name}>{name}</option>)}
                    </NativeSelect>
                  </div>
                  <label className="tap flex items-center gap-3 self-end md:pb-2 text-sm max-sm:col-span-2">
                    <input type="checkbox" className="h-5 w-5 shrink-0 accent-emerald-600" checked={unseenFirst} onChange={(e) => setUnseenFirst(e.target.checked)} />
                    {t("Give me questions I have not answered before first")}
                  </label>
                  <p className="text-sm text-muted-foreground col-span-2">{t("The time limit is 1.5 minutes per question. Your answers are saved and counted in My Progress.")}</p>
                </>
              ) : (
                <p className="self-end pb-2 text-sm text-muted-foreground">
                  {setup.years.length ? t("Time limit: {n} minutes", { n: setup.durationMins }) : t("There are no past papers for this subject yet. Use practice mode.")}
                </p>
              )}
              {needsPassword && (
                <div className="space-y-2 col-span-2">
                  <Label htmlFor="exam-password">{t("Exam password")}</Label>
                  <Input id="exam-password" className="max-md:scroll-mb-28" type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} required />
                  <p className="text-xs text-muted-foreground">{t("Obtain the exam password from your administrator before starting.")}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="max-md:sticky max-md:-bottom-4 max-md:-mx-4 max-md:border-t max-md:bg-card max-md:px-4 max-md:py-3 max-md:shadow-[0_-4px_12px_rgba(0,0,0,0.08)]">
            <Button type="submit" size="lg" className="w-full rounded-xl text-base font-bold max-md:h-12" disabled={starting || (!practice && !year)}>
              {starting ? <Loader2 className="w-5 h-5 animate-spin" /> : <>{t(practice ? "Start practice" : "Start exam")} <ArrowRight className="ml-2 w-5 h-5" /></>}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
