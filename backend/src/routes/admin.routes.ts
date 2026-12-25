import express, { Router } from "express";
import { authenticate, requireAdmin, requireAdminOrInstructor, attachInstructorScope } from "../middleware/auth.middleware";
import * as adminController from "../controllers/admin.controller";
import * as accountController from "../controllers/account.controller";
import * as questionController from "../controllers/question.controller";
import * as examController from "../controllers/scheduled-exam.controller";
import * as staffController from "../controllers/staff.controller";
import * as systemController from "../controllers/system.controller";

const router = Router();

router.use(authenticate);

const csvBody = express.text({ type: "text/csv", limit: "2mb" });
const imageBody = express.raw({ type: "image/*", limit: "1.5mb" });

// Students
router.get("/students", requireAdmin, accountController.getStudents);
router.post("/students/import", requireAdmin, csvBody, accountController.importStudents);
router.get("/students/:id", requireAdmin, accountController.getStudentDetail);
router.post("/students", requireAdmin, accountController.createStudent);
router.put("/students/:id", requireAdmin, accountController.updateStudent);
router.delete("/students/:id", requireAdmin, accountController.deleteStudent);

// Instructors
router.get("/instructors", requireAdmin, accountController.getInstructors);
router.post("/instructors", requireAdmin, accountController.createInstructor);
router.put("/instructors/:id", requireAdmin, accountController.updateInstructor);
router.delete("/instructors/:id", requireAdmin, accountController.deleteInstructor);

// Administrators and account tools
router.get("/admins", requireAdmin, accountController.getAdmins);
router.post("/admins", requireAdmin, accountController.createAdmin);
router.patch("/users/:userId/status", requireAdmin, accountController.setAccountActive);
router.post("/users/:userId/reset-password", requireAdmin, accountController.resetPassword);

// Subjects
router.get("/subjects", requireAdmin, adminController.getSubjects);
router.post("/subjects", requireAdmin, adminController.createSubject);
router.put("/subjects/:id", requireAdmin, adminController.renameSubject);
router.delete("/subjects/:id", requireAdmin, adminController.deleteSubject);

// Questions
const questionAccess = [requireAdminOrInstructor, attachInstructorScope];
router.get("/questions", questionAccess, questionController.getQuestions);
router.post("/questions", questionAccess, questionController.createQuestion);
router.post("/questions/import", questionAccess, csvBody, questionController.importQuestions);
router.post("/questions/images", questionAccess, imageBody, questionController.uploadImage);
router.put("/questions/:id", questionAccess, questionController.updateQuestion);
router.patch("/questions/:id/status", questionAccess, questionController.setQuestionActive);
router.delete("/questions/:id", questionAccess, questionController.deleteQuestion);

// Scheduled exams
router.get("/exams", requireAdmin, examController.listExams);
router.post("/exams", requireAdmin, examController.createExam);
router.put("/exams/:id", requireAdmin, examController.updateExam);
router.delete("/exams/:id", requireAdmin, examController.deleteExam);

// Events
router.get("/events", requireAdmin, adminController.getEvents);
router.post("/events", requireAdmin, adminController.createEvent);
router.delete("/events/:id", requireAdmin, adminController.deleteEvent);

// Exam Config
router.get("/exam-config", requireAdmin, adminController.getExamConfig);
router.put("/exam-config", requireAdmin, adminController.updateExamConfig);

// Comments
router.get("/comments", requireAdmin, adminController.getAllComments);
router.delete("/comments/:id", requireAdmin, adminController.deleteComment);

// Stats and system
router.get("/dashboard", requireAdmin, staffController.getAdminDashboard);
router.get("/dashboard-stats", requireAdmin, adminController.getDashboardStats);
router.get("/system-check", requireAdmin, systemController.getSystemCheck);
router.get("/data-export", requireAdmin, systemController.exportData);

export default router;
