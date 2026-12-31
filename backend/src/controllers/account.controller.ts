import { randomInt } from "crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Gender, Role, Stream, SubjectType } from "@prisma/client";
import prisma from "../utils/prisma";
import { HttpError, isUniqueViolation, queryText, route } from "../utils/http";
import { readCsvTable } from "../utils/csv";
import { attemptListSelect, finalizeExpired, subjectsFor } from "../services/attempts";

const username = z
  .string()
  .trim()
  .regex(/^\S{3,50}$/, "Username must be 3-50 characters without spaces");
const password = z.string().min(6, "Password must be at least 6 characters");
const fullName = z.string().trim().min(2, "Full name is required").max(100).transform((v) => v.replace(/\s+/g, " "));
const studentName = fullName.refine((v) => v.split(" ").length >= 2, "Please enter at least name and father name");
const section = z.string().trim().max(20).nullish().transform((v) => v || null);

const accountInfo = {
  id: true, username: true, fullName: true, isActive: true, mustChangePassword: true, createdAt: true,
} as const;

const streamOf = (value: unknown): Stream | undefined => {
  const text = queryText(value) as Stream;
  return Object.values(Stream).includes(text) ? text : undefined;
};

/** Turns a duplicate username or student ID into a readable message. */
const saveUnique = async <T>(save: () => Promise<T>): Promise<T> => {
  try {
    return await save();
  } catch (error) {
    if (isUniqueViolation(error)) throw new HttpError(409, "That username or student ID is already taken");
    throw error;
  }
};

// ─── Students ─────────────────────────────────────────────────────────────────

const studentFields = z.object({
  username,
  fullName: studentName,
  studentId: z.string().trim().min(3, "Student ID must be at least 3 characters"),
  /** Left empty, the student chooses it when they set a new password. */
  gender: z.nativeEnum(Gender).nullish(),
  stream: z.nativeEnum(Stream),
  classSection: section,
});
const newStudent = studentFields.extend({ password });

export const getStudents = route("Failed to fetch students", async (req, res) => {
  res.json(
    await prisma.student.findMany({
      where: { stream: streamOf(req.query.stream) },
      include: { user: { select: accountInfo } },
      orderBy: { user: { createdAt: "desc" } },
    })
  );
});

export const getStudentDetail = route("Failed to fetch student details", async (req, res) => {
  const { id } = req.params;
  await finalizeExpired({ studentId: id });
  const student = await prisma.student.findUnique({ where: { id }, include: { user: { select: accountInfo } } });
  if (!student) throw new HttpError(404, "Student not found");
  const [subjects, examAttempts] = await Promise.all([
    prisma.subject.findMany({ where: subjectsFor(student), orderBy: { name: "asc" } }),
    prisma.examAttempt.findMany({
      where: { studentId: id, isCompleted: true },
      select: attemptListSelect,
      orderBy: { startTime: "desc" },
    }),
  ]);
  res.json({ student, subjects, examAttempts });
});

export const createStudent = route("Failed to create student", async (req, res) => {
  const { username, password, ...profile } = newStudent.parse(req.body);
  const hash = await bcrypt.hash(password, 10);
  const student = await saveUnique(() =>
    prisma.student.create({ data: { ...profile, user: { create: { username, password: hash, role: Role.STUDENT } } } })
  );
  res.status(201).json(student);
});

export const updateStudent = route("Failed to update student", async (req, res) => {
  const { username, ...profile } = studentFields.parse(req.body);
  const student = await prisma.student.findUnique({ where: { id: req.params.id } });
  if (!student) throw new HttpError(404, "Student not found");
  res.json(
    await saveUnique(() =>
      prisma.student.update({ where: { id: student.id }, data: { ...profile, user: { update: { username } } } })
    )
  );
});

export const deleteStudent = route("Failed to delete student", async (req, res) => {
  const student = await prisma.student.findUnique({ where: { id: req.params.id } });
  if (!student) throw new HttpError(404, "Student not found");
  await prisma.$transaction([
    prisma.examAttempt.deleteMany({ where: { studentId: student.id } }),
    prisma.comment.deleteMany({ where: { studentId: student.id } }),
    prisma.user.delete({ where: { id: student.userId } }), // Removes the student profile and remarks too
  ]);
  res.json({ message: "Student deleted" });
});

