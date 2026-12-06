import crypto from "crypto";

/**
 * Set baseline HTTP security headers on every response.
 */
export function securityHeaders(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Permissions-Policy", "geolocation=(), payment=()");
  next();
}

/**
 * In-memory sliding-window rate limiter per IP (and optional email/identifier).
 */
export function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 30, keyPrefix = "api", keyByEmail = false, message = "Too many requests. Please try again later." } = {}) {
  const hits = new Map();

  // Periodic cleanup to avoid unbounded growth
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, timestamps] of hits.entries()) {
      const fresh = timestamps.filter(ts => now - ts < windowMs);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
  }, Math.min(windowMs, 5 * 60 * 1000));
  cleanupTimer.unref?.();

  return (req, res, next) => {
    const ip = req.ip || req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown";
    const emailPart = keyByEmail && req.body?.email ? `:${String(req.body.email).trim().toLowerCase()}` : "";
    const key = `${keyPrefix}:${ip}${emailPart}`;

    const now = Date.now();
    const recent = (hits.get(key) || []).filter(ts => now - ts < windowMs);
    if (recent.length >= max) {
      const retryAfterSec = Math.ceil((windowMs - (now - recent[0])) / 1000);
      res.setHeader("Retry-After", String(Math.max(1, retryAfterSec)));
      return res.status(429).json({ message });
    }

    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

// Brute-force login lockout store (email -> { count, lockedUntil })
const loginFailures = new Map();
const MAX_LOGIN_FAILURES = 5;
const LOCKOUT_MS = 5 * 60 * 1000;

export function checkLoginLockout(email) {
  const key = String(email || "").trim().toLowerCase();
  const entry = loginFailures.get(key);
  if (!entry) return { locked: false };
  if (entry.lockedUntil && Date.now() < entry.lockedUntil) {
    const minsLeft = Math.ceil((entry.lockedUntil - Date.now()) / 60000);
    return {
      locked: true,
      message: `Account temporarily locked due to multiple failed login attempts. Try again in ${minsLeft} minute(s) or use Forgot Password.`
    };
  }
  if (entry.lockedUntil && Date.now() >= entry.lockedUntil) {
    loginFailures.delete(key);
  }
  return { locked: false };
}

export function recordFailedLogin(email) {
  const key = String(email || "").trim().toLowerCase();
  const entry = loginFailures.get(key) || { count: 0, lockedUntil: 0 };
  entry.count += 1;
  if (entry.count >= MAX_LOGIN_FAILURES) {
    entry.lockedUntil = Date.now() + LOCKOUT_MS;
  }
  loginFailures.set(key, entry);
  return entry;
}

export function clearLoginFailures(email) {
  const key = String(email || "").trim().toLowerCase();
  loginFailures.delete(key);
}

export function isValidEmail(email) {
  if (typeof email !== "string") return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function validateStrongPassword(password) {
  if (typeof password !== "string" || password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (password.length > 128) {
    return "Password must be 128 characters or fewer.";
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return "Password must include at least one letter and one number or special character.";
  }
  return null;
}

export function hashOtp(otp, secret) {
  return crypto.createHmac("sha256", String(secret)).update(String(otp)).digest("hex");
}

export function timingSafeEqualHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}
