import prisma from "../utils/prisma";
import { HttpError, route } from "../utils/http";
import { attemptListSelect, finalizeExpired } from "../services/attempts";

export const getInstructorDashboard = route("Failed to fetch instructor dashboard", async (req, res) => {
  const instructor = await prisma.instructor.findUnique({
    where: { userId: req.user!.userId },
    include: { subject: true, user: { select: { username: true, fullName: true } } },
  });
  if (!instructor || !req.instructorScope) throw new HttpError(404, "Instructor profile not found");
  await finalizeExpired();

  const { subjectIds } = req.instructorScope;
  const inScope = { subjectId: { in: subjectIds } };
  const [subjects, attemptCount, recentResults, myQuestions] = await Promise.all([
    prisma.subject.findMany({
      where: { id: { in: subjectIds } },
      include: { _count: { select: { questions: { where: { isActive: true } } } } },
      orderBy: { name: "asc" },
    }),
    prisma.examAttempt.count({ where: { ...inScope, isCompleted: true } }),
    prisma.examAttempt.findMany({
      where: { ...inScope, isCompleted: true },
      select: { ...attemptListSelect, student: true },
      orderBy: { startTime: "desc" },
      take: 10,
    }),
    prisma.question.findMany({
      where: { ...inScope, createdBy: req.user!.userId },
      select: { id: true, questionText: true, isActive: true, createdAt: true, subject: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const list = subjects.map(({ _count, ...subject }) => ({ ...subject, questionCount: _count.questions }));
  res.json({
    instructor: { ...instructor, subjects: list },
    stats: { questionCount: list.reduce((n, s) => n + s.questionCount, 0), attemptCount },
    recentResults,
    myQuestions,
  });
});
