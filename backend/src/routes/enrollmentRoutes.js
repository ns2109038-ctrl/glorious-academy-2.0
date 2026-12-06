import { Router } from "express";
import { enroll, getMyProgress, updateProgress } from "../controllers/enrollmentController.js";
import { auth } from "../middlewares/auth.js";
import { wrap } from "../middlewares/errorHandler.js";

const router = Router();

router.post("/enrollments", auth, wrap(enroll));
router.get("/my/progress", auth, wrap(getMyProgress));
router.post("/progress", auth, wrap(updateProgress));

export default router;
