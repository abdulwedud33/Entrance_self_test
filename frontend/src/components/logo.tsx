import { cn } from "@/lib/utils";
import { SCHOOL_NAME } from "@/lib/i18n/config";

export function Logo({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/images/logo.svg" alt={SCHOOL_NAME} className={cn("w-10 h-10 flex-shrink-0", className)} />;
}
