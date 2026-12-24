"use client";

import { useEffect, useState } from "react";
import { adminApi, DashboardStats } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, BookOpen, Calendar, TrendingUp, Clock, UserCheck, Bookmark, ChevronRight } from "lucide-react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { SCHOOL_NAME } from "@/lib/i18n/config";
import { useI18n } from "@/hooks/use-i18n";
dayjs.extend(relativeTime);

export default function AdminDashboard() {
  const { t } = useI18n();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.stats().then((s) => {
      setStats(s);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-8 space-y-8 animate-pulse">
        <div className="h-10 bg-slate-200 dark:bg-muted rounded-xl w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => <div key={i} className="h-32 bg-slate-100 dark:bg-muted rounded-3xl" />)}
        </div>
        <div className="h-64 bg-slate-50 dark:bg-muted/40 rounded-[2.5rem]" />
      </div>
    );
  }

  const statCards = [
    { label: "Students", value: stats?.totalStudents ?? 0, icon: Users, color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-950/40", shadow: "shadow-blue-500/10" },
    { label: "Instructors", value: stats?.totalInstructors ?? 0, icon: UserCheck, color: "text-indigo-600 dark:text-indigo-400", bg: "bg-indigo-50 dark:bg-indigo-950/40", shadow: "shadow-indigo-500/10" },
    { label: "Question Bank", value: stats?.totalQuestions ?? 0, icon: BookOpen, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-950/40", shadow: "shadow-emerald-500/10" },
    { label: "Avg Performance", value: `${stats?.avgScore ?? 0}%`, icon: TrendingUp, color: "text-orange-600 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-950/40", shadow: "shadow-orange-500/10" },
  ];

  return (
    <div className="space-y-5 md:space-y-8 lg:p-2">
      {/* Header section with real-time greeting */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-foreground leading-tight">{t("System Oversight")}</h1>
          <p className="text-muted-foreground font-medium flex items-center gap-2 mt-1 text-sm">
            <Calendar className="w-3.5 h-3.5" /> {dayjs().format("dddd, MMM D, YYYY")}
          </p>
        </div>
        <Badge variant="outline" className="max-lg:hidden min-h-8 px-4 rounded-full bg-white dark:bg-card shadow-sm border-slate-100 dark:border-border font-bold text-slate-600 dark:text-slate-300">
           {t(SCHOOL_NAME)}
        </Badge>
      </div>

      {/* Hero Analytics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-6">
        {statCards.map(({ label, value, icon: Icon, color, bg, shadow }) => (
          <Card key={label} className={`border-0 shadow-lg ${shadow} rounded-2xl md:rounded-3xl overflow-hidden`}>
            <CardContent className="p-4 md:p-6">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1 md:space-y-3">
                  <p className="text-xs md:text-sm font-semibold text-slate-600 dark:text-slate-300">{t(label)}</p>
                  <p className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-foreground tracking-tight tabular-nums">{value}</p>
                </div>
                <div className={`w-9 h-9 md:w-14 md:h-14 shrink-0 rounded-xl md:rounded-2xl ${bg} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 md:w-7 md:h-7 ${color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-8">
        {/* Activity Table */}
        <Card className="min-w-0 lg:col-span-2 border-0 shadow-lg rounded-2xl md:rounded-3xl overflow-hidden bg-white dark:bg-card">
          <CardHeader className="px-4 py-2 md:px-8 md:py-6 border-b bg-slate-50/50 dark:bg-muted/40 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" /> {t("Recent Exam Activity")}
            </CardTitle>
            <Link href="/admin/results" className="tap shrink-0 text-sm font-bold text-primary hover:underline flex items-center gap-1">
              {t("View All")} <ChevronRight className="w-3 h-3" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {!stats?.recentAttempts?.length ? (
              <div className="p-10 md:p-20 text-center text-muted-foreground font-medium">{t("No student sessions recorded yet.")}</div>
            ) : (
              <div className="divide-y divide-slate-50 dark:divide-border">
                {stats.recentAttempts.map((attempt) => {
                  const pct = Math.round((attempt.score / (attempt.totalQuestions || 1)) * 100);
                  return (
                    <div key={attempt.id} className="flex items-center gap-3 md:gap-6 px-4 py-3 md:p-6 hover:bg-slate-50 dark:hover:bg-muted/40 group transition-colors">
                      <div className="max-sm:hidden w-12 h-12 rounded-2xl bg-slate-100 dark:bg-muted flex items-center justify-center text-slate-600 dark:text-slate-300 text-lg font-bold group-hover:bg-primary group-hover:text-white transition-all">
                        {attempt.student?.fullName?.[0] ?? "?"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                           <p className="font-bold text-slate-800 dark:text-foreground">{attempt.student?.fullName || t("Removed User")}</p>
                           <Badge variant="outline" className="text-xs font-medium border-slate-200 dark:border-border">{t(attempt.subject?.name || "Global")}</Badge>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{dayjs(attempt.createdAt).fromNow()}</p>
                      </div>
                      <div className="text-right">
                        <span className={`text-lg md:text-xl font-extrabold tabular-nums ${pct >= 50 ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                          {attempt.score}/{attempt.totalQuestions}
                        </span>
                        <div className="w-16 h-1 bg-slate-100 dark:bg-muted rounded-full mt-1 ml-auto overflow-hidden">
                           <div className={`h-full ${pct >= 50 ? "bg-emerald-500" : "bg-red-400"}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Action Panel */}
        <div className="space-y-5 md:space-y-6">
           <div className="bg-indigo-600 rounded-2xl md:rounded-3xl p-4 md:p-8 text-white shadow-2xl shadow-indigo-500/20 relative overflow-hidden">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
              <h3 className="text-lg md:text-xl font-extrabold mb-3 md:mb-6 tracking-tight relative z-10">{t("Quick Actions")}</h3>
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5 md:gap-3 relative z-10">
                 {[
                    { href: "/admin/students", label: "Enroll Students", icon: Users },
                    { href: "/admin/instructors", label: "Hire Instructors", icon: UserCheck },
                    { href: "/admin/subjects", label: "Curriculum Map", icon: Bookmark },
                    { href: "/admin/questions", label: "Sync Test Bank", icon: BookOpen },
                 ].map(({ href, label, icon: Icon }) => (
                    <Link key={href} href={href}>
                       <div className="flex h-full items-center gap-2.5 md:gap-4 p-3 md:p-4 rounded-xl md:rounded-2xl bg-white/10 hover:bg-white/20 transition-all cursor-pointer group hover:translate-x-1">
                          <div className="max-md:hidden w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                             <Icon className="w-5 h-5 text-white" />
                          </div>
                          <p className="font-bold text-sm tracking-tight">{t(label)}</p>
                       </div>
                    </Link>
                 ))}
              </div>
           </div>

           <Card className="border-0 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 rounded-2xl md:rounded-3xl p-4 md:p-8 space-y-2 md:space-y-4">
              <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center">
                    <TrendingUp className="w-5 h-5" />
                 </div>
                 <p className="font-black text-lg">{t("Health Report")}</p>
              </div>
              <p className="text-sm leading-relaxed">
                 {t("The system is currently operating at")} <span className="underline">{t("Normal Latency")}</span>{t(". Database synchronization with subject-year banks is optimal.")}
              </p>
           </Card>
        </div>
      </div>
    </div>
  );
}
