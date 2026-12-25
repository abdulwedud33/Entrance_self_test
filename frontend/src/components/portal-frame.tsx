"use client";

import { usePathname } from "next/navigation";
import {
  BarChart2, BookOpen, Bookmark, Calendar, CalendarClock, ClipboardList, FileBarChart, LayoutDashboard,
  MessageSquare, Server, Settings, ShieldCheck, TrendingUp, Trophy, UserCheck, UserCog, Users,
} from "lucide-react";
import { AppShell, AppShellProps } from "@/components/app-shell";
import { useAuth } from "@/hooks/use-auth";

type Role = AppShellProps["role"];

const PORTALS: Record<Role, Omit<AppShellProps, "role" | "children">> = {
  ADMIN: {
    portal: "Admin Portal", roleLabel: "Super Admin",
    mainClassName: "p-4 lg:p-6", contentClassName: "max-w-[1600px]",
    nav: [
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
    ],
  },
  INSTRUCTOR: {
    portal: "Instructor Portal", roleLabel: "Instructor",
    mainClassName: "p-4 lg:p-8", contentClassName: "max-w-[1400px]",
    nav: [
      { href: "/instructor", label: "Dashboard", icon: LayoutDashboard, exact: true, tab: "Home", group: "Overview" },
      { href: "/instructor/questions", label: "My Questions", icon: BookOpen, tab: "Questions", group: "Teaching" },
      { href: "/instructor/results", label: "Subject Results", icon: BarChart2, tab: "Results", group: "Teaching" },
      { href: "/instructor/students", label: "Students", icon: Users, tab: "Students", group: "Teaching" },
      { href: "/instructor/reports", label: "Reports", icon: FileBarChart, group: "Teaching" },
      { href: "/profile", label: "Profile", icon: UserCog, exact: true, group: "Account" },
    ],
  },
  STUDENT: {
    portal: "Student Portal", roleLabel: "Grade 12 Student",
    mainClassName: "p-4 lg:p-10", contentClassName: "max-w-5xl",
    nav: [
      { href: "/student", label: "Dashboard", icon: LayoutDashboard, exact: true, tab: "Home", group: "Learning" },
      { href: "/student/exam", label: "Take Exam", icon: ClipboardList, tab: "Exam", group: "Learning" },
      { href: "/student/results", label: "My Results", icon: Trophy, tab: "Results", group: "Learning" },
      { href: "/student/progress", label: "My Progress", icon: TrendingUp, tab: "Progress", group: "Learning" },
      { href: "/student/events", label: "Events", icon: Calendar, group: "School" },
      { href: "/student/feedback", label: "Feedback", icon: MessageSquare, group: "School" },
      { href: "/profile", label: "Profile", icon: UserCog, exact: true, group: "Account" },
    ],
  },
};

const SECTIONS: Record<string, Role> = { admin: "ADMIN", instructor: "INSTRUCTOR", student: "STUDENT" };

/**
 * The menu around every page after sign-in. It sits in the root layout, so it stays in place between
 * a portal and the profile page, which all three share.
 */
export function PortalFrame({ children }: { children: React.ReactNode }) {
  const { user, loading, failed } = useAuth();
  const pathname = usePathname();
  const section = pathname.split("/")[1];
  // No menu on the profile page until a temporary password is replaced.
  if (section === "profile" && (loading || (failed && !user))) return <AppShell role="STUDENT" {...PORTALS.STUDENT} unknown>{children}</AppShell>;
  const role = section === "profile" ? (user?.mustChangePassword ? undefined : user?.role) : SECTIONS[section];
  if (!role) return children;

  return <AppShell role={role} {...PORTALS[role]} focus={pathname.startsWith("/student/attempt/")}>{children}</AppShell>;
}
