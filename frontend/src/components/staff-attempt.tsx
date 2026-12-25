"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AttemptReview, staffApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { AttemptReviewView } from "@/components/attempt-review";
import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";
import { ReviewBones } from "@/components/skeletons";
import { useLoadFailed } from "@/components/load-failed";

/** A student's attempt as seen by an administrator or instructor. */
export function StaffAttempt({ base }: { base: string }) {
  const { t } = useI18n();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [review, setReview] = useState<AttemptReview | null>(null);
  const loadFailed = useLoadFailed(review !== null);

  useEffect(() => { staffApi.attempt(id).then(setReview).catch(loadFailed); }, [id, loadFailed]);

  return (
    <div className="max-w-4xl space-y-5">
      <Button variant="ghost" className="gap-2 max-md:-ml-3" onClick={() => router.back()}><ArrowLeft className="w-4 h-4" /> {t("Back")}</Button>
      {!review ? <ReviewBones /> : (
        <>
          <p>
            <Link href={`${base}/students/${review.student.id}`} className="tap inline-flex items-center text-lg font-bold text-primary hover:underline">{review.student.fullName}</Link>
            <span className="ml-2 text-sm text-muted-foreground">{[review.student.studentId, review.student.classSection].filter(Boolean).join(" · ")}</span>
          </p>
          <AttemptReviewView review={review} />
        </>
      )}
    </div>
  );
}
