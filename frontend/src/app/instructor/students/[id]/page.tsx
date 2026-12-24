"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StudentPerformanceDetail } from "@/components/student-performance";
import { useI18n } from "@/hooks/use-i18n";

export default function InstructorStudentPage() {
  const { t } = useI18n();
  const { id } = useParams<{ id: string }>();
  return (
    <div className="space-y-4">
      <Link href="/instructor/students" className="no-print tap inline-flex items-center gap-2 text-sm text-primary hover:underline">
        <ArrowLeft className="w-4 h-4" /> {t("Back to students")}
      </Link>
      <StudentPerformanceDetail studentId={id} base="/instructor" showHeader />
    </div>
  );
}
