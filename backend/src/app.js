import express from "express";
import cors from "cors";
import apiRouter from "./routes/index.js";
import { config } from "./config/env.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { securityHeaders, createRateLimiter } from "./middlewares/security.js";

const app = express();
app.disable("x-powered-by");

const corsOrigin = !config.frontendUrl || config.frontendUrl === "*"
  ? true
  : config.frontendUrl.split(",").map(s => s.trim()).filter(Boolean);

// Security & Core Middlewares
app.use(securityHeaders);
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));
app.use("/api", createRateLimiter({ windowMs: 15 * 60 * 1000, max: 300, keyPrefix: "global" }));

// Mount all API endpoints
app.use("/api", apiRouter);

// 404 Route Handler
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Global Error Handler
app.use(errorHandler);

export default app;
