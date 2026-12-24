"use client";

import { LayoutDashboard, BookOpen, BarChart2, UserCog, Users, FileBarChart } from "lucide-react";
import { AppShell, NavItem } from "@/components/app-shell";

const nav: NavItem[] = [
  { href: "/instructor", label: "Dashboard", icon: LayoutDashboard, exact: true, tab: "Home", group: "Overview" },
  { href: "/instructor/questions", label: "My Questions", icon: BookOpen, tab: "Questions", group: "Teaching" },
  { href: "/instructor/results", label: "Subject Results", icon: BarChart2, tab: "Results", group: "Teaching" },
  { href: "/instructor/students", label: "Students", icon: Users, tab: "Students", group: "Teaching" },
  { href: "/instructor/reports", label: "Reports", icon: FileBarChart, group: "Teaching" },
  { href: "/profile", label: "Profile", icon: UserCog, exact: true, group: "Account" },
];

export default function InstructorLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      role="INSTRUCTOR" portal="Instructor Portal" roleLabel="Instructor" nav={nav}
      mainClassName="p-4 lg:p-8" contentClassName="max-w-[1400px]"
    >
      {children}
    </AppShell>
  );
}
