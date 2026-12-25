import { ExamMode, Prisma, Student, Subject, SubjectType } from "@prisma/client";
import prisma from "../utils/prisma";
import { HttpError } from "../utils/http";

/** Extra time accepted after the timer ends, for slow connections. */
export const GRACE_MS = 60_000;
export const PASS_PERCENT = 50;

type Answers = Record<string, string>;

export const percent = (part: number, whole: number): number => (whole ? Math.round((part / whole) * 100) : 0);

export const subjectsFor = (student: Student): Prisma.SubjectWhereInput => ({
  OR: [{ type: SubjectType.SHARED }, { type: SubjectType.STREAM_SPECIFIC, stream: student.stream }],
});

export const practiceMinutes = (questions: number): number => Math.max(5, Math.ceil(questions * 1.5));

export function shuffle<T>(items: T[]): T[] {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Questions the student has already met in finished attempts. */
export async function seenQuestionIds(studentId: string, subjectId: string): Promise<Set<string>> {
  const attempts = await prisma.examAttempt.findMany({
    where: { studentId, subjectId, isCompleted: true },
    select: { questionIds: true },
  });
  return new Set(attempts.flatMap((a) => a.questionIds));
}

/** Marks an attempt and closes it. Safe to call twice: only the first call has an effect. */
export async function finalizeAttempt(id: string, endTime: Date, lastAnswers: Answers = {}): Promise<void> {
  await prisma.$transaction(async (tx) => {
    // Hold the row so that an answer being saved at this moment is either counted or refused.
    await tx.$queryRaw`SELECT "id" FROM "ExamAttempt" WHERE "id" = ${id} FOR UPDATE`;
    const attempt = await tx.examAttempt.findUnique({ where: { id } });
    if (!attempt || attempt.isCompleted) return;

    const saved = (attempt.answers ?? {}) as Answers;
    // In practice the first choice counts, because the correct answer is shown right after it.
    const merged = attempt.mode === ExamMode.PRACTICE ? { ...lastAnswers, ...saved } : { ...saved, ...lastAnswers };
    const answers = Object.fromEntries(Object.entries(merged).filter(([qid]) => attempt.questionIds.includes(qid)));

    const questions = await tx.question.findMany({
      where: { id: { in: attempt.questionIds } },
      select: { id: true, correctAnswer: true },
    });
    const answerKey = Object.fromEntries(questions.map((q) => [q.id, q.correctAnswer]));

    await tx.examAttempt.update({
      where: { id },
      data: {
        answers,
        answerKey,
        score: questions.filter((q) => answers[q.id] === q.correctAnswer).length,
        totalQuestions: attempt.questionIds.length,
        endTime,
        isCompleted: true,
      },
    });
  });
}

/** Closes attempts whose time ran out while nobody was looking at them. Returns how many. */
export async function finalizeExpired(where: Prisma.ExamAttemptWhereInput = {}): Promise<number> {
  const expired = await prisma.examAttempt.findMany({
    where: { ...where, isCompleted: false, endsAt: { lt: new Date(Date.now() - GRACE_MS) } },
    select: { id: true, mode: true, endsAt: true, answers: true },
  });
  for (const attempt of expired) {
    if (attempt.mode === ExamMode.PRACTICE && Object.keys((attempt.answers ?? {}) as Answers).length === 0) {
      // Practice that was opened and left untouched is not a result.
      await prisma.examAttempt.deleteMany({ where: { id: attempt.id, isCompleted: false } });
    } else {
      await finalizeAttempt(attempt.id, attempt.endsAt!);
    }
  }
  return expired.length;
}

/** Loads at the same time as it looks for such attempts, and loads again in the rare case that there were any. */
export async function withExpiredClosed<T>(where: Prisma.ExamAttemptWhereInput, load: () => Promise<T>): Promise<T> {
  const [closed, data] = await Promise.all([finalizeExpired(where), load()]);
  return closed ? load() : data;
}

/** Attempt fields for lists; leaves out the questions and answers. */
export const attemptListSelect = {
  id: true, studentId: true, subjectId: true, subject: true, year: true, topic: true, mode: true,
  startTime: true, endTime: true, score: true, totalQuestions: true, totalMarks: true, isCompleted: true, createdAt: true,
  scheduledExam: { select: { id: true, title: true } },
} satisfies Prisma.ExamAttemptSelect;

const sessionInclude = { subject: true, scheduledExam: { select: { title: true } } } satisfies Prisma.ExamAttemptInclude;

/** Everything the exam page needs to start or continue an attempt. */
export async function buildSession(attemptId: string) {
  const attempt = await prisma.examAttempt.findUniqueOrThrow({ where: { id: attemptId }, include: sessionInclude });
  const practice = attempt.mode === ExamMode.PRACTICE;
  const rows = await prisma.question.findMany({
    where: { id: { in: attempt.questionIds } },
    select: {
      id: true, questionText: true, optionA: true, optionB: true, optionC: true, optionD: true, year: true, imageId: true,
      correctAnswer: practice, explanation: practice,
    },
  });
  const byId = new Map(rows.map((q) => [q.id, q]));
  return {
    attemptId: attempt.id,
    title: attempt.scheduledExam?.title ?? null,
    subject: attempt.subject,
    year: attempt.year,
    topic: attempt.topic,
    mode: attempt.mode,
    answers: attempt.answers,
    // Sent as a duration so a wrong clock on the student's computer does not matter.
    secondsLeft: Math.max(0, Math.round((attempt.endsAt!.getTime() - Date.now()) / 1000)),
    questions: attempt.questionIds.flatMap((id) => byId.get(id) ?? []),
  };
}

const reviewInclude = {
  subject: true,
  scheduledExam: { select: { id: true, title: true } },
  student: { select: { id: true, fullName: true, studentId: true, classSection: true, stream: true } },
} satisfies Prisma.ExamAttemptInclude;

/** A finished attempt with every question, the chosen and correct answers and a topic breakdown. */
export async function buildReview(where: Prisma.ExamAttemptWhereInput) {
  const attempt = await prisma.examAttempt.findFirst({ where: { ...where, isCompleted: true }, include: reviewInclude });
  if (!attempt) throw new HttpError(404, "Attempt not found");

  const answers = (attempt.answers ?? {}) as Answers;
  const key = (attempt.answerKey ?? {}) as Answers;
  const rows = await prisma.question.findMany({ where: { id: { in: attempt.questionIds } } });
  const byId = new Map(rows.map((q) => [q.id, q]));

  // Questions deleted since the attempt can no longer be shown.
  const questions = attempt.questionIds.flatMap((id) => {
    const q = byId.get(id);
    if (!q) return [];
    const correct = key[id] ?? q.correctAnswer;
    const selected = answers[id] ?? null;
    return [{
      id, questionText: q.questionText, optionA: q.optionA, optionB: q.optionB, optionC: q.optionC, optionD: q.optionD,
      imageId: q.imageId, topic: q.topic, difficulty: q.difficulty, year: q.year, source: q.source, explanation: q.explanation,
      selected, correct, isCorrect: selected === correct,
    }];
  });

  const topics = new Map<string, { topic: string; total: number; correct: number }>();
  for (const q of questions) {
    const name = q.topic || "General";
    const entry = topics.get(name) ?? { topic: name, total: 0, correct: 0 };
    entry.total++;
    if (q.isCorrect) entry.correct++;
    topics.set(name, entry);
  }

  const answered = Math.min(Object.keys(answers).length, attempt.totalQuestions);
  return {
    id: attempt.id,
    title: attempt.scheduledExam?.title ?? null,
    subject: attempt.subject as Subject | null,
    student: attempt.student,
    year: attempt.year,
    topic: attempt.topic,
    mode: attempt.mode,
    startTime: attempt.startTime,
    endTime: attempt.endTime,
    score: attempt.score,
    totalQuestions: attempt.totalQuestions,
    percentage: percent(attempt.score, attempt.totalQuestions),
    passed: percent(attempt.score, attempt.totalQuestions) >= PASS_PERCENT,
    totalMarks: attempt.totalMarks,
    marks: attempt.totalMarks
      ? Math.round((attempt.score / (attempt.totalQuestions || 1)) * attempt.totalMarks * 10) / 10
      : null,
    wrong: answered - attempt.score,
    blank: attempt.totalQuestions - answered,
    topics: [...topics.values()].sort((a, b) => a.correct / a.total - b.correct / b.total),
    questions,
  };
}
