import { Router } from "express";
import { attachInstructorScope, authenticate, requireAdminOrInstructor } from "../middleware/auth.middleware";
import * as staffController from "../controllers/staff.controller";

/** Pages shared by administrators and instructors. Instructors only see their own subjects. */
const router = Router();

router.use(authenticate, requireAdminOrInstructor, attachInstructorScope);

router.get("/filters", staffController.getFilters);
router.get("/results", staffController.getResults);
router.get("/results/export", staffController.exportResults);
router.get("/attempts/:id", staffController.getAttempt);
router.get("/students", staffController.getStudentList);
router.get("/students/:id", staffController.getStudentPerformance);
router.post("/students/:id/remarks", staffController.addRemark);
router.delete("/remarks/:id", staffController.deleteRemark);
router.get("/reports", staffController.getReports);

export default router;
