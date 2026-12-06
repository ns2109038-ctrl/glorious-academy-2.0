import { Router } from "express";
import { chatDoubt } from "../controllers/aiController.js";
import { auth } from "../middlewares/auth.js";
import { wrap } from "../middlewares/errorHandler.js";

const router = Router();

router.post("/chat", auth, wrap(chatDoubt));

export default router;
