-- CreateEnum
CREATE TYPE "Difficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "failedLogins" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "fullName" TEXT,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "lockedUntil" TIMESTAMP(3),
ADD COLUMN     "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "tokenVersion" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Student" ADD COLUMN     "classSection" TEXT;

-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "difficulty" "Difficulty" NOT NULL DEFAULT 'MEDIUM',
ADD COLUMN     "explanation" TEXT,
ADD COLUMN     "imageId" TEXT,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "source" TEXT,
ADD COLUMN     "topic" TEXT,
ALTER COLUMN "year" DROP NOT NULL,
ALTER COLUMN "year" DROP DEFAULT;

-- AlterTable
ALTER TABLE "ExamAttempt" ADD COLUMN     "answerKey" JSONB,
ADD COLUMN     "endsAt" TIMESTAMP(3),
ADD COLUMN     "questionIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "scheduledExamId" TEXT,
ADD COLUMN     "topic" TEXT,
ADD COLUMN     "totalMarks" INTEGER;

-- AlterTable
ALTER TABLE "ExamConfig" ADD COLUMN     "practiceNeedsPassword" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "InstructorSubject" (
    "instructorId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,

    CONSTRAINT "InstructorSubject_pkey" PRIMARY KEY ("instructorId","subjectId")
);

-- CreateTable
CREATE TABLE "QuestionImage" (
    "id" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuestionImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduledExam" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "questionCount" INTEGER NOT NULL,
    "durationMins" INTEGER NOT NULL,
    "totalMarks" INTEGER NOT NULL,
    "opensAt" TIMESTAMP(3) NOT NULL,
    "closesAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScheduledExam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Remark" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "authorId" TEXT,
    "authorName" TEXT NOT NULL,
    "authorRole" "Role" NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Remark_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Remark_studentId_idx" ON "Remark"("studentId");

-- CreateIndex
CREATE INDEX "Question_subjectId_idx" ON "Question"("subjectId");

-- CreateIndex
CREATE INDEX "ExamAttempt_isCompleted_endsAt_idx" ON "ExamAttempt"("isCompleted", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "ExamAttempt_studentId_scheduledExamId_key" ON "ExamAttempt"("studentId", "scheduledExamId");

-- AddForeignKey
ALTER TABLE "InstructorSubject" ADD CONSTRAINT "InstructorSubject_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "Instructor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstructorSubject" ADD CONSTRAINT "InstructorSubject_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "QuestionImage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduledExam" ADD CONSTRAINT "ScheduledExam_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamAttempt" ADD CONSTRAINT "ExamAttempt_scheduledExamId_fkey" FOREIGN KEY ("scheduledExamId") REFERENCES "ScheduledExam"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Remark" ADD CONSTRAINT "Remark_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Remark" ADD CONSTRAINT "Remark_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Every instructor keeps the subject they already have.
INSERT INTO "InstructorSubject" ("instructorId", "subjectId")
SELECT "id", "subjectId" FROM "Instructor";

-- Older attempts only stored the answers, so take their questions from there.
-- This lets old results be reviewed and counted in the progress reports.
UPDATE "ExamAttempt"
SET "questionIds" = ARRAY(SELECT jsonb_object_keys("answers"))
WHERE jsonb_typeof("answers") = 'object';