const STUDENT_COLUMNS = ["full_name", "username", "password", "student_id", "stream"];
/** Hashing passwords is slow on purpose, so a larger file could outlast the request. */
const MAX_STUDENTS = 300;

const GENDERS: Record<string, Gender> = { m: "MALE", male: "MALE", f: "FEMALE", female: "FEMALE" };
const STREAMS: Record<string, Stream> = {
  natural: "NATURAL_SCIENCE", "natural science": "NATURAL_SCIENCE", natural_science: "NATURAL_SCIENCE",
  social: "SOCIAL_SCIENCE", "social science": "SOCIAL_SCIENCE", social_science: "SOCIAL_SCIENCE",
};

export const importStudents = route("Import failed. Please check the file and try again.", async (req, res) => {
  const table = typeof req.body === "string" ? readCsvTable(req.body, STUDENT_COLUMNS) : null;
  if (!table) {
    throw new HttpError(400, "The first row must contain: full_name, username, password, student_id, stream (and optionally gender, class_section)");
  }
  if (table.length > MAX_STUDENTS) throw new HttpError(400, "Import at most 300 students at a time");

  const [users, students] = await Promise.all([
    prisma.user.findMany({ select: { username: true } }),
    prisma.student.findMany({ select: { studentId: true } }),
  ]);
  const usernames = new Set(users.map((u) => u.username));
  const studentIds = new Set(students.map((s) => s.studentId));

  // One class often shares one first password. Hashing it once keeps a large import within the time a request may take.
  const hashes = new Map<string, string>();
  let created = 0;
  const skipped: { line: number; reason: string }[] = [];
  for (const { line, row } of table) {
    const parsed = newStudent.safeParse({
      fullName: row.full_name,
      username: row.username,
      password: row.password,
      studentId: row.student_id,
      // Anything other than a blank or a known gender is refused by the check.
      gender: row.gender ? GENDERS[row.gender.toLowerCase()] ?? row.gender : null,
      stream: STREAMS[row.stream.toLowerCase()],
      classSection: row.class_section,
    });
    if (!parsed.success) {
      const issue = parsed.error.errors[0];
      const reason =
        issue.path[0] === "gender" ? "The gender must be male or female"
        : issue.path[0] === "stream" ? "The stream must be natural or social"
        : issue.message;
      skipped.push({ line, reason });
      continue;
    }
    const { username, password, ...profile } = parsed.data;
    if (usernames.has(username) || studentIds.has(profile.studentId)) {
      skipped.push({ line, reason: "That username or student ID is already taken" });
      continue;
    }
    usernames.add(username);
    studentIds.add(profile.studentId);
    const hash = hashes.get(password) ?? (await bcrypt.hash(password, 10));
    hashes.set(password, hash);
    await prisma.student.create({
      // Imported passwords are often shared by a whole class, so each student must choose a new one.
      data: { ...profile, user: { create: { username, password: hash, role: Role.STUDENT, mustChangePassword: true } } },
    });
    created++;
  }
  res.json({ created, skipped });
});

// ─── Instructors ──────────────────────────────────────────────────────────────

const instructorFields = z.object({
  username,
  fullName,
  stream: z.nativeEnum(Stream),
  subjectId: z.string().min(1, "Please select a subject"),
  /** Further subjects, possibly from the other stream. */
  extraSubjectIds: z.array(z.string()).default([]),
});

const checkSubjects = async (data: z.infer<typeof instructorFields>): Promise<string[]> => {
  const ids = [...new Set([data.subjectId, ...data.extraSubjectIds])];
  const subjects = await prisma.subject.findMany({ where: { id: { in: ids } } });
  const main = subjects.find((s) => s.id === data.subjectId);
  if (!main || subjects.length !== ids.length) throw new HttpError(404, "Subject not found");
  if (main.type === SubjectType.STREAM_SPECIFIC && main.stream !== data.stream) {
    throw new HttpError(400, "Selected subject does not match the instructor stream");
  }
  return ids;
};

