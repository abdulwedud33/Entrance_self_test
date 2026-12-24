"use client";

import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent } from "@/components/ui/card";
import { ClipboardList, Trophy, Calendar, MessageSquare, TrendingUp } from "lucide-react";
import Link from "next/link";
import dayjs from "dayjs";
import { Logo } from "@/components/logo";
import { StudentHomeSections } from "@/components/student-home";
import { SCHOOL_NAME } from "@/lib/i18n/config";
import { useI18n } from "@/hooks/use-i18n";

const quickLinks = [
  {
    href: "/student/exam",
    label: "Take Exam",
    desc: "Enter exam password and start practicing",
    icon: ClipboardList,
    color: "text-indigo-600 dark:text-indigo-400",
    bg: "bg-indigo-50 dark:bg-indigo-950/40",
    border: "border-indigo-100 dark:border-indigo-800",
  },
  {
    href: "/student/results",
    label: "My Results",
    desc: "View all your past exam attempts",
    icon: Trophy,
    color: "text-green-600 dark:text-green-400",
    bg: "bg-green-50 dark:bg-green-950/40",
    border: "border-green-100 dark:border-green-800",
  },
  {
    href: "/student/progress",
    label: "My Progress",
    desc: "See your strong and weak subjects and topics",
    icon: TrendingUp,
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-50 dark:bg-blue-950/40",
    border: "border-blue-100 dark:border-blue-800",
  },
  {
    href: "/student/events",
    label: "Events",
    desc: "Upcoming announcements and schedules",
    icon: Calendar,
    color: "text-orange-600 dark:text-orange-400",
    bg: "bg-orange-50 dark:bg-orange-950/40",
    border: "border-orange-100 dark:border-orange-800",
  },
  {
    href: "/student/feedback",
    label: "Feedback",
    desc: "Share your thoughts with the administration",
    icon: MessageSquare,
    color: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-50 dark:bg-violet-950/40",
    border: "border-violet-100 dark:border-violet-800",
  },
];

export default function StudentDashboard() {
  const { t } = useI18n();
  const { user } = useAuth();
  const s = user?.student;

  return (
    <div className="space-y-5 md:space-y-8">
      {/* Welcome banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-indigo-600 to-blue-600 rounded-2xl p-5 md:p-7 text-white">
        {/* Decorative circles */}
        <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white/10" />
        <div className="absolute -right-4 top-16 w-24 h-24 rounded-full bg-white/5" />

        <div className="relative">
          <div className="hidden lg:flex items-center gap-2 text-indigo-100 text-sm mb-2">
            <Logo className="w-6 h-6" />
            <span>{t(SCHOOL_NAME)}</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold">
            {t("Welcome back, {name}!", { name: s?.fullName ?? user?.username ?? "" })}
          </h1>
          <p className="text-indigo-100 text-sm mt-1">
            {dayjs().format("dddd, MMMM D, YYYY")}
          </p>

          <div className="mt-3 md:mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div>
              <span className="text-indigo-100">{t("Student ID")}</span>
              <p className="font-semibold font-mono">{s?.studentId ?? "—"}</p>
            </div>
            <div>
              <span className="text-indigo-100">{t("Gender")}</span>
              <p className="font-semibold">{t(s?.gender ?? "—")}</p>
            </div>
          </div>
        </div>
      </div>

      <StudentHomeSections />

      {/* Tips card */}
      <Card className="border border-blue-100 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/40 shadow-none">
        <CardContent className="p-4 text-sm text-blue-800 dark:text-blue-200">
          <p className="mb-1.5 flex items-center gap-2 font-semibold"><ClipboardList className="w-4 h-4" aria-hidden /> {t("Exam Instructions")}</p>
          <ul className="space-y-1.5 text-blue-800 dark:text-blue-200 text-sm list-disc pl-5">
            <li>{t("Obtain the exam password from your administrator before starting.")}</li>
            <li>{t("Once started, the timer cannot be paused. Your answers are saved, so you can continue after a power or internet cut while time remains.")}</li>
            <li>{t("You may repeat practice and past papers as often as you like. A scheduled exam can be taken only once.")}</li>
            <li>{t("Results are shown immediately after submission with correct answers.")}</li>
          </ul>
        </CardContent>
      </Card>

      {/* Phones and tablets have the same links in the bottom bar */}
      <div className="hidden lg:block">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">{t("Quick Access")}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {quickLinks.map(({ href, label, desc, icon: Icon, color, bg, border }) => (
            <Link key={href} href={href}>
              <Card className={`border shadow-sm hover:shadow-md transition-all cursor-pointer group ${border}`}>
                <CardContent className="p-5 flex items-start gap-4">
                  <div className={`w-11 h-11 rounded-xl ${bg} flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform`}>
                    <Icon className={`w-5 h-5 ${color}`} />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{t(label)}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{t(desc)}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
