"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Section, StatStrip, Table } from "@/components/analysis";
import { BOXES, NextBox, RingCard } from "@/components/dashboard";
import { useI18n } from "@/hooks/use-i18n";
import { cn } from "@/lib/utils";

/*
 * What a page shows until its data arrives. The skeletons use the same cards and tables as the real pages,
 * with grey bars where the data goes, so nothing moves when it arrives. Words that are already known,
 * such as titles and column names, are shown at once.
 */

/** A grey bar in place of text. It keeps the line height of the text around it. */
export const Bone = ({ className }: { className?: string }) =>
  <span className={cn("bone inline-block h-[0.75em] max-w-full rounded align-middle", className)} />;

/** Hides a skeleton from screen readers, which hear "Loading…" instead. */
function Loading({ className, sticky, children }: { className?: string; sticky?: boolean; children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className={sticky ? undefined : "relative"}>
      <div className={className} aria-hidden>{children}</div>
      <p role="status" className="sr-only">{t("Loading…")}</p>
    </div>
  );
}

const WIDTHS = ["w-32", "w-40", "w-28", "w-36", "w-24"];
/** Different lengths, as real words have. */
const width = (i: number) => WIDTHS[i % WIDTHS.length];
const times = (n: number, draw: (i: number) => React.ReactNode) => Array.from({ length: n }, (_, i) => draw(i));

const BarBone = () => (
  <span className="flex items-center gap-2">
    <Bone className="h-2 w-20 rounded-full md:w-24" />
    <span className="text-sm"><Bone className="w-8" /></span>
  </span>
);
const BadgeBone = ({ className = "w-16" }: { className?: string }) => <Bone className={cn("h-[22px] rounded-full", className)} />;
const LinkBone = () => <span className="tap inline-flex min-w-11 items-center"><Bone className="w-12" /></span>;
const ButtonBone = ({ className }: { className?: string }) => <Bone className={cn("tap block h-10 w-36 rounded-lg", className)} />;
const FieldBone = () => <Bone className="tap block h-10 w-full rounded-lg" />;
const IconBones = ({ count }: { count: number }) => (
  <span className="flex items-center gap-1">
    {times(count, (i) => <span key={i} className="tap flex h-10 w-10 items-center justify-center max-lg:min-w-11"><Bone className="h-4 w-4" /></span>)}
  </span>
);
const PersonBone = ({ i }: { i: number }) => <><p><Bone className={width(i)} /></p><p className="text-xs"><Bone className="w-20" /></p></>;

type Cell = (row: number) => React.ReactNode;
const word: Cell = (i) => <Bone className={width(i + 2)} />;
const short: Cell = () => <Bone className="w-8" />;
const bar: Cell = () => <BarBone />;
const link: Cell = () => <LinkBone />;
const person: Cell = (i) => <PersonBone i={i} />;

/** `wide`: on phones the last cell fills a row. */
const TableBones = ({ head, cells, rows = 6, wide }: { head: string[]; cells: Cell[]; rows?: number; wide?: boolean }) => (
  <Table head={head}>
    {times(rows, (i) => <tr key={i}>{cells.map((cell, j) => <td key={j} className={wide && j === cells.length - 1 ? "max-md:col-span-2" : undefined}>{cell(i)}</td>)}</tr>)}
  </Table>
);

// --- Parts of pages, shown under a header that is already there ---

/** The parts of all three dashboards under the greeting. */
export function DashboardBones({ ring, stats, results, list, rows = 6 }: { ring: string; stats: string[]; results: string; list: string; rows?: number }) {
  return (
    <Loading className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-3">
        <NextBox heading={<Bone className="w-28" />} title={<Bone className="w-56" />} detail={<><Bone className="w-64" /><br className="md:hidden" /><Bone className="w-32 md:hidden" /></>}>
          <ButtonBone className="w-32" /><span className="text-sm max-md:basis-full"><Bone className="w-40" /></span>
        </NextBox>
        <RingCard title={ring} text={<><Bone className="w-36" /><br className="lg:hidden" /><Bone className="w-20 lg:hidden" /></>} />
      </div>
      <StatStrip items={stats.map((label) => ({ label, value: <Bone className="w-10" /> }))} />
      <div className={BOXES}>
        <Section title={results}>
          <div className="flex gap-2 text-xs text-muted-foreground">
            <div className="flex h-44 flex-col justify-between text-right tabular-nums"><span className="-mt-2">100%</span><span>50%</span><span className="-mb-2">0%</span></div>
            <div className="min-w-0 flex-1">
              <div className="flex h-44 items-end justify-around gap-0.5 border-b border-t">
                {["h-1/3", "h-1/2", "h-2/5", "h-3/5", "h-1/2", "h-3/4", "h-2/3", "h-4/5"].map((height, i) => (
                  <span key={i} className={cn("flex flex-1 justify-center", height)}><Bone className="h-full w-3/4 max-w-6 rounded-b-none" /></span>
                ))}
              </div>
              <div className="mt-1.5 flex justify-between"><Bone className="my-1 w-10" /><Bone className="my-1 w-10" /></div>
            </div>
          </div>
          <p className="mt-3 text-xs"><Bone className="w-56" /></p>
        </Section>
        <Section title={list}>
          <ul className="-my-2 divide-y text-sm">
            {times(rows, (i) => <li key={i} className="flex min-h-12 items-center justify-between gap-4 py-2"><Bone className={width(i)} /><BarBone /></li>)}
          </ul>
        </Section>
      </div>
    </Loading>
  );
}
export const StudentHomeBones = () => (
  <DashboardBones ring="Correct answers" stats={["Exams and practice", "Passed", "Best Score", "Subjects practised"]} results="Your last results" list="Practise by subject" />
);
export const AdminHomeBones = () => (
  <DashboardBones ring="Pass rate" stats={["Students", "Instructors", "Questions", "Average score"]} results="Latest results" list="Accuracy by subject" />
);

