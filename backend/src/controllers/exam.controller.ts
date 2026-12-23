import { Request } from "express";
import { z } from "zod";
import { ExamMode, Prisma, Student } from "@prisma/client";
import prisma from "../utils/prisma";
import { HttpError, isUniqueViolation, route } from "../utils/http";
import {
  GRACE_MS, buildReview, buildSession, finalizeAttempt, finalizeExpired, practiceMinutes, seenQuestionIds, shuffle, subjectsFor,
} from "../services/attempts";

export const currentStudent = async (req: Request): Promise<Student> => {
  const student = await prisma.student.findUnique({ where: { userId: req.user!.userId } });
  if (!student) throw new HttpError(404, "Student profile not found");
  return student;
};

const availableSubject = async (student: Student, subjectId: string) => {
  const subject = await prisma.subject.findFirst({ where: { AND: [{ id: subjectId }, subjectsFor(student)] } });
  if (!subject) throw new HttpError(403, "This subject is not available for your stream");
  return subject;
};

const activeConfig = async () => {
  const config = await prisma.examConfig.findFirst({ where: { isActive: true } });
  if (!config) throw new HttpError(404, "No active exam configured");
  return config;
};

export const getSubjectsByStream = route("Failed to fetch subjects", async (req, res) => {
  const student = await currentStudent(req);
  const subjects = await prisma.subject.findMany({
    where: subjectsFor(student),
    include: { _count: { select: { questions: { where: { isActive: true } } } } },
    orderBy: { name: "asc" },
  });
  res.json(subjects.map(({ _count, ...subject }) => ({ ...subject, questionCount: _count.questions })));
});

/** What a student can choose from before starting: years, topics and counts. */
export const getExamSetup = route("Failed to load exam options", async (req, res) => {
  const student = await currentStudent(req);
  const subject = await availableSubject(student, req.params.subjectId);
  const config = await activeConfig();
  const questions = await prisma.question.findMany({
    where: { subjectId: subject.id, isActive: true },
    select: { year: true, topic: true },
  });
  res.json({
    years: [...new Set(questions.flatMap((q) => q.year ?? []))].sort((a, b) => b - a),
    topics: [...new Set(questions.flatMap((q) => q.topic || []))].sort(),
    questionCount: questions.length,
    durationMins: config.durationMins,
    practiceNeedsPassword: config.practiceNeedsPassword,
  });
});

const startSchema = z.object({
  subjectId: z.string().min(1, "Subject is required"),
  mode: z.nativeEnum(ExamMode),
  password: z.string().default(""),
  year: z.number().int().nullish(),
  topic: z.string().nullish(),
  /** Practice only: how many questions; empty means all. */
  count: z.number().int().min(1).max(200).nullish(),
  unseenFirst: z.boolean().default(true),
});

export const startExam = route("Failed to start the exam", async (req, res) => {
  const data = startSchema.parse(req.body);
  const student = await currentStudent(req);
  const subject = await availableSubject(student, data.subjectId);
  const config = await activeConfig();
  const practice = data.mode === ExamMode.PRACTICE;

  if (!practice || config.practiceNeedsPassword) {
    const expected = student.stream === "NATURAL_SCIENCE" ? config.naturalPassword : config.socialPassword;
    if (data.password !== expected) throw new HttpError(403, "Incorrect exam password for your stream");
  }
  if (!practice && !data.year) throw new HttpError(400, "Choose the exam year");

  const pool = await prisma.question.findMany({
    where: {
      subjectId: subject.id,
      isActive: true,
      year: data.year ?? undefined,
      topic: (practice && data.topic) || undefined,
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true },
  });
  if (pool.length === 0) throw new HttpError(400, "No questions match your choice. Try different options.");

  let questionIds = pool.map((q) => q.id);
  if (practice) {
    questionIds = shuffle(questionIds);
    if (data.unseenFirst) {
      const seen = await seenQuestionIds(student.id, subject.id);
      questionIds.sort((a, b) => Number(seen.has(a)) - Number(seen.has(b)));
    }
    if (data.count) questionIds = questionIds.slice(0, data.count);
  }

  const minutes = practice ? practiceMinutes(questionIds.length) : config.durationMins;
  const now = new Date();
  const attempt = await prisma.examAttempt.create({
    data: {
      studentId: student.id,
      subjectId: subject.id,
      year: data.year ?? null,
      topic: (practice && data.topic) || null,
      mode: data.mode,
      startTime: now,
      endsAt: new Date(now.getTime() + minutes * 60_000),
      questionIds,
      totalQuestions: questionIds.length,
      answers: {},
    },
  });
  res.status(201).json({ attemptId: attempt.id });
});

