import { Request } from "express";
import { z } from "zod";
import { Difficulty, Prisma, Stream, Subject, SubjectType } from "@prisma/client";
import prisma from "../utils/prisma";
import { HttpError, queryText, route } from "../utils/http";
import { readCsvTable } from "../utils/csv";

/** Subjects the signed-in instructor may work with; undefined for an administrator. */
export const scopeIds = (req: Request): string[] | undefined => req.instructorScope?.subjectIds;

const assertInScope = (req: Request, subjectId: string | null, message: string) => {
  const ids = scopeIds(req);
  if (ids && !ids.includes(subjectId ?? "")) throw new HttpError(403, message);
};

const optionalText = (max: number) =>
  z.string().trim().max(max).nullish().transform((value) => value || null);

const questionSchema = z.object({
  questionText: z.string().trim().min(5),
  optionA: z.string().trim().min(1),
  optionB: z.string().trim().min(1),
  optionC: z.string().trim().min(1),
  optionD: z.string().trim().min(1),
  correctAnswer: z.enum(["A", "B", "C", "D"]),
  year: z.number().int().min(1990, "The year is not valid").max(2100, "The year is not valid").nullish().transform((v) => v ?? null),
  subjectId: z.string().min(1, "Subject is required"),
  topic: optionalText(100),
  difficulty: z.nativeEnum(Difficulty).default(Difficulty.MEDIUM),
  explanation: optionalText(5000),
  source: optionalText(200),
  imageId: optionalText(50),
});

/** Adds the name of the person who wrote each question. */
const withAuthors = async <T extends { createdBy: string }>(questions: T[]) => {
  const authors = await prisma.user.findMany({
    where: { id: { in: [...new Set(questions.map((q) => q.createdBy))] } },
    select: { id: true, username: true, fullName: true },
  });
  const names = new Map(authors.map((u) => [u.id, u.fullName || u.username]));
  return questions.map((q) => ({ ...q, createdByName: names.get(q.createdBy) ?? null }));
};

