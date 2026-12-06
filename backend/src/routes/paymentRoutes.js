import { Router } from "express";
import {
  createOrder,
  getSettings,
  updateSettings,
  getHistory,
  confirmPayment
} from "../controllers/paymentController.js";
import { auth } from "../middlewares/auth.js";
import { role } from "../middlewares/role.js";
import { wrap } from "../middlewares/errorHandler.js";

const router = Router();

router.post("/order", auth, wrap(createOrder));
router.get("/settings", wrap(getSettings));
router.post("/settings", auth, role("ADMIN"), wrap(updateSettings));
router.get("/history", auth, wrap(getHistory));
router.post("/confirm", auth, wrap(confirmPayment));

export default router;