const SummaryBones = () => (
  <Section title="Summary"><ul className="space-y-1 pl-5 text-sm">{times(5, (i) => <li key={i} className={i > 2 ? "md:hidden" : undefined}><Bone className={["w-64", "w-72", "w-56", "w-60", "w-40"][i]} /></li>)}</ul></Section>
);
const SubjectBones = ({ title = "Performance by subject" }: { title?: string }) => (
  <Section title={title}>
    <TableBones head={["Subject", "Questions", "Correct", "Result", "Level"]} cells={[word, short, short, bar, () => <BadgeBone className="w-24" />]} />
  </Section>
);
const TopicBones = ({ hint }: { hint?: string }) => (
  <Section title="Weakest topics" hint={hint}>
    <TableBones head={["Subject", "Topic", "Questions", "Correct"]} cells={[word, word, short, bar]} rows={4} />
  </Section>
);
const RemarkBones = () => (
  <Section title="Remarks from teachers and the director">
    <div className="rounded-lg bg-muted/50 p-3 md:p-4">
      <p className="text-sm"><Bone className="w-64" /></p>
      <p className="mt-1 text-xs"><Bone className="w-44" /></p>
    </div>
  </Section>
);

export const ProgressBones = () => <Loading className="space-y-5"><SummaryBones /><SubjectBones /><TopicBones /><RemarkBones /></Loading>;

/** One student's strengths and weaknesses, as teachers and administrators see them. */
export function StudentDetailBones({ showHeader }: { showHeader?: boolean }) {
  const { t } = useI18n();
  return (
    <Loading className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {showHeader
          ? <div><h1 className="text-2xl font-bold"><Bone className="w-48" /></h1><p className="text-sm"><Bone className="w-56" /></p></div>
          : <p className="text-xl font-bold">{t("Strengths and weaknesses")}</p>}
        <ButtonBone className="w-24" />
      </div>
      <SummaryBones />
      <div className="grid gap-5 2xl:grid-cols-2"><SubjectBones /><TopicBones /></div>
      <RemarkBones />
    </Loading>
  );
}

export const ReportsBones = () => (
  <Loading className="space-y-6">
    <div className="grid gap-5 2xl:grid-cols-2">
      <SubjectBones title="Accuracy by subject" />
      <TopicBones hint="Topics with the lowest share of correct answers (at least 5 answers). Use this to plan revision classes." />
    </div>
    <Section title="Hardest questions" hint="Questions answered wrongly most often (at least 3 answers). Check that they are clear and the answer key is correct.">
      <TableBones head={["Question", "Subject", "Topic", "Answers", "Correct"]} cells={[() => <Bone className="w-64" />, word, word, short, bar]} rows={4} />
    </Section>
  </Loading>
);

