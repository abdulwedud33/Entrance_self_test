"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, Question, Stream, Subject } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toaster";
import { QuestionTools } from "@/components/question-form";
import { QuestionList } from "@/components/question-list";
import { ArrowLeft, ChevronRight, Home } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";
import { StreamBones, ToolBones } from "@/components/skeletons";

const STREAMS: { value: Stream; title: string }[] = [
  { value: "NATURAL_SCIENCE", title: "Natural Science" },
  { value: "SOCIAL_SCIENCE", title: "Social Science" },
];
/** A stream or subject that opens the next list. */
const TILE = "flex items-center justify-between gap-3 rounded-xl border bg-card p-4 md:p-5 text-left transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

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
          <h1 className="text-2xl font-bold">{t("Questions")}</h1>
          <p className="text-muted-foreground font-medium mt-2">{t("Browse by stream, then subject, then questions.")}</p>
        </div>
        {data ? <QuestionTools subjects={subjects} subjectId={subject?.id} onSaved={load} /> : <ToolBones />}
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        {stream && (
          <Button variant="outline" onClick={crumbs[crumbs.length - 2].open} className="gap-2 px-4">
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
        <StreamBones />
      ) : subject ? (
        <QuestionList
          key={subject.id} subjects={subjects} onChanged={load}
          questions={questions.filter((q) => q.subjectId === subject.id)}
        />
      ) : stream ? (
        <div className="grid gap-2.5 md:gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {subjectsOf(stream.value).map((s) => (
            <button key={s.id} onClick={() => setSubjectId(s.id)} className={TILE}>
              <span className="min-w-0">
                <span className="block text-base font-semibold">{t(s.name)}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  {countIn([s])} {t("questions")}{s.type === "SHARED" && ` · ${t("Shared")}`}
                </span>
              </span>
              <ChevronRight className="w-5 h-5 shrink-0 text-muted-foreground" />
            </button>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 md:gap-5 md:grid-cols-2">
          {STREAMS.map(({ value, title }) => (
            <button key={value} onClick={() => setStreamValue(value)} className={TILE}>
              <span className="min-w-0">
                <span className="block text-lg font-semibold">{t(title)}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{subjectsOf(value).map((s) => t(s.name)).join(", ")}</span>
                <span className="mt-2 block text-sm tabular-nums">{countIn(subjectsOf(value))} {t("questions")}</span>
              </span>
              <ChevronRight className="w-5 h-5 shrink-0 text-muted-foreground" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
