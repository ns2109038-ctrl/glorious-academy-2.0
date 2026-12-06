import { Router } from "express";
import {
  register,
  login,
  forgotPassword,
  resetPassword,
  resetWithPin,
  setRecoveryPin,
  changePassword,
  adminResetPassword,
  adminGenerateOtp,
  getMe
} from "../controllers/authController.js";
import { auth } from "../middlewares/auth.js";
import { role } from "../middlewares/role.js";
import { wrap } from "../middlewares/errorHandler.js";
import { createRateLimiter } from "../middlewares/security.js";

const router = Router();

const authStrictLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyPrefix: "auth",
  keyByEmail: true,
  message: "Too many authentication attempts. Please wait 15 minutes before trying again."
});

const otpLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 6,
  keyPrefix: "otp",
  keyByEmail: true,
  message: "Too many password reset requests. Please wait 15 minutes before trying again."
});

router.post("/register", authStrictLimiter, wrap(register));
router.post("/login", authStrictLimiter, wrap(login));
router.post("/forgot-password", otpLimiter, wrap(forgotPassword));
router.post("/reset-password", otpLimiter, wrap(resetPassword));
router.post("/reset-with-pin", otpLimiter, wrap(resetWithPin));
router.post("/recovery-pin", auth, authStrictLimiter, wrap(setRecoveryPin));
router.post("/change-password", auth, authStrictLimiter, wrap(changePassword));
router.post("/admin-reset-password", auth, role("ADMIN"), wrap(adminResetPassword));
router.post("/admin-generate-otp", auth, role("ADMIN"), wrap(adminGenerateOtp));
router.get("/me", auth, wrap(getMe));

export default router;