export const ResultRowBones = () => (
  <Loading>
    <TableBones head={["Student", "Section", "Subject", "Type", "Score", "Date", ""]} cells={[person, short, word, () => <Bone className="w-24" />, () => <Bone className="w-20" />, () => <Bone className="w-32" />, link]} rows={8} />
  </Loading>
);
export const PerformanceRowBones = () => (
  <Loading>
    <TableBones head={["Student", "Section", "Attempts", "Correct answers", "Strongest subject", "Weakest subject", ""]} cells={[person, short, short, bar, word, word, link]} rows={8} />
  </Loading>
);
export const StudentRowBones = () => (
  <Loading>
    <TableBones wide head={["Full Name", "Student ID", "Gender", "Section", "Status", "Actions"]} cells={[person, () => <Bone className="w-24" />, () => <Bone className="w-12" />, short, () => <BadgeBone />, () => <span className="flex items-center gap-1"><Bone className="tap h-9 w-20 rounded-full max-md:mr-auto" /><IconBones count={4} /></span>]} rows={8} />
  </Loading>
);
export const InstructorBones = () => (
  <Loading>
    <Card><CardContent className="p-4 md:p-6">
      <TableBones wide head={["Full Name", "Subjects", "Status", "Actions"]} cells={[person, word, () => <BadgeBone />, () => <IconBones count={4} />]} />
    </CardContent></Card>
  </Loading>
);
export const SubjectRowBones = () => <Loading><TableBones head={["Subject", "Stream", "Actions"]} cells={[word, () => <Bone className="w-28" />, () => <IconBones count={2} />]} rows={8} /></Loading>;
export const AdminRowBones = () => <Loading><TableBones head={["Full Name", "Username", "Status", ""]} cells={[word, () => <Bone className="w-20" />, () => <BadgeBone />, () => <Bone className="w-8" />]} rows={2} /></Loading>;

/** Questions with their four options; `review` is one attempt, otherwise the question bank. */
function QuestionCards({ count, review }: { count: number; review?: boolean }) {
  return times(count, (i) => (
    <Card key={i} className="rounded-xl">
      <CardContent className="space-y-3 p-4 md:p-5">
        <div className="flex items-start justify-between gap-x-3 gap-y-1 max-sm:flex-wrap">
          <div className="flex flex-wrap gap-1.5"><BadgeBone /><BadgeBone className="w-24" /><BadgeBone /></div>
          {!review && <div className="max-sm:-my-1 max-sm:ml-auto"><IconBones count={3} /></div>}
        </div>
        <p className="font-semibold leading-relaxed"><Bone className={["w-72", "w-64", "w-80"][i % 3]} /></p>
        <div className={review ? "space-y-2" : "grid grid-cols-1 gap-2 sm:grid-cols-2"}>
          {["A", "B", "C", "D"].map((option, j) => (
            <div key={option} className={cn("flex items-center gap-3 rounded-lg border px-3 text-sm", review ? "py-2.5 md:px-4" : "py-2")}>
              <span className="font-bold text-muted-foreground">{option}.</span><span><Bone className={width(i + j)} /></span>
            </div>
          ))}
        </div>
        {review
          ? <p className="rounded-lg bg-muted p-4 text-sm"><Bone className="w-4/5" /></p>
          : <><p className="text-sm"><Bone className="w-4/5" /></p><p className="text-xs"><Bone className="w-32" /></p></>}
      </CardContent>
    </Card>
  ));
}

function FilterBones({ search = true, lists }: { search?: boolean; lists: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      {search && <ButtonBone className="w-auto min-w-0 grow basis-40 md:basis-56" />}
      <ButtonBone className={cn("md:hidden", search ? "w-28" : "w-full")} />
      {times(lists, (i) => <ButtonBone key={i} className="w-40 max-md:hidden" />)}
    </div>
  );
}
/** The two buttons beside the title of a question page. */
export const ToolBones = () => <div className="flex gap-2 max-sm:w-full" aria-hidden><ButtonBone className="max-sm:flex-1" /><ButtonBone className="max-sm:flex-1" /></div>;

export const QuestionListBones = () => (
  <Loading className="space-y-4">
    <FilterBones lists={5} />
    <p className="text-sm"><Bone className="w-24" /></p>
    <QuestionCards count={4} />
  </Loading>
);

export function ReviewBones({ student }: { student?: boolean }) {
  const { t } = useI18n();
  return (
    <Loading className="space-y-5">
      {!student && <p className="tap flex items-center text-lg"><Bone className="w-56" /></p>}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-x-10 gap-y-4 p-4 md:gap-y-5 md:p-6">
          <p className="text-4xl font-bold md:text-5xl"><Bone className="w-24" /></p>
          <div className="min-w-0 flex-1 basis-60">
            <div className="flex flex-wrap items-center gap-2 text-xl"><span><Bone className="w-52" /></span><span className="flex"><BadgeBone className="w-28" /></span></div>
            <p className="mt-1 text-sm"><Bone className="w-60" /></p>
            <p className="text-sm"><Bone className="w-36" /></p>
          </div>
          <dl className="flex gap-6 text-center max-sm:w-full max-sm:justify-around max-sm:border-t max-sm:pt-3">
            {["Correct", "Wrong", "Not answered"].map((label) => (
              <div key={label} className="flex flex-col-reverse"><dt className="text-xs text-muted-foreground">{t(label)}</dt><dd className="text-2xl"><Bone className="w-7" /></dd></div>
            ))}
          </dl>
          {student && <p className="basis-full text-sm"><Bone className="w-full max-w-lg" /><Bone className="w-11/12 md:hidden" /><Bone className="w-3/5 md:hidden" /></p>}
        </CardContent>
      </Card>
      <Section title="Performance by topic"><TableBones head={["Topic", "Correct", "Result"]} cells={[word, short, bar]} rows={4} /></Section>
      <p className="text-lg font-bold">{t("Answer Review")}</p>
      <QuestionCards count={3} review />
    </Loading>
  );
}

