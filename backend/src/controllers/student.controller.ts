import { z } from "zod";
import prisma from "../utils/prisma";
import { route } from "../utils/http";
import { attemptListSelect, finalizeExpired, subjectsFor } from "../services/attempts";
import { subjectStats, topicStats } from "../services/analytics";
import { currentStudent, listOpenAttempts } from "./exam.controller";

export const getMyResults = route("Failed to fetch results", async (req, res) => {
  const student = await currentStudent(req);
  await finalizeExpired({ studentId: student.id });
  const attempts = await prisma.examAttempt.findMany({
    where: { studentId: student.id, isCompleted: true },
    select: attemptListSelect,
    orderBy: { startTime: "desc" },
  });
  res.json(attempts);
});

const remarksOf = (studentId: string, take?: number) =>
  prisma.remark.findMany({
    where: { studentId },
    select: { id: true, authorName: true, authorRole: true, message: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take,
  });

/** Home page: exams to take, unfinished work, subjects with own accuracy and the latest remarks. */
export const getHome = route("Failed to load your home page", async (req, res) => {
  const student = await currentStudent(req);
  const open = await listOpenAttempts(student.id);
  const [exams, subjects, stats, remarks] = await Promise.all([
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
    subjectStats({ studentId: student.id }),
    remarksOf(student.id, 3),
  ]);
  const now = new Date();
  res.json({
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
  });
});

export const getProgress = route("Failed to load your progress", async (req, res) => {
  const student = await currentStudent(req);
  await finalizeExpired({ studentId: student.id });
  const [subjects, topics, remarks] = await Promise.all([
    subjectStats({ studentId: student.id }),
    topicStats({ studentId: student.id }, 3),
    remarksOf(student.id),
  ]);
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
  const student = await currentStudent(req);
  res.status(201).json(await prisma.comment.create({ data: { studentId: student.id, message } }));
});
