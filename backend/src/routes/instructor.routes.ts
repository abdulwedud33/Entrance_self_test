import { Router } from "express";
import { attachInstructorScope, authenticate, requireInstructor } from "../middleware/auth.middleware";
import * as instructorController from "../controllers/instructor.controller";

const router = Router();

router.use(authenticate, requireInstructor, attachInstructorScope);

router.get("/dashboard", instructorController.getInstructorDashboard);

export default router;
