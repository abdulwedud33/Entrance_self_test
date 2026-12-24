"use client";

import { usePathname } from "next/navigation";
import { LayoutDashboard, ClipboardList, Calendar, MessageSquare, Trophy, UserCog, TrendingUp } from "lucide-react";
import { AppShell, NavItem } from "@/components/app-shell";

const nav: NavItem[] = [
  { href: "/student", label: "Dashboard", icon: LayoutDashboard, exact: true, tab: "Home", group: "Learning" },
  { href: "/student/exam", label: "Take Exam", icon: ClipboardList, tab: "Exam", group: "Learning" },
  { href: "/student/results", label: "My Results", icon: Trophy, tab: "Results", group: "Learning" },
  { href: "/student/progress", label: "My Progress", icon: TrendingUp, tab: "Progress", group: "Learning" },
  { href: "/student/events", label: "Events", icon: Calendar, group: "School" },
  { href: "/student/feedback", label: "Feedback", icon: MessageSquare, group: "School" },
  { href: "/profile", label: "Profile", icon: UserCog, exact: true, group: "Account" },
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <AppShell
      role="STUDENT" portal="Student Portal" roleLabel="Grade 12 Student" nav={nav}
      activeStyle="bg-indigo-600 text-white shadow-indigo-200 dark:shadow-none"
      mainClassName="p-4 lg:p-10" contentClassName="max-w-5xl"
      focus={pathname.startsWith("/student/attempt/")}
    >
      {children}
    </AppShell>
  );
}
