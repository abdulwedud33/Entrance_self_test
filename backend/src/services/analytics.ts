import { Prisma, Stream } from "@prisma/client";
import prisma from "../utils/prisma";

export interface AnswerFilter {
  studentId?: string;
  /** Limits the figures to these subjects; undefined means all. */
  subjectIds?: string[];
  stream?: Stream;
  section?: string;
}

/** One row per question of every finished attempt; blank answers count as wrong. */
const answered = ({ studentId, subjectIds, stream, section }: AnswerFilter) => Prisma.sql`
  SELECT q."id" AS qid, q."subjectId" AS sid, s."name" AS subject, a."studentId" AS student, q."year" AS year,
         COALESCE(NULLIF(q."topic", ''), 'General') AS topic,
         (COALESCE(a."answers"->>q."id", '') = COALESCE(a."answerKey"->>q."id", q."correctAnswer"))::int AS ok
  FROM "ExamAttempt" a
  CROSS JOIN LATERAL unnest(a."questionIds") AS u(qid)
  JOIN "Question" q ON q."id" = u.qid
  JOIN "Subject" s ON s."id" = q."subjectId"
  JOIN "Student" st ON st."id" = a."studentId"
  WHERE a."isCompleted"
  ${studentId ? Prisma.sql`AND a."studentId" = ${studentId}` : Prisma.empty}
  ${subjectIds ? Prisma.sql`AND q."subjectId" = ANY(${subjectIds})` : Prisma.empty}
  ${stream ? Prisma.sql`AND st."stream" = ${stream}::"Stream"` : Prisma.empty}
  ${section ? Prisma.sql`AND st."classSection" = ${section}` : Prisma.empty}`;

const figures = Prisma.sql`COUNT(*)::int AS answered, SUM(ok)::int AS correct, ROUND(SUM(ok) * 100.0 / COUNT(*))::int AS pct`;

export interface SubjectStat { subjectId: string; subject: string; answered: number; correct: number; pct: number }
export interface TopicStat { subject: string; topic: string; answered: number; correct: number; pct: number }

export const subjectStats = (filter: AnswerFilter) => prisma.$queryRaw<SubjectStat[]>`
  WITH ans AS (${answered(filter)})
  SELECT sid AS "subjectId", subject, ${figures} FROM ans GROUP BY sid, subject ORDER BY subject, sid`;

export const topicStats = (filter: AnswerFilter, minAnswers: number, limit = 15) => prisma.$queryRaw<TopicStat[]>`
  WITH ans AS (${answered(filter)})
  SELECT subject, topic, ${figures} FROM ans GROUP BY sid, subject, topic
  HAVING COUNT(*) >= ${minAnswers} ORDER BY pct, answered DESC LIMIT ${limit}`;

/** Accuracy per student and subject, for the class list. */
export const studentSubjectStats = (filter: AnswerFilter) =>
  prisma.$queryRaw<(SubjectStat & { studentId: string })[]>`
  WITH ans AS (${answered(filter)})
  SELECT student AS "studentId", sid AS "subjectId", subject, ${figures} FROM ans GROUP BY student, sid, subject`;

export const yearStats = (filter: AnswerFilter) =>
  prisma.$queryRaw<{ year: number; answered: number; correct: number; pct: number }[]>`
  WITH ans AS (${answered(filter)})
  SELECT year, ${figures} FROM ans WHERE year IS NOT NULL GROUP BY year ORDER BY year DESC`;

export const hardestQuestions = (filter: AnswerFilter, minAnswers = 3, limit = 10) =>
  prisma.$queryRaw<(TopicStat & { id: string; questionText: string })[]>`
  WITH ans AS (${answered(filter)}),
  worst AS (
    SELECT qid, subject, topic, ${figures} FROM ans GROUP BY qid, subject, topic
    HAVING COUNT(*) >= ${minAnswers} AND SUM(ok) < COUNT(*) ORDER BY pct, answered DESC LIMIT ${limit}
  )
  SELECT q."id", q."questionText", w.subject, w.topic, w.answered, w.correct, w.pct
  FROM worst w JOIN "Question" q ON q."id" = w.qid ORDER BY w.pct, w.answered DESC`;
