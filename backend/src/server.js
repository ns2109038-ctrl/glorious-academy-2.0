import http from "http";
import app from "./app.js";
import { config } from "./config/env.js";
import { prisma } from "./config/db.js";
import { initLiveSocket } from "./socket/liveSocket.js";

const httpServer = http.createServer(app);
initLiveSocket(httpServer);

const server = httpServer.listen(config.port, () => {
  console.log(`===============================================`);
  console.log(`🎓 Glorious Academy API Server Started`);
  console.log(`🚀 URL: http://localhost:${config.port}`);
  console.log(`📡 Socket.IO Live Classroom Ready`);
  console.log(`⏱️  JWT Token Validity: ${config.jwtExpiresIn}`);
  console.log(`📅 Subscription Default: ${config.subscriptionDays} Days`);
  console.log(`===============================================`);
});

// Graceful shutdown
const shutdown = async (signal) => {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    console.log("Database disconnected. Server terminated safely.");
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));