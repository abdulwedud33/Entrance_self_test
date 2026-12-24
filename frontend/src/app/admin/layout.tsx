"use client";

import {
  LayoutDashboard, Users, BookOpen, Calendar, BarChart2, MessageSquare, Settings,
  UserCheck, Bookmark, UserCog, CalendarClock, TrendingUp, FileBarChart, ShieldCheck, Server,
} from "lucide-react";
import { AppShell, NavItem } from "@/components/app-shell";

const nav: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true, tab: "Home" },
  { href: "/admin/subjects", label: "Subjects", icon: Bookmark },
  { href: "/admin/instructors", label: "Instructors", icon: UserCheck },
  { href: "/admin/students", label: "Students", icon: Users, tab: "Students" },
  { href: "/admin/questions", label: "Questions", icon: BookOpen, tab: "Questions" },
  { href: "/admin/exams", label: "Scheduled Exams", icon: CalendarClock },
  { href: "/admin/events", label: "Events", icon: Calendar },
  { href: "/admin/results", label: "Results", icon: BarChart2, tab: "Results" },
  { href: "/admin/performance", label: "Student performance", icon: TrendingUp },
  { href: "/admin/reports", label: "Reports", icon: FileBarChart },
  { href: "/admin/comments", label: "Feedback", icon: MessageSquare },
  { href: "/admin/exam-config", label: "Exam Settings", icon: Settings },
  { href: "/admin/admins", label: "Administrators", icon: ShieldCheck },
  { href: "/admin/system", label: "System", icon: Server },
  { href: "/profile", label: "Profile", icon: UserCog, exact: true },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      role="ADMIN" portal="Admin Portal" roleLabel="Super Admin" nav={nav}
      mainClassName="p-4 lg:p-6" contentClassName="max-w-[1600px]"
    >
      {children}
    </AppShell>
  );
}