export function EventBones({ student }: { student?: boolean }) {
  const { t } = useI18n();
  return (
    <Loading className="space-y-3">
      <p className="font-semibold">{t("Upcoming")}</p>
      {times(4, (i) => (
        <Card key={i}>
          <CardContent className="flex items-start gap-3 p-4 md:gap-4 md:p-5">
            <Bone className={cn("shrink-0 rounded-lg", student ? "h-14 w-14" : "h-12 w-12")} />
            <div className="min-w-0 flex-1">
              <p><Bone className={["w-48", "w-40", "w-56"][i % 3]} /></p>
              <p className="mt-1 text-sm"><Bone className="w-4/5" /></p>
              <p className="mt-2 text-xs"><Bone className="w-32" /></p>
            </div>
            {!student && <span className="-mr-2 -mt-2"><IconBones count={1} /></span>}
          </CardContent>
        </Card>
      ))}
    </Loading>
  );
}

export const CommentBones = () => (
  <Loading className="space-y-3">
    {times(5, (i) => (
      <Card key={i}>
        <CardContent className="flex gap-3 p-4 md:gap-4 md:p-5">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-sm"><Bone className={width(i)} /><Bone className="h-5 w-20" /><Bone className="ml-auto w-16" /></p>
            <p className="mt-2 text-sm leading-relaxed"><Bone className="w-full" /><Bone className={["w-1/2", "w-1/3", "w-2/3"][i % 3]} /></p>
          </div>
          <span className="-mr-2 -mt-2"><IconBones count={1} /></span>
        </CardContent>
      </Card>
    ))}
  </Loading>
);

export const ExamCardBones = () => (
  <Loading className="space-y-5 md:space-y-6">
    {times(3, (i) => (
      <Card key={i} className="rounded-xl">
        <CardContent className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 p-4 md:p-5">
          <div className="space-y-1">
            <p className="flex flex-wrap items-center gap-2 text-lg"><span><Bone className={["w-48", "w-44", "w-52"][i]} /></span><BadgeBone /></p>
            <p className="text-sm"><Bone className="w-64" /></p>
            <p className="text-sm"><Bone className="w-60" /></p>
            <p className="text-xs"><Bone className="w-24" /></p>
          </div>
          <span className="max-sm:ml-auto"><IconBones count={2} /></span>
        </CardContent>
      </Card>
    ))}
  </Loading>
);

export const StreamBones = () => (
  <Loading className="grid gap-3 md:grid-cols-2 md:gap-5">
    {times(2, (i) => (
      <div key={i} className="flex items-center justify-between gap-3 rounded-xl border bg-card p-4 md:p-5">
        <span className="min-w-0 flex-1">
          <span className="block text-lg"><Bone className="w-40" /></span>
          <span className="mt-1 block text-sm"><Bone className="w-11/12" /><Bone className="w-3/5" /></span>
          <span className="mt-2 block text-sm"><Bone className="w-24" /></span>
        </span>
        <Bone className="h-5 w-5" />
      </div>
    ))}
  </Loading>
);

export const CheckBones = () => (
  <Loading>
    <ul className="divide-y">
      {times(5, (i) => (
        <li key={i} className="flex items-start gap-3 py-3 text-sm">
          <Bone className="h-5 w-5 rounded-full" />
          <div><p><Bone className={width(i)} /></p><p><Bone className="w-52" /></p></div>
        </li>
      ))}
    </ul>
  </Loading>
);
export const RecordBones = () => (
  <Section title="Records">
    <Loading className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {times(6, (i) => <div key={i}><p className="text-sm"><Bone className="w-20" /></p><p className="text-2xl"><Bone className="w-10" /></p></div>)}
    </Loading>
  </Section>
);

