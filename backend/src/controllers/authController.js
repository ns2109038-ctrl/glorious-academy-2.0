import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../config/db.js";
import { config } from "../config/env.js";
import { signToken } from "../utils/jwt.js";
import { sendPasswordResetOtpEmail } from "../services/mailService.js";
import {
  checkLoginLockout,
  recordFailedLogin,
  clearLoginFailures,
  isValidEmail,
  validateStrongPassword,
  hashOtp,
  timingSafeEqualHex
} from "../middlewares/security.js";

// Server-side password reset OTP store: email -> { otpHash, expiresAt, attempts }
const passwordResetStore = new Map();
const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

/**
 * Register a new student account with strong validation.
 */
export async function register(req, res) {
  const { name, email, password, recoveryPin, className, board } = req.body;
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanPin = typeof recoveryPin === "string" ? recoveryPin.trim() : "";

  if (!cleanName || !cleanEmail || !password) {
    return res.status(400).json({ message: "Name, email and password are required" });
  }
  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({ message: "Please enter a valid email address" });
  }

  const pwdError = validateStrongPassword(password);
  if (pwdError) {
    return res.status(400).json({ message: pwdError });
  }

  if (cleanPin && !/^\d{4,6}$/.test(cleanPin)) {
    return res.status(400).json({ message: "Security Recovery PIN must be 4 to 6 digits." });
  }

  const exists = await prisma.user.findFirst({
    where: { email: { equals: cleanEmail, mode: "insensitive" } }
  });
  if (exists) {
    return res.status(409).json({ message: "An account with this email is already registered. Please login or use Forgot Password." });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const recoveryPinHash = cleanPin ? await bcrypt.hash(cleanPin, 12) : null;
  const user = await prisma.user.create({
    data: {
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      recoveryPinHash,
      role: "STUDENT", // Always force STUDENT role on public signup
      className: className || "Class 12",
      board: board || null
    }
  });

  res.status(201).json({
    token: signToken(user),
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      className: user.className,
      board: user.board,
      hasRecoveryPin: Boolean(user.recoveryPinHash)
    }
  });
}

/**
 * Login an existing user account with brute-force lockout protection.
 */
export async function login(req, res) {
  const { email, password } = req.body;
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!cleanEmail || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const lockStatus = checkLoginLockout(cleanEmail);
  if (lockStatus.locked) {
    return res.status(429).json({ message: lockStatus.message });
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: cleanEmail, mode: "insensitive" } }
  });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    const failure = recordFailedLogin(cleanEmail);
    const remaining = Math.max(0, 5 - failure.count);
    return res.status(401).json({
      message: remaining > 0
        ? `Invalid email or password (${remaining} attempt(s) remaining before temporary lock)`
        : "Too many failed attempts. Account locked for 5 minutes. Use Forgot Password if needed."
    });
  }

  clearLoginFailures(cleanEmail);

  res.json({
    token: signToken(user),
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      className: user.className,
      board: user.board,
      hasRecoveryPin: Boolean(user.recoveryPinHash)
    }
  });
}

/**
 * Request a 6-digit password reset OTP for an email account.
 */
export async function forgotPassword(req, res) {
  const cleanEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({ message: "Please enter a valid email address" });
  }

  const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  const user = await prisma.user.findFirst({
    where: { email: { equals: cleanEmail, mode: "insensitive" } },
    select: { id: true, name: true, email: true }
  });

  if (user) {
    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashOtp(otp, config.jwtSecret);
    passwordResetStore.set(cleanEmail, {
      otpHash,
      expiresAt: Date.now() + OTP_TTL_MS,
      attempts: 0
    });

    try {
      await sendPasswordResetOtpEmail({ to: user.email, name: user.name, otp });
    } catch (err) {
      console.error("Failed to dispatch reset email:", err?.message);
    }
  }

  if (!smtpConfigured) {
    return res.json({
      smtpConfigured: false,
      message: "Verification code generated (valid 10 min). Use your Security Recovery PIN for instant reset, or enter the 6-digit code shared by Academy Admin."
    });
  }

  // Always return a neutral message to prevent email enumeration
  res.json({
    smtpConfigured: true,
    message: "If an account exists with this email, a 6-digit verification code has been sent (valid for 10 minutes)."
  });
}

/**
 * Verify OTP and set a new password.
 */
export async function resetPassword(req, res) {
  const cleanEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const otp = typeof req.body?.otp === "string" ? req.body.otp.trim() : "";
  const newPassword = req.body?.newPassword;

  if (!isValidEmail(cleanEmail) || !/^\d{6}$/.test(otp) || !newPassword) {
    return res.status(400).json({ message: "Valid email, 6-digit verification code, and new password are required" });
  }

  const pwdError = validateStrongPassword(newPassword);
  if (pwdError) {
    return res.status(400).json({ message: pwdError });
  }

  const entry = passwordResetStore.get(cleanEmail);
  if (!entry) {
    return res.status(400).json({ message: "Invalid or expired verification code. Please request a new code." });
  }

  if (Date.now() > entry.expiresAt) {
    passwordResetStore.delete(cleanEmail);
    return res.status(400).json({ message: "Verification code expired. Please request a new code." });
  }

  const candidateHash = hashOtp(otp, config.jwtSecret);
  if (!timingSafeEqualHex(candidateHash, entry.otpHash)) {
    entry.attempts += 1;
    if (entry.attempts >= MAX_OTP_ATTEMPTS) {
      passwordResetStore.delete(cleanEmail);
      return res.status(429).json({ message: "Too many invalid attempts. Please request a new verification code." });
    }
    return res.status(400).json({ message: `Incorrect verification code (${MAX_OTP_ATTEMPTS - entry.attempts} attempt(s) left).` });
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: cleanEmail, mode: "insensitive" } }
  });
  if (!user) {
    passwordResetStore.delete(cleanEmail);
    return res.status(400).json({ message: "Unable to reset password for this account." });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash }
  });

  passwordResetStore.delete(cleanEmail);
  clearLoginFailures(cleanEmail);

  res.json({ message: "Password reset successfully! You can now sign in with your new password." });
}

