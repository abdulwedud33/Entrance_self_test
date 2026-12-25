import { z } from "zod";
import { Student } from "@prisma/client";
import prisma from "../utils/prisma";
import { route } from "../utils/http";
import { attemptListSelect, subjectsFor, withExpiredClosed } from "../services/attempts";
import { SubjectStat, subjectStats, topicStats } from "../services/analytics";
import { currentStudent, listOpenAttempts } from "./exam.controller";

const resultsOf = (studentId: string) =>
  prisma.examAttempt.findMany({
    where: { studentId, isCompleted: true },
    select: attemptListSelect,
    orderBy: { startTime: "desc" },
  });

const remarksOf = (studentId: string, take?: number) =>
  prisma.remark.findMany({
    where: { studentId },
    select: { id: true, authorName: true, authorRole: true, message: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take,
  });

/** Exams to take, unfinished work, subjects with own accuracy and the latest remarks. */
const homeOf = async (student: Student, statistics: Promise<SubjectStat[]>) => {
  const [open, exams, subjects, stats, remarks] = await Promise.all([
    listOpenAttempts(student.id),
    prisma.scheduledExam.findMany({
      where: { closesAt: { gt: new Date() }, subject: subjectsFor(student) },
      include: { subject: true, attempts: { where: { studentId: student.id }, select: { id: true, isCompleted: true } } },
      orderBy: { opensAt: "asc" },
    }),
    prisma.subject.findMany({
      where: subjectsFor(student),
      include: { _count: { select: { questions: { where: { isActive: true } } } } },
      orderBy: { name: "asc" },
    }),
    statistics,
    remarksOf(student.id, 3),
  ]);
  const now = new Date();
  return {
    exams: exams.map(({ attempts, createdBy: _createdBy, ...exam }) => ({
      ...exam,
      state: exam.opensAt > now ? "UPCOMING" : "OPEN",
      attempt: attempts[0] ?? null,
    })),
    open,
    subjects: subjects.map(({ _count, ...subject }) => {
      const stat = stats.find((s) => s.subjectId === subject.id);
      return { ...subject, questionCount: _count.questions, answered: stat?.answered ?? 0, pct: stat?.pct ?? null };
    }),
    remarks,
  };
};

/** The whole dashboard in one answer. */
export const getDashboard = route("Failed to load your home page", async (req, res) => {
  const student = currentStudent(req);
  const studentId = student.id;
  res.json(await withExpiredClosed({ studentId }, async () => {
    const statistics = subjectStats({ studentId });
    const [home, results, subjects, topics, events] = await Promise.all([
      homeOf(student, statistics),
      resultsOf(studentId),
      statistics,
      topicStats({ studentId }, 3),
      prisma.event.findMany({ where: { date: { gt: new Date() } }, orderBy: { date: "asc" }, take: 3 }),
    ]);
    return { home, results, progress: { subjects, topics }, events };
  }));
});

export const getHome = route("Failed to load your home page", async (req, res) => {
  const student = currentStudent(req);
  res.json(await withExpiredClosed({ studentId: student.id }, () => homeOf(student, subjectStats({ studentId: student.id }))));
});

export const getMyResults = route("Failed to fetch results", async (req, res) => {
  const { id: studentId } = currentStudent(req);
  res.json(await withExpiredClosed({ studentId }, () => resultsOf(studentId)));
});

export const getProgress = route("Failed to load your progress", async (req, res) => {
  const { id: studentId } = currentStudent(req);
  const [subjects, topics, remarks] = await withExpiredClosed({ studentId }, () => Promise.all([
    subjectStats({ studentId }),
    topicStats({ studentId }, 3),
    remarksOf(studentId),
  ]));
  res.json({ subjects, topics, remarks });
});

export const getEvents = route("Failed to fetch events", async (_req, res) => {
  res.json(await prisma.event.findMany({ orderBy: { date: "asc" } }));
});

const feedbackSchema = z.object({
  message: z.string().min(5, "Feedback must be at least 5 characters"),
});

export const submitFeedback = route("Failed to submit feedback", async (req, res) => {
  const { message } = feedbackSchema.parse(req.body);
  const student = currentStudent(req);
  res.status(201).json(await prisma.comment.create({ data: { studentId: student.id, message } }));
});
