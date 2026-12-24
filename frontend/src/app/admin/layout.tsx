"use client";

import {
  LayoutDashboard, Users, BookOpen, Calendar, BarChart2, MessageSquare, Settings,
  UserCheck, Bookmark, UserCog, CalendarClock, TrendingUp, FileBarChart, ShieldCheck, Server,
} from "lucide-react";
import { AppShell, NavItem } from "@/components/app-shell";

const nav: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true, tab: "Home", group: "Overview" },
  { href: "/admin/subjects", label: "Subjects", icon: Bookmark, group: "Academics" },
  { href: "/admin/instructors", label: "Instructors", icon: UserCheck, group: "Academics" },
  { href: "/admin/students", label: "Students", icon: Users, tab: "Students", group: "Academics" },
  { href: "/admin/questions", label: "Questions", icon: BookOpen, tab: "Questions", group: "Assessments" },
  { href: "/admin/exams", label: "Scheduled Exams", icon: CalendarClock, group: "Assessments" },
  { href: "/admin/exam-config", label: "Exam Settings", icon: Settings, group: "Assessments" },
  { href: "/admin/results", label: "Results", icon: BarChart2, tab: "Results", group: "Analytics" },
  { href: "/admin/performance", label: "Student performance", icon: TrendingUp, group: "Analytics" },
  { href: "/admin/reports", label: "Reports", icon: FileBarChart, group: "Analytics" },
  { href: "/admin/events", label: "Events", icon: Calendar, group: "Analytics" },
  { href: "/admin/comments", label: "Feedback", icon: MessageSquare, group: "Analytics" },
  { href: "/admin/admins", label: "Administrators", icon: ShieldCheck, group: "System" },
  { href: "/admin/system", label: "System", icon: Server, group: "System" },
  { href: "/profile", label: "Profile", icon: UserCog, exact: true, group: "System" },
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