export const startScheduledExam = route("Failed to start the exam", async (req, res) => {
  const student = await currentStudent(req);
  const exam = await prisma.scheduledExam.findFirst({
    where: { id: req.params.id, subject: subjectsFor(student) },
  });
  if (!exam) throw new HttpError(404, "Exam not found");

  const key = { studentId_scheduledExamId: { studentId: student.id, scheduledExamId: exam.id } };
  await finalizeExpired({ studentId: student.id });
  const existing = await prisma.examAttempt.findUnique({ where: key });
  if (existing?.isCompleted) throw new HttpError(409, "You have already taken this exam");
  if (existing) {
    res.json({ attemptId: existing.id });
    return;
  }

  const now = new Date();
  if (now < exam.opensAt || now >= exam.closesAt) throw new HttpError(403, "This exam is not open right now");

  const pool = await prisma.question.findMany({
    where: { subjectId: exam.subjectId, isActive: true },
    select: { id: true },
  });
  if (pool.length === 0) throw new HttpError(400, "This exam has no questions yet. Please tell your teacher.");
  const questionIds = shuffle(pool.map((q) => q.id)).slice(0, exam.questionCount);

  try {
    const attempt = await prisma.examAttempt.create({
      data: {
        studentId: student.id,
        subjectId: exam.subjectId,
        scheduledExamId: exam.id,
        mode: ExamMode.EXAM,
        startTime: now,
        endsAt: new Date(now.getTime() + exam.durationMins * 60_000),
        questionIds,
        totalQuestions: questionIds.length,
        totalMarks: exam.totalMarks,
        answers: {},
      },
    });
    res.status(201).json({ attemptId: attempt.id });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    // The start button was pressed twice; continue with the attempt that won.
    const attempt = await prisma.examAttempt.findUniqueOrThrow({ where: key });
    res.json({ attemptId: attempt.id });
  }
});

/** The student's own attempt, or a 409 when it is already closed. */
const openAttempt = async (req: Request) => {
  const student = await currentStudent(req);
  await finalizeExpired({ id: req.params.id, studentId: student.id });
  const attempt = await prisma.examAttempt.findFirst({ where: { id: req.params.id, studentId: student.id } });
  if (!attempt) throw new HttpError(404, "Attempt not found");
  if (attempt.isCompleted) throw new HttpError(409, "This exam has already been submitted");
  return attempt;
};

export const getSession = route("Failed to load the exam", async (req, res) => {
  const attempt = await openAttempt(req);
  res.json(await buildSession(attempt.id));
});

const choice = z.enum(["A", "B", "C", "D"]);
const answerSchema = z.object({ questionId: z.string().min(1), selected: choice });

export const saveAnswer = route("Failed to save the answer", async (req, res) => {
  const { questionId, selected } = answerSchema.parse(req.body);
  const attempt = await openAttempt(req);
  if (!attempt.questionIds.includes(questionId)) throw new HttpError(400, "Question not found");

  // One statement, so two answers saved at the same moment cannot overwrite each other.
  await prisma.$executeRaw`
    UPDATE "ExamAttempt"
    SET "answers" = CASE
      WHEN "mode" = 'PRACTICE' AND jsonb_exists("answers", ${questionId}) THEN "answers"
      ELSE "answers" || jsonb_build_object(${questionId}::text, ${selected}::text)
    END
    WHERE "id" = ${attempt.id} AND NOT "isCompleted"`;
  res.json({ saved: true });
});

export const submitExam = route("Failed to submit exam", async (req, res) => {
  const { answers } = z.object({ answers: z.record(z.string(), choice).default({}) }).parse(req.body);
  const student = await currentStudent(req);
  const attempt = await prisma.examAttempt.findFirst({ where: { id: req.params.id, studentId: student.id } });
  if (!attempt) throw new HttpError(404, "Attempt not found");

  const now = new Date();
  const inTime = !attempt.endsAt || now.getTime() <= attempt.endsAt.getTime() + GRACE_MS;
  const endTime = attempt.endsAt && attempt.endsAt < now ? attempt.endsAt : now;
  // Too late: only the answers saved during the exam count.
  await finalizeAttempt(attempt.id, endTime, inTime ? answers : {});
  res.json({ attemptId: attempt.id });
});

/** Practice can be thrown away; an exam cannot. */
export const discardPractice = route("Failed to delete the practice", async (req, res) => {
  const student = await currentStudent(req);
  const { count } = await prisma.examAttempt.deleteMany({
    where: { id: req.params.id, studentId: student.id, isCompleted: false, mode: ExamMode.PRACTICE },
  });
  if (count === 0) throw new HttpError(404, "Attempt not found");
  res.json({ message: "Practice deleted" });
});

export const getAttemptResult = route("Failed to fetch attempt", async (req, res) => {
  const student = await currentStudent(req);
  await finalizeExpired({ id: req.params.id, studentId: student.id });
  res.json(await buildReview({ id: req.params.id, studentId: student.id }));
});

export const listOpenAttempts = async (studentId: string) => {
  await finalizeExpired({ studentId });
  const attempts = await prisma.examAttempt.findMany({
    where: { studentId, isCompleted: false } satisfies Prisma.ExamAttemptWhereInput,
    include: { subject: true, scheduledExam: { select: { title: true } } },
    orderBy: { startTime: "desc" },
  });
  return attempts.map((a) => ({
    id: a.id,
    title: a.scheduledExam?.title ?? null,
    subject: a.subject,
    mode: a.mode,
    year: a.year,
    endsAt: a.endsAt,
    totalQuestions: a.totalQuestions,
    answered: Object.keys((a.answers ?? {}) as object).length,
  }));
};
