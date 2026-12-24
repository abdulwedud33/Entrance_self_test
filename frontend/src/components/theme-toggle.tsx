"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/use-theme";
import { useI18n } from "@/hooks/use-i18n";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className, compact }: { className?: string; compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const isDark = theme === "dark";
  const label = t(isDark ? "Light mode" : "Dark mode");

  if (compact) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        title={label}
        aria-pressed={isDark}
        onClick={toggleTheme}
        className={cn("tap h-10 w-10 shrink-0 rounded-full", className)}
      >
        {isDark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      aria-pressed={isDark}
      onClick={toggleTheme}
      className={cn(
        "tap w-full justify-start gap-3 rounded-xl font-bold text-xs text-foreground hover:bg-secondary",
        className
      )}
    >
      {isDark ? <Sun className="h-4 w-4 shrink-0" aria-hidden /> : <Moon className="h-4 w-4 shrink-0" aria-hidden />}
      {label}
    </Button>
  );
}
