import { Router } from "express";
import { getCourses, createCourse, updateCourse, deleteCourse } from "../controllers/courseController.js";
import { auth } from "../middlewares/auth.js";
import { role } from "../middlewares/role.js";
import { wrap } from "../middlewares/errorHandler.js";

const router = Router();

router.get("/", wrap(getCourses));
router.post("/", auth, role("TEACHER", "ADMIN"), wrap(createCourse));
router.patch("/:id", auth, role("TEACHER", "ADMIN"), wrap(updateCourse));
router.delete("/:id", auth, role("TEACHER", "ADMIN"), wrap(deleteCourse));

export default router;
