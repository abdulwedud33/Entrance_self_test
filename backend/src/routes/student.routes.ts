import { Router } from "express";
import { authenticate, requireStudent } from "../middleware/auth.middleware";
import * as studentController from "../controllers/student.controller";

const router = Router();
router.use(authenticate, requireStudent);

router.get("/dashboard", studentController.getDashboard);
router.get("/home", studentController.getHome);
router.get("/progress", studentController.getProgress);
router.get("/results", studentController.getMyResults);
router.get("/events", studentController.getEvents);
router.post("/feedback", studentController.submitFeedback);

export default router;