/** Choosing a subject on the exam page. */
export const SubjectTileBones = () => (
  <Loading className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
    {times(6, (i) => (
      <div key={i} className="flex min-w-0 flex-col rounded-xl border bg-card p-3.5 sm:p-5">
        <Bone className="h-10 w-10 rounded-lg" />
        <span className="mt-3 block leading-snug"><Bone className={["w-20", "w-24", "w-28"][i % 3]} /></span>
        <span className="mt-0.5 block text-xs sm:text-sm"><Bone className="w-16" /></span>
        <span className="mt-auto flex items-center gap-2 pt-3"><Bone className="h-1.5 flex-1 rounded-full" /><span className="text-xs"><Bone className="w-7" /></span></span>
      </div>
    ))}
  </Loading>
);

/** The choices before an exam. */
export function ExamSetupBones() {
  const { t } = useI18n();
  const field = (label: string) => <div className="min-w-0 space-y-2"><p><span className="text-sm font-medium leading-none">{t(label)}</span></p><FieldBone /></div>;
  return (
    <Loading className="space-y-4 md:space-y-6" sticky>
      <div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
          {["Practice Mode", "Exam Mode"].map((mode) => (
            <div key={mode} className="flex min-h-14 items-center gap-2.5 rounded-xl border-2 bg-card px-3.5 py-2.5 font-bold leading-tight text-muted-foreground sm:px-5"><Bone className="h-5 w-5 shrink-0" />{t(mode)}</div>
          ))}
        </div>
        <p className="mt-2.5 text-sm text-muted-foreground">{t("See instant right or wrong feedback after each answer, including the correct answer when you miss one.")}</p>
      </div>
      <Card>
        <CardContent className="grid grid-cols-2 gap-x-3 gap-y-4 p-4 md:gap-5 md:p-6">
          {field("Year")}{field("Topic")}
          <p className="tap col-span-2 flex items-center gap-3 text-sm"><Bone className="h-5 w-5" />{t("New questions first")}</p>
          <div className="col-span-2 border-t pt-4">{field("Exam password")}<p className="mt-2 text-xs text-muted-foreground">{t("Ask your administrator for it.")}</p></div>
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">{t("You get 1.5 minutes for each question, and your answers are saved.")}</p>
      <div className="max-md:sticky max-md:-bottom-4 max-md:-mx-4 max-md:border-t max-md:bg-card max-md:px-4 max-md:py-3"><ButtonBone className="h-11 w-full max-md:h-12" /></div>
    </Loading>
  );
}

// --- Whole pages, shown while the signed-in user is being checked or the page itself is on its way ---

function Page({ title, sub, subClassName, actions = [], className = "space-y-5 md:space-y-6", children }: {
  title: string; sub?: React.ReactNode; subClassName?: string; /** Widths of the buttons beside the title. */ actions?: string[]; className?: string; children?: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <div className={className}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t(title)}</h1>
          {sub && <p className={cn("mt-2 text-sm text-muted-foreground", subClassName)}>{typeof sub === "string" ? t(sub) : sub}</p>}
        </div>
        {actions.length > 0 && <div className="flex gap-2 max-sm:w-full" aria-hidden>{actions.map((w, i) => <ButtonBone key={i} className={cn(w, "max-sm:flex-1")} />)}</div>}
      </div>
      {children}
    </div>
  );
}
const COUNT = <Bone className="w-44" />;
const SearchBone = () => <ButtonBone className="w-full md:max-w-sm" />;
const Box = ({ children }: { children: React.ReactNode }) => <Card className="rounded-xl"><CardContent className="p-4 md:p-5">{children}</CardContent></Card>;
const BackBone = ({ className }: { className?: string }) => <span className={cn("tap flex items-center text-sm", className)} aria-hidden><Bone className="w-28" /></span>;

const ResultsPage = () => (
  <Page title="Student results" actions={["w-32"]} className="space-y-6">
    <StatStrip items={["Attempts", "Passed", "Average score"].map((label) => ({ label, value: <Bone className="w-10" /> }))} />
    <FilterBones lists={6} />
    <Box><ResultRowBones /></Box>
  </Page>
);
const ReportsPage = () => <Page title="Performance reports" actions={["w-24"]} className="space-y-6"><FilterBones search={false} lists={3} /><ReportsBones /></Page>;
const PerformancePage = () => <Page title="Student performance" className="space-y-6"><FilterBones lists={2} /><Box><PerformanceRowBones /></Box></Page>;
const StaffReviewPage = () => <div className="max-w-4xl space-y-5"><BackBone className="h-10" /><ReviewBones /></div>;

function StreamsPage({ title, actions, children }: { title: string; actions: string[]; children: React.ReactNode }) {
  return (
    <Page title={title} sub={COUNT} actions={actions}>
      <SearchBone />
      <div className="space-y-5"><ButtonBone className="h-[42px] w-72 max-md:h-[59px] max-md:w-full" />{children}</div>
    </Page>
  );
}

