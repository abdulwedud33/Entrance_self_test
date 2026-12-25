import { Request } from "express";
import { z } from "zod";
import { ExamMode, Prisma, Stream, SubjectType } from "@prisma/client";
import prisma from "../utils/prisma";
import { HttpError, queryText, route } from "../utils/http";
import { toCsv } from "../utils/csv";
import { PASS_PERCENT, attemptListSelect, buildReview, finalizeExpired, percent, withExpiredClosed } from "../services/attempts";
import { hardestQuestions, studentSubjectStats, subjectStats, topicStats, yearStats } from "../services/analytics";
import { schoolTotals } from "./admin.controller";
import { instructorHome } from "./instructor.controller";
import { scopeIds } from "./question.controller";
import { allExams } from "./scheduled-exam.controller";

/** Answers needed before a subject is called strong or weak. */
const MIN_ANSWERS = 5;
const PAGE_SIZE = 50;

const streamParam = (req: Request): Stream | undefined => {
  const value = queryText(req.query.stream) as Stream;
  return Object.values(Stream).includes(value) ? value : undefined;
};

/** The subjects to report on: the instructor's own, narrowed by ?subjectId when given. */
const subjectFilter = (req: Request): string[] | undefined => {
  const ids = scopeIds(req);
  const chosen = queryText(req.query.subjectId);
  if (!chosen) return ids;
  return !ids || ids.includes(chosen) ? [chosen] : [];
};

/** Students an instructor may see: those whose stream takes one of the instructor's subjects. */
const studentScope = async (req: Request): Promise<Prisma.StudentWhereInput> => {
  const ids = scopeIds(req);
  if (!ids) return {};
  const subjects = await prisma.subject.findMany({ where: { id: { in: ids } } });
  if (subjects.some((s) => s.type === SubjectType.SHARED)) return {};
  return { stream: { in: subjects.flatMap((s) => s.stream ?? []) } };
};

const search = (text: string): Prisma.StudentWhereInput => ({
  OR: [
    { fullName: { contains: text, mode: "insensitive" } },
    { studentId: { contains: text, mode: "insensitive" } },
    { user: { username: { contains: text, mode: "insensitive" } } },
  ],
});

/** Sections and subjects for the filter lists. */
export const getFilters = route("Failed to load the filters", async (req, res) => {
  const ids = scopeIds(req);
  const [sections, subjects, exams] = await Promise.all([
    prisma.student.findMany({
      where: { AND: [await studentScope(req), { classSection: { not: null } }] },
      distinct: ["classSection"],
      select: { classSection: true },
      orderBy: { classSection: "asc" },
    }),
    prisma.subject.findMany({ where: ids ? { id: { in: ids } } : undefined, orderBy: [{ name: "asc" }] }),
    prisma.scheduledExam.findMany({
      where: ids ? { subjectId: { in: ids } } : undefined,
      select: { id: true, title: true },
      orderBy: { opensAt: "desc" },
    }),
  ]);
  res.json({ sections: sections.map((s) => s.classSection), subjects, exams });
});

// ─── Results ──────────────────────────────────────────────────────────────────

const resultsWhere = (req: Request): Prisma.ExamAttemptWhereInput => {
  const subjectIds = subjectFilter(req);
  const type = queryText(req.query.type);
  const text = queryText(req.query.q);
  const section = queryText(req.query.section);
  const examId = queryText(req.query.examId);
  return {
    isCompleted: true,
    ...(subjectIds && { subjectId: { in: subjectIds } }),
    ...(type === "PRACTICE" && { mode: ExamMode.PRACTICE }),
    ...(type === "EXAM" && { mode: ExamMode.EXAM, scheduledExamId: null }),
    ...(type === "SCHEDULED" && { scheduledExamId: { not: null } }),
    ...(examId && { scheduledExamId: examId }),
    student: {
      AND: [{ stream: streamParam(req) }, section ? { classSection: section } : {}, text ? search(text) : {}],
    },
  };
};

const resultSelect = {
  ...attemptListSelect,
  student: { select: { id: true, fullName: true, studentId: true, gender: true, stream: true, classSection: true } },
} satisfies Prisma.ExamAttemptSelect;

