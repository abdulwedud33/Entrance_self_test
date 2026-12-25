"use client";

import Link from "next/link";
import dayjs from "dayjs";
import { ExamAttempt, TopicStat } from "@/lib/api";
import { Empty, PercentBar, ROW_LINK, Section } from "@/components/analysis";
import { useI18n } from "@/hooks/use-i18n";
import { cn, percent } from "@/lib/utils";

/** The box at the top of a dashboard: the one thing to do next. */
export function NextBox({ heading, title, detail, progress, note, children }: {
  heading: string; title: React.ReactNode; detail: React.ReactNode; progress?: number; note?: string; children: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <section className="flex flex-col rounded-xl bg-feature p-5 text-feature-foreground md:p-6 lg:col-span-2">
      <h2 className="text-sm font-semibold opacity-90">{t(heading)}</h2>
      <p className="mt-1 text-xl font-bold break-words md:text-2xl">{title}</p>
      <p className="mt-1.5 text-sm opacity-90">{detail}</p>
      {progress !== undefined && (
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-feature-foreground/20" aria-hidden>
          <div className="h-full rounded-full bg-feature-foreground" style={{ width: `${progress}%` }} />
        </div>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-3 pt-5">
        {children}
        {note && <span className="text-sm font-semibold">{note}</span>}
      </div>
    </section>
  );
}

/** A ring with a line of explanation. */
export function RingCard({ title, value, text }: { title: string; value: number | null; text: string }) {
  return (
    <Section title={title}>
      <div className="flex items-center gap-5 lg:flex-col lg:gap-3 lg:text-center">
        <Ring value={value} />
        <p className="text-sm text-muted-foreground">{text}</p>
      </div>
    </Section>
  );
}

/** One percentage as a ring. */
function Ring({ value }: { value: number | null }) {
  const length = 2 * Math.PI * 42;
  return (
    <div className="relative h-32 w-32 shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r="42" fill="none" strokeWidth="9" className="stroke-muted" />
        {!!value && (
          <circle
            cx="50" cy="50" r="42" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-ring"
            strokeDasharray={`${(length * value) / 100} ${length}`}
          />
        )}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold">{value === null ? "—" : `${value}%`}</span>
    </div>
  );
}

/** The last results as columns, oldest first. Each column opens its review under `base`. */
function ResultsChart({ results, base }: { results: ExamAttempt[]; base: string }) {
  const { t } = useI18n();
  const shown = results.slice(0, 10).reverse();
  const day = (r: ExamAttempt) => dayjs(r.startTime).format("MMM D");
  return (
    <div className="flex gap-2 text-xs text-muted-foreground">
      <div className="flex h-44 flex-col justify-between text-right tabular-nums" aria-hidden>
        <span className="-mt-2">100%</span><span>50%</span><span className="-mb-2">0%</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative h-44 border-b">
          <div className="absolute inset-x-0 top-0 border-t" aria-hidden />
          <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-muted-foreground/60" aria-hidden />
          <ul className="absolute inset-0 flex justify-around gap-0.5">
            {shown.map((r, i) => {
              const pct = percent(r.score, r.totalQuestions);
              const name = r.scheduledExam?.title ?? t(r.subject?.name ?? "Unknown Subject");
              // Staff see results of many students.
              const who = base === "/student" ? undefined : r.student?.fullName;
              return (
                <li key={r.id} className="group relative h-full flex-1">
                  <Link
                    href={`${base}/results/${r.id}`}
                    aria-label={[who, name, `${pct}%`, day(r)].filter(Boolean).join(", ")}
                    className="no-press flex h-full items-end justify-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="w-3/4 max-w-6 rounded-t bg-ring transition-opacity group-hover:opacity-80" style={{ height: `max(${pct}%, 3px)` }} />
                  </Link>
                  <div
                    className={cn(
                      "pointer-events-none absolute top-1 z-10 hidden w-max max-w-44 rounded-lg border bg-popover px-3 py-2 text-popover-foreground shadow-md group-focus-within:block group-hover:block",
                      i < shown.length / 2 ? "left-0" : "right-0"
                    )}
                    aria-hidden
                  >
                    <p className="text-base font-bold">{pct}% <span className="text-xs font-normal text-muted-foreground">{r.score}/{r.totalQuestions}</span></p>
                    {who && <p className="font-semibold">{who}</p>}
                    <p className="font-medium">{name}</p>
                    <p className="text-muted-foreground">{day(r)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="mt-1.5 flex justify-between">
          <span>{day(shown[0])}</span>
          {day(shown[0]) !== day(shown[shown.length - 1]) && <span>{day(shown[shown.length - 1])}</span>}
        </div>
      </div>
    </div>
  );
}

export function LastResults({ title, results, base }: { title: string; results: ExamAttempt[]; base: string }) {
  const { t } = useI18n();
  return (
    <Section title={title} action={results.length > 0 && <Link href={`${base}/results`} className={ROW_LINK}>{t("View All")}</Link>}>
      {results.length === 0 ? <Empty>No completed exam or practice yet.</Empty> : (
        <>
          <ResultsChart results={results} base={base} />
          <p className="mt-3 text-xs text-muted-foreground">{t("The dashed line is the pass mark. Tap a column to review that exam.")}</p>
        </>
      )}
    </Section>
  );
}

export function WeakTopics({ topics, href }: { topics: TopicStat[]; href: string }) {
  const { t } = useI18n();
  return (
    <Section title="Weakest topics" action={<Link href={href} className={ROW_LINK}>{t("View All")}</Link>}>
      <ul className="divide-y text-sm">
        {topics.map((s) => (
          <li key={`${s.subject}/${s.topic}`} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
            <span className="min-w-0">
              <span className="block font-semibold break-words">{s.topic === "General" ? t("General") : s.topic}</span>
              <span className="block text-muted-foreground">{t(s.subject)}</span>
            </span>
            <PercentBar value={s.pct} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** A grid of boxes; a last box standing alone fills its row. */
export const BOXES = "grid gap-5 lg:grid-cols-2 lg:[&>*:last-child:nth-child(odd)]:col-span-2";

export function DashboardLoading() {
  return (
    <div className="animate-pulse space-y-5" aria-hidden>
      <div className="h-44 rounded-xl bg-muted" />
      <div className="h-24 rounded-xl bg-muted" />
      <div className="h-64 rounded-xl bg-muted" />
    </div>
  );
}