/**
 * Authenticated password change for logged-in users.
 */
export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: "Current password and new password are required" });
  }

  const pwdError = validateStrongPassword(newPassword);
  if (pwdError) {
    return res.status(400).json({ message: pwdError });
  }

  const user = await prisma.user.findUnique({ where: { id: req.auth.id } });
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    return res.status(401).json({ message: "Current password is incorrect" });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash }
  });

  res.json({ message: "Password updated successfully." });
}

/**
 * Verify Security Recovery PIN and reset password (works without SMTP).
 */
export async function resetWithPin(req, res) {
  const cleanEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const cleanPin = typeof req.body?.recoveryPin === "string" ? req.body.recoveryPin.trim() : "";
  const newPassword = req.body?.newPassword;

  if (!isValidEmail(cleanEmail) || !/^\d{4,6}$/.test(cleanPin) || !newPassword) {
    return res.status(400).json({ message: "Valid email, 4-6 digit Security Recovery PIN, and new password are required" });
  }

  const lockStatus = checkLoginLockout(`pin:${cleanEmail}`);
  if (lockStatus.locked) {
    return res.status(429).json({ message: lockStatus.message });
  }

  const pwdError = validateStrongPassword(newPassword);
  if (pwdError) {
    return res.status(400).json({ message: pwdError });
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: cleanEmail, mode: "insensitive" } }
  });
  if (!user || !user.recoveryPinHash) {
    recordFailedLogin(`pin:${cleanEmail}`);
    return res.status(400).json({ message: "No Security Recovery PIN is set for this email. Use Email/Admin OTP or ask Admin to reset." });
  }

  const pinMatches = await bcrypt.compare(cleanPin, user.recoveryPinHash);
  if (!pinMatches) {
    const failure = recordFailedLogin(`pin:${cleanEmail}`);
    const remaining = Math.max(0, 5 - failure.count);
    return res.status(401).json({
      message: remaining > 0
        ? `Incorrect Security Recovery PIN (${remaining} attempt(s) remaining).`
        : "Too many incorrect PIN attempts. Locked for 5 minutes."
    });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash }
  });

  clearLoginFailures(`pin:${cleanEmail}`);
  clearLoginFailures(cleanEmail);

  res.json({ message: "Password reset successfully with Security PIN! Please login." });
}

/**
 * Logged-in user sets or updates their Security Recovery PIN.
 */
export async function setRecoveryPin(req, res) {
  const { currentPassword, recoveryPin } = req.body;
  const cleanPin = typeof recoveryPin === "string" ? recoveryPin.trim() : "";

  if (!currentPassword || !/^\d{4,6}$/.test(cleanPin)) {
    return res.status(400).json({ message: "Current password and a 4-6 digit Recovery PIN are required" });
  }

  const user = await prisma.user.findUnique({ where: { id: req.auth.id } });
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    return res.status(401).json({ message: "Current password is incorrect" });
  }

  const recoveryPinHash = await bcrypt.hash(cleanPin, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { recoveryPinHash }
  });

  res.json({ message: "Security Recovery PIN saved! You can use it anytime if you forget your password.", hasRecoveryPin: true });
}

/**
 * Admin-only helper to generate a 6-digit one-time reset code for a student.
 */
export async function adminGenerateOtp(req, res) {
  const cleanEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({ message: "Valid user email is required" });
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: cleanEmail, mode: "insensitive" } },
    select: { id: true, name: true, email: true }
  });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashOtp(otp, config.jwtSecret);
  passwordResetStore.set(cleanEmail, {
    otpHash,
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0
  });

  res.json({
    email: user.email,
    name: user.name,
    otp,
    expiresInMinutes: 10,
    message: `One-time 6-digit code generated for ${user.email}`
  });
}

/**
 * Admin-only password reset helper for student support.
 */
export async function adminResetPassword(req, res) {
  const cleanEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const newPassword = req.body?.newPassword;

  if (!isValidEmail(cleanEmail) || !newPassword) {
    return res.status(400).json({ message: "Valid user email and new password are required" });
  }

  const pwdError = validateStrongPassword(newPassword);
  if (pwdError) {
    return res.status(400).json({ message: pwdError });
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: cleanEmail, mode: "insensitive" } }
  });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash }
  });
  clearLoginFailures(cleanEmail);

  res.json({ message: `Password reset completed for ${user.email}.` });
}

/**
 * Get currently authenticated user details.
 */
export async function getMe(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: req.auth.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      className: true,
      board: true,
      photoUrl: true
    }
  });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  res.json(user);
}