/** One page of results with the figures of all of them. */
const resultPage = async (where: Prisma.ExamAttemptWhereInput, page = 1, take = PAGE_SIZE) => {
  const [items, groups] = await Promise.all([
    prisma.examAttempt.findMany({
      where, select: resultSelect, orderBy: { startTime: "desc" }, skip: (page - 1) * PAGE_SIZE, take,
    }),
    // Attempts with the same score come as one row, so this stays small when there are thousands.
    prisma.examAttempt.groupBy({ by: ["score", "totalQuestions"], where, _count: true }),
  ]);
  const scores = groups.map((g) => ({ pct: percent(g.score, g.totalQuestions), count: g._count }));
  const total = scores.reduce((n, s) => n + s.count, 0);
  return {
    items,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
    passed: scores.reduce((n, s) => n + (s.pct >= PASS_PERCENT ? s.count : 0), 0),
    average: total ? Math.round(scores.reduce((n, s) => n + s.pct * s.count, 0) / total) : 0,
  };
};

export const getResults = route("Failed to fetch results", async (req, res) => {
  const page = Math.max(1, Number(queryText(req.query.page)) || 1);
  res.json(await withExpiredClosed({}, () => resultPage(resultsWhere(req), page)));
});

/** Results and accuracy on the dashboard of an administrator or, with `subjectIds`, of an instructor. */
const dashboardFigures = async (subjectIds?: string[]) => {
  const [results, subjects, topics] = await Promise.all([
    resultPage({ isCompleted: true, ...(subjectIds && { subjectId: { in: subjectIds } }) }, 1, 10),
    subjectStats({ subjectIds }),
    topicStats({ subjectIds }, MIN_ANSWERS),
  ]);
  return { results, reports: { subjects, topics } };
};

/** The administrator's whole dashboard in one answer. */
export const getAdminDashboard = route("Failed to fetch dashboard stats", async (_req, res) => {
  res.json(await withExpiredClosed({}, async () => {
    const [stats, exams, figures] = await Promise.all([schoolTotals(), allExams(), dashboardFigures()]);
    return { stats, exams, ...figures };
  }));
});

/** The instructor's whole dashboard in one answer. */
export const getInstructorOverview = route("Failed to fetch instructor dashboard", async (req, res) => {
  res.json(await withExpiredClosed({}, async () => {
    const [home, figures] = await Promise.all([instructorHome(req), dashboardFigures(scopeIds(req))]);
    return { home, ...figures };
  }));
});

export const exportResults = route("Failed to export the results", async (req, res) => {
  await finalizeExpired();
  const rows = await prisma.examAttempt.findMany({
    where: resultsWhere(req), select: resultSelect, orderBy: { startTime: "desc" },
  });
  const time = (d: Date | null) => (d ? d.toISOString().slice(0, 16).replace("T", " ") : "");
  const csv = toCsv([
    ["Student", "Student ID", "Section", "Stream", "Subject", "Type", "Exam", "Year", "Score", "Questions", "Percent", "Marks", "Total marks", "Started (UTC)", "Finished (UTC)"],
    ...rows.map((r) => [
      r.student.fullName, r.student.studentId, r.student.classSection, r.student.stream, r.subject?.name,
      r.scheduledExam ? "SCHEDULED" : r.mode, r.scheduledExam?.title, r.year, r.score, r.totalQuestions,
      percent(r.score, r.totalQuestions),
      r.totalMarks ? Math.round((r.score / (r.totalQuestions || 1)) * r.totalMarks * 10) / 10 : null,
      r.totalMarks, time(r.startTime), time(r.endTime),
    ]),
  ]);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="results.csv"');
  res.send(csv);
});

export const getAttempt = route("Failed to fetch attempt", async (req, res) => {
  const ids = scopeIds(req);
  await finalizeExpired({ id: req.params.id });
  res.json(await buildReview({ id: req.params.id, ...(ids && { subjectId: { in: ids } }) }));
});

// ─── Student performance ──────────────────────────────────────────────────────

export const getStudentList = route("Failed to fetch students", async (req, res) => {
  await finalizeExpired();
  const section = queryText(req.query.section);
  const text = queryText(req.query.q);
  const subjectIds = scopeIds(req);
  const [students, stats, attempts] = await Promise.all([
    prisma.student.findMany({
      where: {
        AND: [await studentScope(req), { stream: streamParam(req) }, section ? { classSection: section } : {}, text ? search(text) : {}],
      },
      select: { id: true, fullName: true, studentId: true, stream: true, classSection: true },
      orderBy: { fullName: "asc" },
    }),
    studentSubjectStats({ subjectIds }),
    prisma.examAttempt.groupBy({
      by: ["studentId"],
      where: { isCompleted: true, ...(subjectIds && { subjectId: { in: subjectIds } }) },
      _count: true,
    }),
  ]);
  const counts = new Map(attempts.map((a) => [a.studentId, a._count]));
  const byStudent = new Map<string, typeof stats>();
  for (const s of stats) byStudent.set(s.studentId, [...(byStudent.get(s.studentId) ?? []), s]);

  res.json(
    students.map((student) => {
      const own = byStudent.get(student.id) ?? [];
      const answered = own.reduce((n, s) => n + s.answered, 0);
      const ranked = own.filter((s) => s.answered >= MIN_ANSWERS).sort((a, b) => b.pct - a.pct);
      return {
        ...student,
        attempts: counts.get(student.id) ?? 0,
        accuracy: answered ? percent(own.reduce((n, s) => n + s.correct, 0), answered) : null,
        strongest: ranked[0] ?? null,
        // With a single judged subject there is nothing to compare it with.
        weakest: ranked.length > 1 ? ranked[ranked.length - 1] : null,
      };
    })
  );
});