function AdminStudentPage() {
  const { t } = useI18n();
  return (
    <div className="space-y-5 md:space-y-6">
      <div className="space-y-2"><BackBone /><h1 className="text-2xl font-bold"><Bone className="w-56" /></h1></div>
      <Card>
        <CardHeader className="p-4 pb-3 md:p-6"><p className="text-xl font-bold leading-none">{t("Profile Summary")}</p></CardHeader>
        <CardContent className="space-y-5 p-4 pt-0 md:p-6">
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 md:gap-4">
          {["Full Name", "Student ID", "Stream", "Gender", "Section", "Status", "Username", "Joined"].map((label, i) => (
            <div key={label} className="space-y-1"><p className="text-xs text-muted-foreground">{t(label)}</p><p><Bone className={width(i)} /></p></div>
          ))}
          </div>
          <div className="space-y-3">
            <p className="flex items-center justify-between text-xs text-muted-foreground">{t("Enrolled Subjects")}<BadgeBone className="w-20" /></p>
            <div className="flex flex-wrap gap-2">{times(6, (i) => <BadgeBone key={i} className={["w-20", "w-24"][i % 2]} />)}</div>
          </div>
        </CardContent>
      </Card>
      <StudentDetailBones />
    </div>
  );
}

function FieldsBones({ labels, className }: { labels: string[]; className: string }) {
  const { t } = useI18n();
  return <div className={cn("grid gap-4", className)}>{labels.map((label) => <div key={label} className="space-y-2"><p><span className="text-sm font-medium leading-none">{t(label)}</span></p><FieldBone /></div>)}</div>;
}

function PracticeNote() {
  const { t } = useI18n();
  return <p><span className="block font-semibold">{t("Practice mode also needs the exam password")}</span><span className="text-muted-foreground">{t("Untick this so students can practise at any time without asking for the password.")}</span></p>;
}

const ExamConfigPage = () => (
  <Page title="Exam Settings" className="max-w-2xl space-y-5 md:space-y-6">
    <Section title="Exam passwords" hint="Students type the password of their stream before they start an exam. Capital and small letters count as different.">
      <FieldsBones labels={["Natural Science", "Social Science"]} className="sm:grid-cols-2" />
      <div className="mt-5 flex items-start gap-3 border-t pt-5 text-sm"><Bone className="h-5 w-5 shrink-0" /><PracticeNote /></div>
    </Section>
    <Section title="Time for each exam"><ButtonBone className="w-24" /></Section>
    <ButtonBone className="w-20 max-sm:h-12 max-sm:w-full" />
  </Page>
);

