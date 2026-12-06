import { Router } from "express";
import {
  getLiveClasses,
  getLiveStudents,
  createLiveClass,
  deleteLiveClass,
  getLiveComments
} from "../controllers/liveClassController.js";
import { auth } from "../middlewares/auth.js";
import { role } from "../middlewares/role.js";
import { wrap } from "../middlewares/errorHandler.js";

const router = Router();

router.get("/", wrap(getLiveClasses));
router.get("/students", auth, role("TEACHER", "ADMIN"), wrap(getLiveStudents));
router.get("/:id/comments", wrap(getLiveComments));
router.post("/", auth, role("TEACHER", "ADMIN"), wrap(createLiveClass));
router.delete("/:id", auth, role("TEACHER", "ADMIN"), wrap(deleteLiveClass));

export default router;