const visibleStudent = async (req: Request) => {
  const student = await prisma.student.findFirst({
    where: { AND: [{ id: req.params.id }, await studentScope(req)] },
    include: { user: { select: { username: true, createdAt: true } } },
  });
  if (!student) throw new HttpError(404, "Student not found");
  return student;
};

export const getStudentPerformance = route("Failed to fetch student details", async (req, res) => {
  const student = await visibleStudent(req);
  await finalizeExpired({ studentId: student.id });
  const subjectIds = scopeIds(req);
  const [subjects, topics, attempts, remarks] = await Promise.all([
    subjectStats({ studentId: student.id, subjectIds }),
    topicStats({ studentId: student.id, subjectIds }, 3),
    prisma.examAttempt.findMany({
      where: { studentId: student.id, isCompleted: true, ...(subjectIds && { subjectId: { in: subjectIds } }) },
      select: attemptListSelect,
      orderBy: { startTime: "desc" },
    }),
    prisma.remark.findMany({ where: { studentId: student.id }, orderBy: { createdAt: "desc" } }),
  ]);
  const isAdmin = req.user!.role === "ADMIN";
  res.json({
    student,
    subjects,
    topics,
    attempts,
    remarks: remarks.map(({ authorId, ...r }) => ({ ...r, canDelete: isAdmin || authorId === req.user!.userId })),
  });
});

export const addRemark = route("Failed to save the remark", async (req, res) => {
  const { message } = z
    .object({ message: z.string().trim().min(3, "Please write a remark first").max(2000) })
    .parse(req.body);
  const student = await visibleStudent(req);
  const author = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.userId } });
  const remark = await prisma.remark.create({
    data: {
      studentId: student.id, authorId: author.id, authorName: author.fullName || author.username, authorRole: author.role, message,
    },
  });
  res.status(201).json(remark);
});

export const deleteRemark = route("Failed to delete the remark", async (req, res) => {
  const { count } = await prisma.remark.deleteMany({
    where: { id: req.params.id, ...(req.user!.role !== "ADMIN" && { authorId: req.user!.userId }) },
  });
  if (count === 0) throw new HttpError(404, "Remark not found");
  res.json({ message: "Remark deleted" });
});

// ─── Reports ──────────────────────────────────────────────────────────────────

export const getReports = route("Failed to load the reports", async (req, res) => {
  const subjectIds = subjectFilter(req);
  const stream = streamParam(req);
  const section = queryText(req.query.section) || undefined;
  const filter = { subjectIds, stream, section };
  const [subjects, topics, hardest, years, exams] = await withExpiredClosed({}, () => Promise.all([
    subjectStats(filter),
    topicStats(filter, MIN_ANSWERS),
    hardestQuestions(filter),
    yearStats(filter),
    prisma.scheduledExam.findMany({
      where: subjectIds ? { subjectId: { in: subjectIds } } : undefined,
      include: {
        subject: true,
        attempts: {
          where: { isCompleted: true, student: { stream, classSection: section } },
          select: { score: true, totalQuestions: true },
        },
      },
      orderBy: { opensAt: "desc" },
    }),
  ]));
  res.json({
    subjects,
    topics,
    hardest,
    years,
    exams: exams.map(({ attempts, ...exam }) => {
      const pcts = attempts.map((a) => percent(a.score, a.totalQuestions));
      return {
        id: exam.id,
        title: exam.title,
        subject: exam.subject.name,
        taken: pcts.length,
        average: pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null,
        highest: pcts.length ? Math.max(...pcts) : null,
        lowest: pcts.length ? Math.min(...pcts) : null,
        passRate: pcts.length ? percent(pcts.filter((p) => p >= PASS_PERCENT).length, pcts.length) : null,
      };
    }),
  });
});
