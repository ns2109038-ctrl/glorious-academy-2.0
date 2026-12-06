import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: process.env.PORT || 5000,
  jwtSecret: process.env.JWT_SECRET || "dev-secret",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "365d", // Set to 1 year so user sessions do NOT expire abruptly!
  subscriptionDays: Number(process.env.SUBSCRIPTION_DURATION_DAYS) || 365, // 1 year default subscription
  databaseUrl: process.env.DATABASE_URL || "postgresql://postgres:123456@localhost:5432/glorious_academy?schema=public",
  frontendUrl: process.env.FRONTEND_URL || "*",
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || "",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || "",
  aiApiUrl: process.env.AI_API_URL || "",
  aiApiKey: process.env.AI_API_KEY || process.env.GEMINI_API_KEY || ""
};
