import { Request } from "express";
import prisma from "../utils/prisma";
import { HttpError, route } from "../utils/http";

/** The instructor with their subjects and the questions they added last. */
export const instructorHome = async (req: Request) => {
  if (!req.instructorScope) throw new HttpError(404, "Instructor profile not found");
  const { id, subjectIds } = req.instructorScope;
  const [instructor, subjects, myQuestions] = await Promise.all([
    prisma.instructor.findUniqueOrThrow({
      where: { id },
      include: { subject: true, user: { select: { username: true, fullName: true } } },
    }),
    prisma.subject.findMany({
      where: { id: { in: subjectIds } },
      include: { _count: { select: { questions: { where: { isActive: true } } } } },
      orderBy: { name: "asc" },
    }),
    prisma.question.findMany({
      where: { subjectId: { in: subjectIds }, createdBy: req.user!.userId },
      select: { id: true, questionText: true, isActive: true, createdAt: true, subject: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);
  const list = subjects.map(({ _count, ...subject }) => ({ ...subject, questionCount: _count.questions }));
  return {
    instructor: { ...instructor, subjects: list },
    stats: { questionCount: list.reduce((n, s) => n + s.questionCount, 0) },
    myQuestions,
  };
};

export const getInstructorDashboard = route("Failed to fetch instructor dashboard", async (req, res) => {
  res.json(await instructorHome(req));
});
