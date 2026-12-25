"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AttemptReview, examApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { AttemptReviewView } from "@/components/attempt-review";
import { ArrowLeft, RotateCcw, TrendingUp } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";
import { ReviewBones } from "@/components/skeletons";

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
        <div className="flex gap-2 max-sm:w-full sm:ml-auto [&>a]:max-sm:flex-1 [&_button]:max-sm:h-full [&_button]:max-sm:w-full [&_button]:max-sm:whitespace-normal">
        <Link href="/student/progress"><Button variant="outline" className="gap-2"><TrendingUp className="w-4 h-4" /> {t("See my progress")}</Button></Link>
        {!error && (!review || review.subject) && (
          <Link href={review ? `/student/exam?subject=${review.subject?.id}` : "/student/exam"}><Button className="gap-2"><RotateCcw className="w-4 h-4" /> {t("Practise this subject again")}</Button></Link>
        )}
        </div>
      </div>
      {error ? <p className="text-destructive">{t(error)}</p>
      : review ? <AttemptReviewView review={review} forStudent />
      : <ReviewBones student />}
    </div>
  );
}
