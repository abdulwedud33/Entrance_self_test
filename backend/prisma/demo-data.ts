/**
 * Demo accounts for showing the app, with results made from the questions already in the database.
 *
 *   npm run demo:add -- --yes       adds them (set DEMO_PASSWORD to choose the password)
 *   npm run demo:remove -- --yes    removes them with everything they did
 *
 * Without --yes it only says which database it would change.
 */
import { randomInt } from "crypto";
import { ExamMode, Gender, Prisma, PrismaClient, Stream } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SECTION = "DEMO";
const TEACHER = "demo.teacher";
/** Signs in with a temporary password and no gender, to show the first sign-in. */
const NEWCOMER = "demo.new";
const LEARNERS: { name: string; gender: Gender; level: number }[] = [
  { name: "Demo Student One", gender: "FEMALE", level: 0.82 },
  { name: "Demo Student Two", gender: "MALE", level: 0.74 },
  { name: "Demo Student Three", gender: "FEMALE", level: 0.66 },
  { name: "Demo Student Four", gender: "MALE", level: 0.58 },
  { name: "Demo Student Five", gender: "FEMALE", level: 0.5 },
  { name: "Demo Student Six", gender: "MALE", level: 0.38 },
];
const usernames = [TEACHER, NEWCOMER, ...LEARNERS.map((_, i) => `demo.student${i + 1}`)];
const isDemoStudent = { studentId: { startsWith: "DEMO/" }, user: { username: { in: usernames } } } satisfies Prisma.StudentWhereInput;

const DAY = 24 * 60 * 60 * 1000;
const MAX_SUBJECTS = 6;
const LETTERS = ["A", "B", "C", "D"];
/** No letters or digits that are easily confused when copied by hand. */
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** The same numbers every time, so the demo looks the same whenever it is made again. */
let state = 19;
const random = () => {
  state = (state * 48271) % 2147483647;
  return state / 2147483647;
};
const pick = <T>(items: T[], count: number): T[] =>
  items.map((item) => ({ item, key: random() })).sort((a, b) => a.key - b.key).slice(0, count).map(({ item }) => item);

type Question = { id: string; correctAnswer: string; year: number | null };

function attempt(studentId: string, subjectId: string, questions: Question[], mode: ExamMode, chance: number, daysAgo: number) {
  const answers = Object.fromEntries(questions.map((q) => [
    q.id, random() < chance ? q.correctAnswer : pick(LETTERS.filter((l) => l !== q.correctAnswer), 1)[0],
  ]));
  const startTime = new Date(Date.now() - daysAgo * DAY);
  const minutes = Math.max(5, Math.ceil(questions.length * 1.5));
  return {
    studentId, subjectId, mode, answers, startTime,
    year: mode === "EXAM" ? questions[0].year : null,
    createdAt: startTime,
    endTime: new Date(startTime.getTime() + minutes * 0.7 * 60_000),
    endsAt: new Date(startTime.getTime() + minutes * 60_000),
    questionIds: questions.map((q) => q.id),
    answerKey: Object.fromEntries(questions.map((q) => [q.id, q.correctAnswer])),
    totalQuestions: questions.length,
    score: questions.filter((q) => answers[q.id] === q.correctAnswer).length,
    isCompleted: true,
  } satisfies Prisma.ExamAttemptCreateManyInput;
}

