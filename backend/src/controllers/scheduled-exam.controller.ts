import { z } from "zod";
import prisma from "../utils/prisma";
import { HttpError, route } from "../utils/http";

const examSchema = z
  .object({
    title: z.string().trim().min(2, "The exam title is required").max(150),
    subjectId: z.string().min(1, "Please select a subject"),
    questionCount: z.number().int().min(1, "Number of questions must be between 1 and 200").max(200, "Number of questions must be between 1 and 200"),
    durationMins: z.number().int().min(1, "Duration must be between 1 and 360 minutes").max(360, "Duration must be between 1 and 360 minutes"),
    totalMarks: z.number().int().min(1, "Total marks must be between 1 and 1000").max(1000, "Total marks must be between 1 and 1000"),
    opensAt: z.string().datetime("Enter valid opening and closing dates").transform((v) => new Date(v)),
    closesAt: z.string().datetime("Enter valid opening and closing dates").transform((v) => new Date(v)),
  })
  .refine((d) => d.closesAt > d.opensAt, "The closing time must be after the opening time");

export const allExams = async () => {
  const exams = await prisma.scheduledExam.findMany({
    include: { subject: true, _count: { select: { attempts: true } } },
    orderBy: { opensAt: "desc" },
  });
  return exams.map(({ _count, ...exam }) => ({ ...exam, attemptCount: _count.attempts }));
};

export const listExams = route("Failed to fetch exams", async (_req, res) => {
  res.json(await allExams());
});

const checkQuestions = async (subjectId: string, wanted: number) => {
  if (!(await prisma.subject.findUnique({ where: { id: subjectId } }))) throw new HttpError(404, "Subject not found");
  const available = await prisma.question.count({ where: { subjectId, isActive: true } });
  if (available < wanted) throw new HttpError(400, "The question bank does not have enough active questions for this subject");
};

export const createExam = route("Failed to save the exam", async (req, res) => {
  const data = examSchema.parse(req.body);
  await checkQuestions(data.subjectId, data.questionCount);
  res.status(201).json(await prisma.scheduledExam.create({ data: { ...data, createdBy: req.user!.userId } }));
});

export const updateExam = route("Failed to save the exam", async (req, res) => {
  const data = examSchema.parse(req.body);
  const exam = await prisma.scheduledExam.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { attempts: true } } },
  });
  if (!exam) throw new HttpError(404, "Exam not found");
  const sameContent = (["subjectId", "questionCount", "durationMins", "totalMarks"] as const).every((k) => exam[k] === data[k]);
  if (!sameContent) {
    // Otherwise students of the same exam would be measured differently.
    if (exam._count.attempts > 0) {
      throw new HttpError(409, "Students have already started this exam. Only its title and dates can be changed.");
    }
    await checkQuestions(data.subjectId, data.questionCount);
  }
  res.json(await prisma.scheduledExam.update({ where: { id: exam.id }, data }));
});

export const deleteExam = route("Failed to delete the exam", async (req, res) => {
  const exam = await prisma.scheduledExam.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { attempts: true } } },
  });
  if (!exam) throw new HttpError(404, "Exam not found");
  if (exam._count.attempts > 0) {
    throw new HttpError(409, "This exam already has student attempts and cannot be deleted. Edit its dates to close it instead.");
  }
  await prisma.scheduledExam.delete({ where: { id: exam.id } });
  res.json({ message: "Exam deleted" });
});