export const getQuestions = route("Failed to fetch questions", async (req, res) => {
  const stream = queryText(req.query.stream) as Stream;
  const subjectId = queryText(req.query.subjectId);
  const conditions: Prisma.QuestionWhereInput[] = [];
  const ids = scopeIds(req);
  if (ids) conditions.push({ subjectId: { in: ids } });
  if (subjectId) conditions.push({ subjectId });
  if (Object.values(Stream).includes(stream)) {
    conditions.push({ subject: { OR: [{ type: SubjectType.SHARED }, { type: SubjectType.STREAM_SPECIFIC, stream }] } });
  }
  const questions = await prisma.question.findMany({
    where: { AND: conditions },
    include: { subject: true },
    orderBy: [{ year: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
  });
  res.json(await withAuthors(questions));
});

const checkReferences = async (data: { subjectId: string; imageId: string | null }) => {
  const [subject, image] = await Promise.all([
    prisma.subject.findUnique({ where: { id: data.subjectId } }),
    data.imageId ? prisma.questionImage.findUnique({ where: { id: data.imageId }, select: { id: true } }) : null,
  ]);
  if (!subject) throw new HttpError(400, "Invalid subject selected");
  if (data.imageId && !image) throw new HttpError(400, "The image could not be found. Please choose it again.");
};

export const createQuestion = route("Failed to create question", async (req, res) => {
  const data = questionSchema.parse(req.body);
  assertInScope(req, data.subjectId, "You can only add questions for your assigned subject");
  await checkReferences(data);
  const question = await prisma.question.create({ data: { ...data, createdBy: req.user!.userId } });
  res.status(201).json(question);
});

const findOwn = async (req: Request, message: string) => {
  const question = await prisma.question.findUnique({ where: { id: req.params.id } });
  if (!question) throw new HttpError(404, "Question not found");
  assertInScope(req, question.subjectId, message);
  return question;
};

const dropUnusedImage = async (imageId: string | null) => {
  if (imageId) await prisma.questionImage.deleteMany({ where: { id: imageId, questions: { none: {} } } });
};

export const updateQuestion = route("Failed to update question", async (req, res) => {
  const data = questionSchema.parse(req.body);
  const question = await findOwn(req, "You can only change questions of your assigned subjects");
  assertInScope(req, data.subjectId, "You can only change questions of your assigned subjects");
  await checkReferences(data);
  const updated = await prisma.question.update({ where: { id: question.id }, data, include: { subject: true } });
  if (question.imageId !== updated.imageId) await dropUnusedImage(question.imageId);
  res.json(updated);
});

export const setQuestionActive = route("Failed to update question", async (req, res) => {
  const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
  const question = await findOwn(req, "You can only change questions of your assigned subjects");
  res.json(await prisma.question.update({ where: { id: question.id }, data: { isActive } }));
});

/** Deletes a question, or retires it when a student has already met it, so that old results stay complete. */
export const deleteQuestion = route("Failed to delete question", async (req, res) => {
  const question = await findOwn(req, "You can only delete questions from your assigned subject and stream");
  const used = await prisma.examAttempt.findFirst({
    where: { questionIds: { has: question.id } },
    select: { id: true },
  });
  if (used) {
    await prisma.question.update({ where: { id: question.id }, data: { isActive: false } });
    res.json({ retired: true });
    return;
  }
  await prisma.question.delete({ where: { id: question.id } });
  await dropUnusedImage(question.imageId);
  res.json({ retired: false });
});

// ─── Pictures ─────────────────────────────────────────────────────────────────

/** The image type according to the file's first bytes, whatever the browser claims. */
const imageType = (data: Buffer): string | null => {
  const head = data.toString("latin1", 0, 12);
  if (head.startsWith("\xFF\xD8\xFF")) return "image/jpeg";
  if (head.startsWith("\x89PNG\r\n\x1A\n")) return "image/png";
  if (head.startsWith("GIF87a") || head.startsWith("GIF89a")) return "image/gif";
  if (head.startsWith("RIFF") && head.slice(8, 12) === "WEBP") return "image/webp";
  return null;
};

export const uploadImage = route("The image could not be saved", async (req, res) => {
  const data = req.body;
  const mime = Buffer.isBuffer(data) ? imageType(data) : null;
  if (!mime) throw new HttpError(400, "Only JPG, PNG, GIF or WEBP images are allowed");
  const image = await prisma.questionImage.create({
    data: { mime, data, createdBy: req.user!.userId },
    select: { id: true },
  });
  // Pictures that were uploaded but never saved with a question.
  await prisma.questionImage.deleteMany({
    where: { questions: { none: {} }, createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
  });
  res.status(201).json(image);
});

export const getImage = route("Failed to load the image", async (req, res) => {
  const image = await prisma.questionImage.findUnique({ where: { id: req.params.id } });
  if (!image) throw new HttpError(404, "Image not found");
  res.setHeader("Content-Type", image.mime);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, max-age=31536000, immutable"); // An image never changes under its id
  res.end(image.data);
});

// ─── CSV import ───────────────────────────────────────────────────────────────

const REQUIRED = ["question", "option_a", "option_b", "option_c", "option_d", "correct"];

export const importQuestions = route("Import failed and nothing was saved. Please check the file and try again.", async (req, res) => {
  const table = typeof req.body === "string" ? readCsvTable(req.body, REQUIRED) : null;
  if (!table) throw new HttpError(400, "The first row must contain: subject, question, option_a, option_b, option_c, option_d, correct");

  const ids = scopeIds(req);
  const subjects = await prisma.subject.findMany({ where: ids ? { id: { in: ids } } : undefined });
  const fallback = subjects.find((s) => s.id === queryText(req.query.subjectId)) ?? null;
  const findSubject = (name: string): Subject | null =>
    name ? subjects.find((s) => s.name.toLowerCase() === name.toLowerCase()) ?? null : fallback;

  const existing = await prisma.question.findMany({
    where: { subjectId: { in: subjects.map((s) => s.id) } },
    select: { subjectId: true, questionText: true },
  });
  const known = new Set(existing.map((q) => `${q.subjectId}\n${q.questionText}`));

  const accepted: Prisma.QuestionCreateManyInput[] = [];
  const skipped: { line: number; reason: string }[] = [];
  for (const { line, row } of table) {
    const subject = findSubject(row.subject ?? "");
    if (!subject) {
      skipped.push({ line, reason: "The subject does not exist or is not assigned to you" });
      continue;
    }
    const parsed = questionSchema.safeParse({
      questionText: row.question,
      optionA: row.option_a,
      optionB: row.option_b,
      optionC: row.option_c,
      optionD: row.option_d,
      correctAnswer: row.correct.toUpperCase(),
      year: row.exam_year ? Number(row.exam_year) : null,
      subjectId: subject.id,
      topic: row.topic,
      difficulty: row.difficulty ? row.difficulty.toUpperCase() : undefined,
      explanation: row.explanation,
      source: row.source,
    });
    if (!parsed.success) {
      const field = parsed.error.errors[0].path[0];
      const reason =
        field === "year" ? "The year is not valid"
        : field === "difficulty" ? "The difficulty must be easy, medium or hard"
        : "A required value is missing or the correct answer is not A, B, C or D";
      skipped.push({ line, reason });
      continue;
    }
    const key = `${subject.id}\n${parsed.data.questionText}`;
    if (known.has(key)) {
      skipped.push({ line, reason: "This question is already in the bank" });
      continue;
    }
    known.add(key);
    accepted.push({ ...parsed.data, createdBy: req.user!.userId });
  }

  // createMany is one statement: either every accepted row is saved or none is.
  await prisma.question.createMany({ data: accepted });
  res.json({ created: accepted.length, skipped });
});
