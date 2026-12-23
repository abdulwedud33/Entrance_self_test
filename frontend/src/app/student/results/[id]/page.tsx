"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AttemptReview, examApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { AttemptReviewView } from "@/components/attempt-review";
import { ArrowLeft, RotateCcw, TrendingUp } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";

export default function ResultPage() {
  const { t } = useI18n();
  const { id } = useParams<{ id: string }>();
  const [review, setReview] = useState<AttemptReview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => { examApi.review(id).then(setReview).catch((err) => setError(err.message)); }, [id]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <Link href="/student/results"><Button variant="ghost" className="gap-2"><ArrowLeft className="w-4 h-4" /> {t("My Results")}</Button></Link>
        <Link href="/student/progress" className="ml-auto"><Button variant="outline" className="gap-2"><TrendingUp className="w-4 h-4" /> {t("See my progress")}</Button></Link>
        {review?.subject && (
          <Link href={`/student/exam?subject=${review.subject.id}`}><Button className="gap-2"><RotateCcw className="w-4 h-4" /> {t("Practise this subject again")}</Button></Link>
        )}
      </div>
      {error ? <p className="text-destructive">{t(error)}</p>
      : review ? <AttemptReviewView review={review} forStudent />
      : <div className="h-72 animate-pulse rounded-2xl bg-muted" />}
    </div>
  );
}