async function add() {
  const taken = await prisma.user.findMany({ where: { username: { in: usernames } }, select: { username: true } });
  if (taken.length) throw new Error(`Already there: ${taken.map((u) => u.username).join(", ")}. Run demo:remove first.`);

  const found = await prisma.subject.findMany({
    where: { OR: [{ type: "SHARED" }, { stream: Stream.NATURAL_SCIENCE }] },
    include: { questions: { where: { isActive: true }, select: { id: true, correctAnswer: true, year: true }, orderBy: { id: "asc" } } },
    orderBy: { name: "asc" },
  });
  if (!found.length) throw new Error("Add a Natural Science subject first.");
  const subjects = found.filter((s) => s.questions.length >= 5)
    .sort((a, b) => b.questions.length - a.questions.length).slice(0, MAX_SUBJECTS);

  const password = process.env.DEMO_PASSWORD || Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  if (password.length < 6) throw new Error("DEMO_PASSWORD must be at least 6 characters");
  const hash = await bcrypt.hash(password, 10);
  const main = subjects.find((s) => s.stream) ?? subjects[0] ?? found.find((s) => s.stream) ?? found[0];

  // All or nothing, so a lost connection does not leave half a demo behind.
  const attempts = await prisma.$transaction(async (tx) => {
    const teacher = await tx.user.create({
      data: {
        username: TEACHER, password: hash, role: "INSTRUCTOR", fullName: "Demo Teacher",
        instructor: { create: { subjectId: main.id, stream: Stream.NATURAL_SCIENCE, subjects: { create: { subjectId: main.id } } } },
      },
    });
    await tx.user.create({
      data: {
        username: NEWCOMER, password: hash, mustChangePassword: true,
        student: { create: { fullName: "Demo New Student", studentId: "DEMO/000", stream: Stream.NATURAL_SCIENCE, classSection: SECTION } },
      },
    });
    const rows: Prisma.ExamAttemptCreateManyInput[] = [];
    for (const [i, learner] of LEARNERS.entries()) {
      const { student } = await tx.user.create({
        data: {
          username: `demo.student${i + 1}`, password: hash,
          student: {
            create: {
              fullName: learner.name, gender: learner.gender, studentId: `DEMO/00${i + 1}`,
              stream: Stream.NATURAL_SCIENCE, classSection: SECTION,
            },
          },
        },
        include: { student: true },
      });
      for (const [n, subject] of subjects.entries()) {
        // Everyone is better at some subjects than at others, and improves with practice.
        const chance = learner.level + ((n * 7 + i * 3) % 5 - 2) * 0.06;
        const years = [...new Set(subject.questions.flatMap((q) => q.year ?? []))].sort((a, b) => b - a);
        const paper = years.map((y) => subject.questions.filter((q) => q.year === y)).find((list) => list.length >= 5);
        rows.push(attempt(student!.id, subject.id, pick(subject.questions, 10), "PRACTICE", chance - 0.12, 24 - n - i * 0.3));
        rows.push(attempt(student!.id, subject.id, pick(subject.questions, 10), "PRACTICE", chance, 12 - n - i * 0.3));
        if (paper) rows.push(attempt(student!.id, subject.id, paper, "EXAM", chance + 0.06, 6 - n * 0.8 - i * 0.05));
      }
      if (i === 0) {
        await tx.remark.create({
          data: {
            studentId: student!.id, authorId: teacher.id, authorName: "Demo Teacher", authorRole: "INSTRUCTOR",
            message: "Good progress. Practise your weakest topics again this week.",
          },
        });
      }
    }
    await tx.examAttempt.createMany({ data: rows });
    return rows.length;
  }, { maxWait: 15_000, timeout: 60_000 });

  console.log(subjects.length
    ? `Added ${usernames.length} demo accounts with ${attempts} results in ${subjects.map((s) => s.name).join(", ")}.`
    : `Added ${usernames.length} demo accounts without results, because no Natural Science subject has 5 questions yet. Once one does, run demo:remove and demo:add again.`);
  console.log(`Password of every demo account: ${password}`);
  console.log(usernames.join("\n"));
}

async function remove() {
  const [attempts, , students, teachers] = await prisma.$transaction([
    prisma.examAttempt.deleteMany({ where: { student: isDemoStudent } }),
    prisma.comment.deleteMany({ where: { student: isDemoStudent } }),
    prisma.user.deleteMany({ where: { student: isDemoStudent } }),
    prisma.user.deleteMany({ where: { username: TEACHER, role: "INSTRUCTOR", fullName: "Demo Teacher" } }),
  ]);
  console.log(`Removed ${students.count + teachers.count} demo accounts and ${attempts.count} results.`);
}

async function main() {
  const action = { add, remove }[process.argv[2] ?? ""];
  if (!action) throw new Error("Use: npm run demo:add or npm run demo:remove");
  const host = new URL(process.env.DATABASE_URL ?? "").host;
  if (!process.argv.includes("--yes")) {
    console.log(`This would ${process.argv[2]} demo accounts in the database at ${host}. To go on, add: -- --yes`);
    return;
  }
  console.log(`Database: ${host}`);
  await action();
}

main()
  .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