export const getInstructors = route("Failed to fetch instructors", async (req, res) => {
  const instructors = await prisma.instructor.findMany({
    where: { stream: streamOf(req.query.stream) },
    include: {
      user: { select: accountInfo },
      subject: true,
      subjects: { include: { subject: true }, orderBy: { subject: { name: "asc" } } },
    },
    orderBy: { user: { username: "asc" } },
  });
  res.json(instructors.map(({ subjects, ...i }) => ({ ...i, subjects: subjects.map((s) => s.subject) })));
});

export const createInstructor = route("Failed to create instructor", async (req, res) => {
  const data = instructorFields.extend({ password }).parse(req.body);
  const subjectIds = await checkSubjects(data);
  const hash = await bcrypt.hash(data.password, 10);
  const instructor = await saveUnique(() =>
    prisma.instructor.create({
      data: {
        stream: data.stream,
        subject: { connect: { id: data.subjectId } },
        subjects: { create: subjectIds.map((subjectId) => ({ subjectId })) },
        user: { create: { username: data.username, fullName: data.fullName, password: hash, role: Role.INSTRUCTOR } },
      },
    })
  );
  res.status(201).json(instructor);
});

export const updateInstructor = route("Failed to update instructor", async (req, res) => {
  const data = instructorFields.parse(req.body);
  const instructor = await prisma.instructor.findUnique({ where: { id: req.params.id } });
  if (!instructor) throw new HttpError(404, "Instructor not found");
  const subjectIds = await checkSubjects(data);
  res.json(
    await saveUnique(() =>
      prisma.instructor.update({
        where: { id: instructor.id },
        data: {
          stream: data.stream,
          subject: { connect: { id: data.subjectId } },
          subjects: { deleteMany: {}, create: subjectIds.map((subjectId) => ({ subjectId })) },
          user: { update: { username: data.username, fullName: data.fullName } },
        },
      })
    )
  );
});

export const deleteInstructor = route("Failed to delete instructor", async (req, res) => {
  const instructor = await prisma.instructor.findUnique({ where: { id: req.params.id } });
  if (!instructor) throw new HttpError(404, "Instructor not found");
  await prisma.user.delete({ where: { id: instructor.userId } });
  res.json({ message: "Instructor deleted" });
});

// ─── Administrators ───────────────────────────────────────────────────────────

export const getAdmins = route("Failed to fetch administrators", async (_req, res) => {
  res.json(await prisma.user.findMany({ where: { role: Role.ADMIN }, select: accountInfo, orderBy: { username: "asc" } }));
});

export const createAdmin = route("Failed to create administrator", async (req, res) => {
  const data = z
    .object({ username, fullName, password: z.string().min(8, "Password must be at least 8 characters") })
    .parse(req.body);
  const hash = await bcrypt.hash(data.password, 10);
  const admin = await saveUnique(() =>
    prisma.user.create({ data: { ...data, password: hash, role: Role.ADMIN }, select: accountInfo })
  );
  res.status(201).json(admin);
});

// ─── Any account ──────────────────────────────────────────────────────────────

export const setAccountActive = route("Failed to update the account", async (req, res) => {
  const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
  if (req.params.userId === req.user!.userId) throw new HttpError(400, "You cannot deactivate your own account");
  const { count } = await prisma.user.updateMany({ where: { id: req.params.userId }, data: { isActive } });
  if (count === 0) throw new HttpError(404, "User not found");
  res.json({ isActive });
});

/** No letters or digits that are easily confused when copied by hand. */
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export const resetPassword = route("Failed to reset the password", async (req, res) => {
  if (req.params.userId === req.user!.userId) throw new HttpError(400, "Change your own password on the Profile page");
  const temporaryPassword = Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  const { count } = await prisma.user.updateMany({
    where: { id: req.params.userId },
    data: {
      password: await bcrypt.hash(temporaryPassword, 10),
      mustChangePassword: true,
      failedLogins: 0,
      lockedUntil: null,
      tokenVersion: { increment: 1 },
    },
  });
  if (count === 0) throw new HttpError(404, "User not found");
  res.json({ temporaryPassword });
});
