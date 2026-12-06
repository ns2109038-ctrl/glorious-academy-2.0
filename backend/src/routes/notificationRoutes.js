import { Router } from "express";
import { getNotifications } from "../controllers/notificationController.js";
import { auth } from "../middlewares/auth.js";
import { wrap } from "../middlewares/errorHandler.js";

const router = Router();

router.get("/", auth, wrap(getNotifications));

export default router;
