import { Router } from "express";
import authRoutes from "./authRoutes.js";
import courseRoutes from "./courseRoutes.js";
import enrollmentRoutes from "./enrollmentRoutes.js";
import liveClassRoutes from "./liveClassRoutes.js";
import notificationRoutes from "./notificationRoutes.js";
import paymentRoutes from "./paymentRoutes.js";
import aiRoutes from "./aiRoutes.js";
import adminRoutes from "./adminRoutes.js";
import { getMe } from "../controllers/authController.js";
import { auth } from "../middlewares/auth.js";
import { wrap } from "../middlewares/errorHandler.js";

const apiRouter = Router();

// Health check
apiRouter.get("/health", (req, res) => {
  res.json({ ok: true, service: "Glorious Academy API", timestamp: new Date().toISOString() });
});

// User profile root route
apiRouter.get("/me", auth, wrap(getMe));

// Module routes
apiRouter.use("/auth", authRoutes);
apiRouter.use("/courses", courseRoutes);
apiRouter.use("/", enrollmentRoutes); // /enrollments, /my/progress, /progress
apiRouter.use("/live", liveClassRoutes);
apiRouter.use("/notifications", notificationRoutes);
apiRouter.use("/payments", paymentRoutes);
apiRouter.use("/ai", aiRoutes);
apiRouter.use("/admin", adminRoutes);

export default apiRouter;
