import { Request, Response } from "express";
import { z } from "zod";
import prisma from "../utils/prisma";
import { HttpError, route } from "../utils/http";
import { attemptListSelect } from "../services/attempts";
import { Stream, SubjectType } from "@prisma/client";

// ─── Subjects ─────────────────────────────────────────────────────────────────

const createSubjectSchema = z
  .object({
    name: z.string().min(2),
    type: z.nativeEnum(SubjectType).default(SubjectType.STREAM_SPECIFIC),
    stream: z.nativeEnum(Stream).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === SubjectType.STREAM_SPECIFIC && !data.stream) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Stream is required for stream-specific subjects" });
    }
    if (data.type === SubjectType.SHARED && data.stream !== undefined) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Shared subjects must not have a stream" });
    }
  });

export const getSubjects = async (_req: Request, res: Response): Promise<void> => {
  try {
    const subjects = await prisma.subject.findMany({
      orderBy: [{ type: "asc" }, { stream: "asc" }, { name: "asc" }],
    });
    res.json(subjects);
  } catch {
    res.status(500).json({ error: "Failed to fetch subjects" });
  }
};

export const createSubject = async (req: Request, res: Response): Promise<void> => {
  try {
    const data = createSubjectSchema.parse(req.body);
    const subject = await prisma.subject.create({
      data: {
        name: data.name,
        type: data.type,
        stream: data.type === SubjectType.SHARED ? null : data.stream,
      },
    });
    res.status(201).json(subject);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    res.status(500).json({ error: "Failed to create subject" });
  }
};

export const renameSubject = route("Failed to update subject", async (req, res) => {
  const { name } = z.object({ name: z.string().trim().min(2) }).parse(req.body);
  const subject = await prisma.subject.findUnique({ where: { id: req.params.id } });
  if (!subject) throw new HttpError(404, "Subject not found");
  res.json(await prisma.subject.update({ where: { id: subject.id }, data: { name } }));
});

export const deleteSubject = route("Failed to delete subject", async (req, res) => {
  const subject = await prisma.subject.findUnique({
    where: { id: req.params.id },
    include: {
      _count: { select: { questions: true, examAttempts: true, scheduledExams: true, instructors: true, instructorSubjects: true } },
    },
  });
  if (!subject) throw new HttpError(404, "Subject not found");
  if (Object.values(subject._count).some((n) => n > 0)) {
    throw new HttpError(409, "This subject has questions, exams, results or instructors and cannot be deleted");
  }
  await prisma.subject.delete({ where: { id: subject.id } });
  res.json({ message: "Subject deleted" });
});

// ─── Events ───────────────────────────────────────────────────────────────────

const createEventSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(5),
  date: z.string().datetime(),
});

export const getEvents = async (_req: Request, res: Response): Promise<void> => {
  try {
    const events = await prisma.event.findMany({ orderBy: { date: "asc" } });
    res.json(events);
  } catch {
    res.status(500).json({ error: "Failed to fetch events" });
  }
};

export const createEvent = async (req: Request, res: Response): Promise<void> => {
  try {
    const data = createEventSchema.parse(req.body);
    const event = await prisma.event.create({
      data: { ...data, date: new Date(data.date), createdBy: req.user!.userId },
    });
    res.status(201).json(event);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    res.status(500).json({ error: "Failed to create event" });
  }
};

export const deleteEvent = async (req: Request, res: Response): Promise<void> => {
  try {
    await prisma.event.delete({ where: { id: req.params.id } });
    res.json({ message: "Event deleted" });
  } catch {
    res.status(500).json({ error: "Failed to delete event" });
  }
};

// ─── Exam Config ──────────────────────────────────────────────────────────────

const examConfigSchema = z.object({
  naturalPassword: z.string().min(4),
  socialPassword: z.string().min(4),
  durationMins: z.number().int().min(5).max(300),
  practiceNeedsPassword: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const getExamConfig = async (_req: Request, res: Response): Promise<void> => {
  try {
    const config = await prisma.examConfig.findFirst({ where: { isActive: true } });
    res.json(config);
  } catch {
    res.status(500).json({ error: "Failed to fetch exam config" });
  }
};

export const updateExamConfig = async (req: Request, res: Response): Promise<void> => {
  try {
    const data = examConfigSchema.parse(req.body);
    const config = await prisma.examConfig.upsert({
      where: { id: "default-config" },
      update: data,
      create: { id: "default-config", ...data, createdBy: req.user!.userId },
    });
    res.json(config);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    res.status(500).json({ error: "Failed to update exam config" });
  }
};

// ─── Comments ───────────────────────────────────────────────────────

export const getAllComments = async (_req: Request, res: Response): Promise<void> => {
  try {
    const comments = await prisma.comment.findMany({
      include: { student: true },
      orderBy: { createdAt: "desc" },
    });
    res.json(comments);
  } catch {
    res.status(500).json({ error: "Failed to fetch comments" });
  }
};

export const deleteComment = async (req: Request, res: Response): Promise<void> => {
  try {
    await prisma.comment.delete({ where: { id: req.params.id } });
    res.json({ message: "Comment deleted" });
  } catch {
    res.status(500).json({ error: "Failed to delete comment" });
  }
};



export const getDashboardStats = async (_req: Request, res: Response): Promise<void> => {
  try {
    const [totalStudents, totalQuestions, totalAttempts, totalEvents, totalInstructors] = await Promise.all([
      prisma.student.count(),
      prisma.question.count({ where: { isActive: true } }),
      prisma.examAttempt.count({ where: { isCompleted: true } }),
      prisma.event.count(),
      prisma.instructor.count(),
    ]);

    const recentAttempts = await prisma.examAttempt.findMany({
      where: { isCompleted: true },
      select: { ...attemptListSelect, student: true },
      orderBy: { endTime: "desc" },
      take: 5,
    });

    // Average of each attempt's percentage, not of the raw scores.
    const [{ avg }] = await prisma.$queryRaw<{ avg: number | null }[]>`
      SELECT AVG("score" * 100.0 / "totalQuestions")::float AS avg
      FROM "ExamAttempt" WHERE "isCompleted" AND "totalQuestions" > 0`;

    res.json({
      totalStudents,
      totalQuestions,
      totalAttempts,
      totalEvents,
      totalInstructors,
      avgScore: Math.round(avg ?? 0),
      recentAttempts,
    });
  } catch {
    res.status(500).json({ error: "Failed to fetch dashboard stats" });
  }
};
