import { Router } from "express";
import { authenticate, requireStudent } from "../middleware/auth.middleware";
import * as examController from "../controllers/exam.controller";

const router = Router();

router.use(authenticate, requireStudent);

router.get("/subjects", examController.getSubjectsByStream);
router.get("/setup/:subjectId", examController.getExamSetup);
router.post("/start", examController.startExam);
router.post("/scheduled/:id/start", examController.startScheduledExam);
router.get("/attempt/:id/session", examController.getSession);
router.put("/attempt/:id/answer", examController.saveAnswer);
router.post("/attempt/:id/submit", examController.submitExam);
router.get("/attempt/:id", examController.getAttemptResult);
router.delete("/attempt/:id", examController.discardPractice);

export default router;
