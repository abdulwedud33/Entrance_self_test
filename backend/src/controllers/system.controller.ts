import bcrypt from "bcryptjs";
import prisma from "../utils/prisma";
import { route } from "../utils/http";

/** Passwords that ship with the seed scripts and are therefore public. */
const SAMPLE_ADMIN_PASSWORD = "admin123";
const SAMPLE_EXAM_PASSWORDS = ["exam2024", "natural123", "social123"];

export const getSystemCheck = route("Failed to run the system check", async (_req, res) => {
  const started = Date.now();
  await prisma.$queryRaw`SELECT 1`;
  const databaseMs = Date.now() - started;

  const [admins, config, subjects, counts, size] = await Promise.all([
    prisma.user.findMany({ where: { role: "ADMIN", isActive: true }, select: { username: true, password: true } }),
    prisma.examConfig.findFirst({ where: { isActive: true } }),
    prisma.subject.findMany({
      select: { name: true, _count: { select: { questions: { where: { isActive: true } } } } },
      orderBy: { name: "asc" },
    }),
    Promise.all([
      prisma.student.count(),
      prisma.instructor.count(),
      prisma.question.count(),
      prisma.scheduledExam.count(),
      prisma.examAttempt.count({ where: { isCompleted: true } }),
    ]),
    prisma.$queryRaw<{ bytes: number }[]>`SELECT pg_database_size(current_database())::float AS bytes`,
  ]);

  const weakAdmins: string[] = [];
  for (const admin of admins) {
    if (await bcrypt.compare(SAMPLE_ADMIN_PASSWORD, admin.password)) weakAdmins.push(admin.username);
  }
  const emptySubjects = subjects.filter((s) => s._count.questions === 0).map((s) => s.name);
  const [students, instructors, questions, exams, attempts] = counts;

  res.json({
    checks: [
      { name: "Database connection", ok: true, detail: `${databaseMs} ms` },
      { name: "Session secret is set on the server", ok: Boolean(process.env.JWT_SECRET), detail: null },
      { name: "No administrator uses the sample password", ok: weakAdmins.length === 0, detail: weakAdmins.join(", ") || null },
      { name: "Exam passwords are set", ok: Boolean(config), detail: null },
      {
        name: "Exam passwords differ from the sample ones",
        ok: !config || ![config.naturalPassword, config.socialPassword].some((p) => SAMPLE_EXAM_PASSWORDS.includes(p)),
        detail: null,
      },
      { name: "Every subject has active questions", ok: emptySubjects.length === 0, detail: emptySubjects.join(", ") || null },
    ],
    records: { students, instructors, questions, exams, attempts },
    databaseBytes: size[0].bytes,
  });
});

/** A copy of the school's data as JSON, without passwords and pictures. */
export const exportData = route("Failed to create the data copy", async (_req, res) => {
  const [users, students, instructors, subjects, questions, scheduledExams, attempts, events, feedback, remarks] = await Promise.all([
    prisma.user.findMany({ select: { id: true, username: true, fullName: true, role: true, isActive: true, createdAt: true } }),
    prisma.student.findMany(),
    prisma.instructor.findMany({ include: { subjects: true } }),
    prisma.subject.findMany(),
    prisma.question.findMany(),
    prisma.scheduledExam.findMany(),
    prisma.examAttempt.findMany(),
    prisma.event.findMany(),
    prisma.comment.findMany(),
    prisma.remark.findMany(),
  ]);
  const createdAt = new Date();
  res.setHeader("Content-Disposition", `attachment; filename="exam-prep-data-${createdAt.toISOString().slice(0, 10)}.json"`);
  res.json({ createdAt, users, students, instructors, subjects, questions, scheduledExams, attempts, events, feedback, remarks });
});
