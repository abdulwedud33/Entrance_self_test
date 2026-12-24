"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { adminApi, StudentProfile } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/components/ui/toaster";
import { ArrowLeft, Trash2 } from "lucide-react";
import { AccountStatus } from "@/components/account-actions";
import { StudentPerformanceDetail } from "@/components/student-performance";
import { useConfirm } from "@/hooks/use-confirm";
import { useI18n } from "@/hooks/use-i18n";

function formatDateIn(locale: string, value: string) {
  return new Date(value).toLocaleString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function StudentDetailPage() {
  const { t, dateLocale } = useI18n();
  const formatDate = (value: string) => formatDateIn(dateLocale ?? "en-US", value);
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const { confirm } = useConfirm();

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const studentId = typeof params?.id === "string" ? params.id : undefined;
    if (!studentId) return;

    async function load(id: string) {
      try {
        const data = await adminApi.studentDetail(id);
        setProfile(data);
      } catch (error: any) {
        toast({ title: "Error", description: error?.message ?? "Failed to load student", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    }

    load(studentId);
  }, [params?.id, toast]);

  const handleDelete = async () => {
    if (!profile) return;
    if (!(await confirm({ message: t("Delete student \"{name}\"? This action cannot be undone.", { name: profile.student.fullName }), action: "Delete", danger: true }))) return;

    setDeleting(true);
    try {
      await adminApi.deleteStudent(profile.student.id);
      toast({ title: "Deleted", description: "Student account removed" });
      router.push("/admin/students");
    } catch (error: any) {
      toast({ title: "Error", description: error?.message ?? "Could not delete student", variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-muted-foreground animate-pulse">
        {t("Loading student profile…")}
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        {t("Student profile not found.")}
      </div>
    );
  }

  return (
    <div className="space-y-5 md:space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <Link href="/admin/students" className="tap inline-flex items-center gap-2 text-sm text-primary hover:underline">
            <ArrowLeft className="w-4 h-4" /> {t("Back to students")}
          </Link>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{profile.student.fullName}</h1>
            <p className="text-sm text-muted-foreground">{t("Student profile and exam history overview")}</p>
          </div>
        </div>
      </div>

          <Card className="border-0 shadow-sm">
            <CardHeader className="space-y-1 p-4 pb-3 md:p-6">
              <CardTitle className="text-xl font-bold">{t("Profile Summary")}</CardTitle>
              <CardDescription>{t("Core student details, enrollment context, and contact info.")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 p-4 pt-0 md:p-6">
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 md:gap-4 [&>*]:min-w-0 [&_p]:break-words">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">{t("Full Name")}</p>
                  <p className="font-semibold">{profile.student.fullName}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">{t("Student ID")}</p>
                  <p className="font-semibold">{profile.student.studentId}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">{t("Stream")}</p>
                  <Badge variant="outline" className="mt-0.5">
                    {profile.student.stream === "NATURAL_SCIENCE" ? t("Natural Science") : t("Social Science")}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">{t("Gender")}</p>
                  <p className="font-semibold">{t(profile.student.gender)}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">{t("Section")}</p>
                  <p className="font-semibold">{profile.student.classSection ?? "—"}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">{t("Status")}</p>
                  <AccountStatus account={profile.student.user} />
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">{t("Username")}</p>
                  <p className="font-semibold text-slate-700 dark:text-slate-200">
                    {profile.student.user?.username ?? t("Not available")}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">{t("Joined")}</p>
                  <p className="font-semibold">{formatDate(profile.student.user?.createdAt ?? new Date().toISOString())}</p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">{t("Enrolled Subjects")}</p>
                  <Badge variant="outline" className="text-xs">{profile.subjects.length} {t("subjects")}</Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  {profile.subjects.map((subject) => (
                    <Badge key={subject.id} variant="outline" className="border-slate-200 dark:border-border bg-slate-50 dark:bg-muted/40 text-slate-700 dark:text-slate-200">
                      {t(subject.name)}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

      <StudentPerformanceDetail studentId={profile.student.id} base="/admin" />

      <div className="no-print border-t pt-5">
        <Button variant="outline" className="border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-800 dark:hover:text-red-200 max-sm:w-full" onClick={handleDelete} disabled={deleting}>
          <Trash2 className="w-4 h-4 mr-2" /> {deleting ? t("Deleting…") : t("Delete Student")}
        </Button>
      </div>
    </div>
  );
}
