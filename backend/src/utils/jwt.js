import jwt from "jsonwebtoken";
import { config } from "../config/env.js";

/**
 * Generate a JWT token for an authenticated user.
 * By default, validity is set to 365 days (1 year) to prevent unexpected session expiry.
 */
export const signToken = (user, expiresIn = config.jwtExpiresIn) => {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      email: user.email
    },
    config.jwtSecret,
    { expiresIn }
  );
};

export const verifyToken = (token) => {
  return jwt.verify(token, config.jwtSecret);
};