function AttemptPage() {
  const { t } = useI18n();
  return (
    <Loading className="mx-auto max-w-4xl space-y-4 pb-20 md:space-y-5 md:pb-0">
      <div className="overflow-hidden border-b bg-card max-md:-mx-4 max-md:-mt-4 md:rounded-xl md:border">
        <div className="safe-top flex items-center gap-3 px-4 py-2 md:px-5 md:py-3">
          <span className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center lg:hidden"><Bone className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1"><p><Bone className="w-40" /></p><p className="text-xs"><Bone className="w-32" /></p></div>
          <Bone className="h-10 w-20 rounded-lg" />
        </div>
        <div className="h-1 bg-muted" />
      </div>
      <Card className="rounded-xl">
        <CardContent className="space-y-5 p-4 md:space-y-6 md:p-8">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3"><span className="text-sm"><Bone className="w-28" /></span><Bone className="tap -my-1.5 h-[26px] w-32 rounded-lg" /></div>
            <p className="text-lg leading-relaxed md:text-xl"><Bone className="w-full" /><Bone className="w-3/5 md:hidden" /></p>
          </div>
          <div className="grid gap-2.5 md:gap-3">
            {["A", "B", "C", "D"].map((option, i) => (
              <div key={option} className="flex min-h-14 items-center gap-3 rounded-lg border-2 p-3 md:gap-4 md:p-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-bold text-muted-foreground">{option}</span><Bone className={width(i)} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <div className="flex items-center justify-between gap-2 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-10 max-md:border-t max-md:bg-card max-md:px-4 max-md:pt-2.5 max-md:pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <ButtonBone className="h-11 w-20 max-md:h-12" /><Bone className="w-12" /><ButtonBone className="h-11 w-24 max-md:h-12" />
      </div>
      <div className="space-y-2 rounded-xl border bg-card p-5 max-md:hidden">
        <p className="text-sm font-semibold">{t("Questions")}</p>
        <div className="flex flex-wrap gap-2">{times(10, (i) => <Bone key={i} className="h-9 w-9 rounded-lg" />)}</div>
      </div>
    </Loading>
  );
}

const SetupPage = () => (
  <div className="mx-auto max-w-2xl space-y-4 md:space-y-6">
    <div className="flex items-center gap-2 md:gap-3" aria-hidden>
      <span className="max-md:-ml-2"><IconBones count={1} /></span>
      <Bone className="h-10 w-10 rounded-lg" />
      <div><h1 className="text-lg leading-snug md:text-2xl"><Bone className="w-40" /></h1><p className="text-xs md:text-sm"><Bone className="w-20" /></p></div>
    </div>
    <ExamSetupBones />
  </div>
);

const noChanges = () => () => {};
/** The exam page keeps the chosen subject in its address. */
function ExamPage() {
  const { t } = useI18n();
  const chosen = useSyncExternalStore(noChanges, () => window.location.search.includes("subject="), () => false);
  if (chosen) return <SetupPage />;
  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("Choose Your Subject")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("Tap a subject to practise or take a past paper.")}</p>
      </div>
      <SubjectTileBones />
    </div>
  );
}

const StudentResultsPage = () => (
  <Page title="My Results" sub={COUNT} actions={["w-44"]}>
    <Loading className="space-y-5 md:space-y-6">
      <StatStrip items={["Attempts", "Passed", "Best Score"].map((label) => ({ label, value: <Bone className="w-10" /> }))} />
      <div className="space-y-3">
        {times(5, (i) => (
          <Card key={i}>
            <CardContent className="flex items-center gap-3 p-4 md:gap-4 md:p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><span><Bone className={["w-40", "w-32", "w-44"][i % 3]} /></span><span className="flex"><BadgeBone /></span></div>
                <p className="mt-1 text-xs"><Bone className="w-36 md:w-72" /></p>
                <p className="mt-1 text-xs md:hidden"><Bone className="w-32" /></p>
              </div>
              <div className="flex shrink-0 flex-col items-end sm:flex-row sm:items-center sm:gap-5"><Bone className="w-16" /><span className="text-sm"><LinkBone /></span></div>
            </CardContent>
          </Card>
        ))}
      </div>
    </Loading>
  </Page>
);

const StudentReviewPage = () => (
  <div className="space-y-5">
    <div className="flex flex-wrap gap-2" aria-hidden><ButtonBone className="w-32" /><div className="flex gap-2 max-sm:w-full sm:ml-auto"><ButtonBone className="w-40 max-sm:h-[58px] max-sm:flex-1" /><ButtonBone className="w-56 max-sm:h-[58px] max-sm:flex-1" /></div></div>
    <ReviewBones student />
  </div>
);

function DashboardPage({ title, children }: { title?: string; children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{title ? t(title) : <Bone className="w-64" />}</h1>
        <p className="mt-1 text-sm"><Bone className="w-52" /></p>
      </div>
      {children}
    </div>
  );
}
export const InstructorHomeBones = () => (
  <DashboardPage>
    <DashboardBones ring="Pass rate" stats={["Subjects", "Questions", "Exams and practice", "Average score"]} results="Latest results" list="Accuracy by subject" rows={3} />
  </DashboardPage>
);

function FormTitle({ title, text, className = "text-lg" }: { title: string; text?: string; className?: string }) {
  const { t } = useI18n();
  return <div className="space-y-1.5"><p className={cn("font-semibold leading-none", className)}>{t(title)}</p><p className="text-sm text-muted-foreground">{text ? t(text) : <Bone className="w-56" />}</p></div>;
}

function FeedbackPage() {
  const { t } = useI18n();
  return (
    <Loading className="max-w-lg space-y-5 md:space-y-6">
      <div><h1 className="text-2xl font-bold">{t("Submit Feedback")}</h1><p className="text-sm text-muted-foreground">{t("Share your experience or suggestions with the administration.")}</p></div>
      <Card>
        <CardContent className="space-y-4 p-4 md:p-6">
          <FormTitle className="text-base" title="Your Feedback" text="All feedback is reviewed by the administration team." />
          <p className="text-xs text-muted-foreground">{t("Quick suggestions (click to use)")}</p>
          <div className="!mt-2 flex flex-wrap gap-2">{["w-72", "w-60", "w-56", "w-60"].map((w, i) => <Bone key={i} className={cn("tap h-[30px] rounded-lg", w)} />)}</div>
          <Bone className="block h-[140px] w-full rounded-lg" />
          <ButtonBone className="w-full" />
        </CardContent>
      </Card>
    </Loading>
  );
}

const ProfilePage = () => (
  <div className="mx-auto max-w-3xl">
    <Page title="Profile Settings" sub="Manage your account username and password securely." subClassName="mt-1" className="space-y-4 md:space-y-6">
      <Card><CardContent className="p-4 md:p-6"><FormTitle title="Account Overview" /></CardContent></Card>
      {[["Change Username", "Usernames must be unique. If already taken, you will see an error.", "Current Username", "New Username"],
        ["Change Password", "Password must be at least 6 characters and match the confirmation field.", "Current password", "New Password", "Confirm Password"]].map(([title, text, ...labels]) => (
        <Card key={title}><CardContent className="space-y-4 p-4 md:p-6"><FormTitle title={title} text={text} /><FieldsBones labels={labels} className="grid-cols-1" /><ButtonBone className="w-40 max-sm:w-full" /></CardContent></Card>
      ))}
    </Page>
  </div>
);

const PAGES: [RegExp, () => React.ReactNode][] = [
  [/^\/admin$/, () => <DashboardPage title="Dashboard"><AdminHomeBones /></DashboardPage>],
  [/^\/admin\/subjects/, () => <Page title="Subjects" actions={["w-40"]}><SearchBone /><Card><CardContent className="p-4 md:p-6"><SubjectRowBones /></CardContent></Card></Page>],
  [/^\/admin\/instructors/, () => <StreamsPage title="Instructors" actions={["w-44"]}><InstructorBones /></StreamsPage>],
  [/^\/admin\/students\/./, () => <AdminStudentPage />],
  [/^\/admin\/students/, () => <StreamsPage title="Students" actions={["w-36", "w-36"]}><Card className="rounded-xl"><CardContent className="p-4 md:p-6"><StudentRowBones /></CardContent></Card></StreamsPage>],
  [/^\/admin\/questions/, () => <Page title="Questions" sub="Browse by stream, then subject, then questions." subClassName="text-base font-medium" actions={["w-32", "w-36"]}><BackBone /><StreamBones /></Page>],
  [/^\/admin\/exams/, () => <Page title="Scheduled Exams" sub="Each student gets random questions and can take the exam once, between the opening and closing times." actions={["w-44"]}><ExamCardBones /></Page>],
  [/^\/admin\/exam-config/, () => <ExamConfigPage />],
  [/^\/admin\/performance/, () => <PerformancePage />],
  [/^\/admin\/events/, () => <Page title="Events" sub={COUNT} actions={["w-36"]}><EventBones /></Page>],
  [/^\/admin\/comments/, () => <Page title="Student Feedback" sub={COUNT}><CommentBones /></Page>],
  [/^\/admin\/admins/, () => (
    <Page title="Administrators">
      <Section title="Administrators" hint="Administrators can see and change everything in the system."><AdminRowBones /></Section>
      <Section title="Add an administrator"><FieldsBones labels={["Full Name", "Username", "Password"]} className="md:grid-cols-3" /></Section>
    </Page>
  )],
  [/^\/admin\/system/, () => <Page title="System"><Section title="System check"><CheckBones /></Section><RecordBones /></Page>],
  [/^\/instructor$/, () => <InstructorHomeBones />],
  [/^\/instructor\/questions/, () => <Page title="My Questions" actions={["w-36", "w-36"]} className="space-y-6"><QuestionListBones /></Page>],
  [/^\/instructor\/students\/./, () => <div className="space-y-4"><BackBone /><StudentDetailBones showHeader /></div>],
  [/^\/instructor\/students/, () => <PerformancePage />],
  [/^\/(admin|instructor)\/results\/./, () => <StaffReviewPage />],
  [/^\/(admin|instructor)\/results/, () => <ResultsPage />],
  [/^\/(admin|instructor)\/reports/, () => <ReportsPage />],
  [/^\/student$/, () => <DashboardPage><StudentHomeBones /></DashboardPage>],
  [/^\/student\/exam/, () => <ExamPage />],
  [/^\/student\/attempt/, () => <AttemptPage />],
  [/^\/student\/results\/./, () => <StudentReviewPage />],
  [/^\/student\/results/, () => <StudentResultsPage />],
  [/^\/student\/progress/, () => <Page title="My Progress" className="space-y-5"><ProgressBones /></Page>],
  [/^\/student\/events/, () => <Page title="Events & Announcements" sub={COUNT}><EventBones student /></Page>],
  [/^\/student\/feedback/, () => <FeedbackPage />],
  [/^\/profile/, () => <ProfilePage />],
];

/** The skeleton of the page at the current address. */
export function PageSkeleton() {
  const pathname = usePathname();
  return PAGES.find(([address]) => address.test(pathname))?.[1]() ?? null;
}
