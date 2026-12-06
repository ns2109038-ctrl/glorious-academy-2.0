import { verifyToken } from "../utils/jwt.js";

/**
 * Authentication middleware to verify incoming Bearer JWT tokens.
 */
export function auth(req, res, next) {
  try {
    const header = req.headers.authorization;
    const token = header?.replace("Bearer ", "").trim();
    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }
    req.auth = verifyToken(token);
    next();
  } catch (err) {
    return res.status(401).json({
      message: "Invalid or expired token",
      error: err.name === "TokenExpiredError" ? "Token has expired, please log in again" : "Invalid token"
    });
  }
}
