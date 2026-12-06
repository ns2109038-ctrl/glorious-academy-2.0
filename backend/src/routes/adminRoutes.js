import { Router } from "express";
import { getStats } from "../controllers/adminController.js";
import { auth } from "../middlewares/auth.js";
import { role } from "../middlewares/role.js";
import { wrap } from "../middlewares/errorHandler.js";

const router = Router();

router.get("/stats", auth, role("ADMIN"), wrap(getStats));

export default router;
