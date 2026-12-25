"use client";

import { AttemptReview } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Check, X } from "lucide-react";
import dayjs from "dayjs";
import { cn, percent } from "@/lib/utils";
import { MathText } from "@/components/math-text";
import { QuestionImage } from "@/components/question-image";
import { PercentBar, Section, Table } from "@/components/analysis";
import { DIFFICULTIES, OPTIONS } from "@/components/question-form";
import { useI18n } from "@/hooks/use-i18n";

const advice = (pct: number) =>
  pct >= 70 ? "Excellent work! You are well prepared on this subject. Keep practising to stay sharp."
  : pct >= 50 ? "Good effort. Review the questions you missed below, then try another practice exam to improve."
  : "You need more practice on this subject. Study the explanations below, focus on your weakest topics and try again.";

/** Full result of one attempt. `forStudent` adds advice addressed to the student. */
export function AttemptReviewView({ review, forStudent }: { review: AttemptReview; forStudent?: boolean }) {
  const { t } = useI18n();
  const seconds = review.endTime ? Math.max(0, dayjs(review.endTime).diff(review.startTime, "second")) : null;
  const figures = [
    { label: "Correct", value: review.score, style: "text-success" },
    { label: "Wrong", value: review.wrong, style: "text-destructive" },
    { label: "Not answered", value: review.blank, style: "text-muted-foreground" },
  ];

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="p-4 md:p-6 flex flex-wrap items-center gap-x-10 gap-y-4 md:gap-y-5">
          <div>
            <p className={cn("text-4xl md:text-5xl font-bold tabular-nums", review.passed ? "text-success" : "text-destructive")}>{review.percentage}%</p>
            {review.marks !== null && (
              <p className="mt-1 text-sm font-semibold">{t("{marks} of {total} marks", { marks: review.marks, total: review.totalMarks ?? 0 })}</p>
            )}
          </div>
          <div className="min-w-0 flex-1 basis-60">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold">{review.title ?? t(review.subject?.name ?? "Unknown Subject")}</h1>
              <Badge variant={review.passed ? "default" : "destructive"} className={review.passed ? "bg-success text-success-foreground" : ""}>{t(review.passed ? "Passed" : "Needs more practice")}</Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {[
                review.title && t(review.subject?.name),
                t(review.title ? "Scheduled exam" : review.mode === "PRACTICE" ? "Practice Mode" : "Exam Mode"),
                review.year, review.topic, dayjs(review.startTime).format("MMM D, YYYY HH:mm"),
              ].filter(Boolean).join(" · ")}
            </p>
            {seconds !== null && (
              <p className="text-sm text-muted-foreground">{t("Time used: {m} min {s} s", { m: Math.floor(seconds / 60), s: seconds % 60 })}</p>
            )}
          </div>
          <dl className="flex gap-6 text-center max-sm:w-full max-sm:justify-around max-sm:border-t max-sm:pt-3">
            {figures.map((f) => (
              <div key={f.label} className="flex flex-col-reverse">
                <dt className="text-xs text-muted-foreground">{t(f.label)}</dt>
                <dd className={cn("text-2xl font-bold tabular-nums", f.style)}>{f.value}</dd>
              </div>
            ))}
          </dl>
          {forStudent && <p className="basis-full text-sm">{t(advice(review.percentage))}</p>}
        </CardContent>
      </Card>

      {review.topics.length > 1 && (
        <Section title="Performance by topic">
          <Table head={["Topic", "Correct", "Result"]}>
            {review.topics.map((topic) => (
              <tr key={topic.topic}>
                <td className="font-medium">{topic.topic === "General" ? t("General") : topic.topic}</td>
                <td className="tabular-nums">{topic.correct}/{topic.total}</td>
                <td><PercentBar value={percent(topic.correct, topic.total)} /></td>
              </tr>
            ))}
          </Table>
        </Section>
      )}

      <h2 className="text-lg font-bold">{t("Answer Review")}</h2>
      {review.questions.length < review.totalQuestions && (
        <p className="text-sm text-muted-foreground">{t("Some questions of this attempt are no longer available and cannot be shown.")}</p>
      )}
      {review.questions.map((q, index) => (
        <Card key={q.id} className="rounded-xl">
          <CardContent className="p-4 md:p-5 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-bold text-muted-foreground">{index + 1}.</span>
              <Badge variant="outline" className={cn("border-transparent", q.isCorrect ? "bg-success/15 text-success" : q.selected ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground")}>
                {t(q.isCorrect ? "Correct" : q.selected ? "Wrong" : "Not answered")}
              </Badge>
              {q.topic && <Badge variant="outline">{q.topic}</Badge>}
              <Badge variant="outline">{t(DIFFICULTIES.find((d) => d.value === q.difficulty)?.label)}</Badge>
              {q.source && <span className="text-xs text-muted-foreground">{q.source}</span>}
            </div>
            <p className="font-semibold leading-relaxed"><MathText text={q.questionText} /></p>
            <QuestionImage id={q.imageId} alt={t("Picture for the question")} />
            <ul className="space-y-2">
              {OPTIONS.map((option) => {
                const correct = q.correct === option;
                const chosen = q.selected === option;
                return (
                  <li key={option} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 md:px-4 py-2.5 text-sm", correct ? "border-success/40 bg-success/10" : chosen && "border-destructive/40 bg-destructive/10")}>
                    <span className="font-bold">{option}.</span>
                    <span className="min-w-0 flex-1 break-words"><MathText text={q[`option${option}`]} /></span>
                    {(correct || chosen) && (
                      <span className={cn("flex shrink-0 items-center gap-1 text-xs font-semibold max-sm:basis-full max-sm:pl-6", correct ? "text-success" : "text-destructive")}>
                        {correct ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                        {[chosen && (forStudent ? t("your answer") : t("student's answer")), correct && t("correct answer")].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
            {q.explanation && (
              <p className="rounded-lg bg-muted p-4 text-sm"><span className="font-semibold">{t("Explanation")}:</span> <MathText text={q.explanation} /></p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
