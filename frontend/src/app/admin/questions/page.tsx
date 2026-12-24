"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, Question, Stream, Subject } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/toaster";
import { QuestionTools } from "@/components/question-form";
import { QuestionList } from "@/components/question-list";
import { ArrowLeft, BookMarked, ChevronRight, FlaskConical, Globe, Home } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";

const STREAMS: { value: Stream; title: string; description: string; accent: string; icon: typeof Globe }[] = [
  {
    value: "NATURAL_SCIENCE",
    title: "Natural Science",
    description: "Mathematics, Biology, Physics, Chemistry, English, Aptitude",
    accent: "from-emerald-500 to-teal-600",
    icon: FlaskConical,
  },
  {
    value: "SOCIAL_SCIENCE",
    title: "Social Science",
    description: "Mathematics, Economics, Geography, History, English, Aptitude",
    accent: "from-blue-500 to-cyan-600",
    icon: Globe,
  },
];

/** Usual order of the subjects; any others follow alphabetically. */
const SUBJECT_ORDER = [
  "Mathematics (Natural)", "Mathematics (Social)", "Biology", "Physics", "Chemistry",
  "Economics", "Geography", "History", "English", "Aptitude",
];
const rank = (s: Subject) => (SUBJECT_ORDER.includes(s.name) ? SUBJECT_ORDER.indexOf(s.name) : SUBJECT_ORDER.length);

export default function QuestionsPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [data, setData] = useState<{ subjects: Subject[]; questions: Question[] } | null>(null);
  const [streamValue, setStreamValue] = useState<Stream | null>(null);
  const [subjectId, setSubjectId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [subjects, questions] = await Promise.all([adminApi.subjects(), adminApi.questions()]);
      setData({ subjects, questions });
    } catch {
      toast({ title: "Error", description: "Failed to load questions", variant: "destructive" });
    }
  }, [toast]);
  useEffect(() => { void load(); }, [load]);

  const subjects = data?.subjects ?? [];
  const questions = data?.questions ?? [];
  const stream = STREAMS.find((s) => s.value === streamValue);
  const subject = subjects.find((s) => s.id === subjectId);

  const subjectsOf = (value: Stream) =>
    subjects
      .filter((s) => s.type === "SHARED" || s.stream === value)
      .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  const countIn = (list: Subject[]) => questions.filter((q) => list.some((s) => s.id === q.subjectId)).length;

  const crumbs = [
    { label: "Questions", open: () => { setStreamValue(null); setSubjectId(null); } },
    ...(stream ? [{ label: stream.title, open: () => setSubjectId(null) }] : []),
    ...(subject ? [{ label: subject.name, open: () => {} }] : []),
  ];

  return (
    <div className="space-y-5 md:space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3">
            <BookMarked className="w-6 h-6 md:w-8 md:h-8 shrink-0 text-primary" /> {t("Categorized Questions")}
          </h1>
          <p className="text-muted-foreground font-medium mt-2">{t("Browse by stream, then subject, then questions.")}</p>
        </div>
        {data && <QuestionTools subjects={subjects} subjectId={subject?.id} onSaved={load} />}
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        {stream && (
          <Button variant="outline" onClick={crumbs[crumbs.length - 2].open} className="gap-2 rounded-full px-4">
            <ArrowLeft className="w-4 h-4" /> {t("Back")}
          </Button>
        )}
        <nav className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
          {crumbs.map((crumb, i) => (
            <div key={crumb.label} className="flex items-center gap-2">
              {i > 0 && <ChevronRight className="w-4 h-4" />}
              <button onClick={crumb.open} className="tap inline-flex items-center gap-1 font-semibold hover:text-foreground transition-colors">
                {i === 0 && <Home className="w-3.5 h-3.5" />} {t(crumb.label)}
              </button>
            </div>
          ))}
        </nav>
      </div>

      {!data ? (
        <div className="h-72 bg-muted/30 animate-pulse rounded-2xl" />
      ) : subject ? (
        <QuestionList
          key={subject.id} subjects={subjects} onChanged={load}
          questions={questions.filter((q) => q.subjectId === subject.id)}
        />
      ) : stream ? (
        <div className="grid gap-2.5 md:gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {subjectsOf(stream.value).map((s) => (
            <button key={s.id} onClick={() => setSubjectId(s.id)} className="text-left">
              <Card className="border-0 shadow-sm hover:shadow-lg transition-shadow rounded-2xl bg-white dark:bg-card">
                <CardContent className="p-4 md:p-5 flex items-center md:items-start justify-between gap-3">
                  <div className="space-y-1 md:space-y-2">
                    <Badge variant="outline">{t(s.type === "SHARED" ? "Shared" : s.stream === "NATURAL_SCIENCE" ? "Natural" : "Social")}</Badge>
                    <p className="text-base md:text-lg font-extrabold leading-tight text-slate-800 dark:text-foreground">{t(s.name)}</p>
                    <p className="text-sm text-muted-foreground">{countIn([s])} {t("questions")}</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 md:gap-5 md:grid-cols-2">
          {STREAMS.map(({ value, title, description, accent, icon: Icon }) => (
            <button key={value} onClick={() => setStreamValue(value)} className="text-left">
              <Card className="border-0 shadow-sm hover:shadow-xl transition-shadow rounded-2xl md:rounded-[1.75rem] overflow-hidden bg-white dark:bg-card">
                <div className={`h-2 bg-gradient-to-r ${accent}`} />
                <CardContent className="p-4 md:p-7 flex items-start justify-between gap-3 md:gap-4 max-sm:flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-r ${accent} text-white flex items-center justify-center`}><Icon className="w-5 h-5" /></div>
                    <div>
                      <p className="text-lg md:text-2xl font-extrabold tracking-tight">{t(title)}</p>
                      <p className="text-sm text-muted-foreground mt-1">{t(description)}</p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="whitespace-nowrap">{countIn(subjectsOf(value))} {t("questions")}</Badge>
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
