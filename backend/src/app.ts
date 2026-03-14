import express from "express";
import { env } from "./config/env";
import { errorMiddleware } from "./middleware/error.middleware";
import { requestLogger } from "./middleware/logger.middleware";
import authRoutes from "./modules/auth/auth.routes";
import outletsRoutes from "./modules/outlets/outlets.routes";
import menuRoutes, { outletMenuRouter } from "./modules/menu/menu.routes";
import inventoryRoutes from "./modules/inventory/inventory.routes";
import salesRoutes from "./modules/sales/sales.routes";
import reportsRoutes from "./modules/reports/reports.routes";
import { Router } from "express";
import { authenticate, requireOutlet } from "./middleware/auth.middleware";
import { getMyMenu } from "./modules/outlets/outlet-menu.controller";
import { prisma } from "./config/database";
import { closeRedisClient, initializeRedisConnection } from "./config/redis";
import {
  authRateLimiter,
  corsMiddleware,
  globalRateLimiter,
  helmetMiddleware,
} from "./middleware/security.middleware";

const app = express();

app.set("trust proxy", env.TRUST_PROXY);
app.disable("x-powered-by");

app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(express.json({ limit: `${env.MAX_JSON_BODY_KB}kb` }));
app.use(
  express.urlencoded({ extended: true, limit: `${env.MAX_JSON_BODY_KB}kb` }),
);
app.use(globalRateLimiter);
app.use(requestLogger);

if (env.REDIS_ENABLED) {
  void initializeRedisConnection();
}

// Health check
app.get("/health", (_req, res) => res.json({ status: "ok" }));

// Public routes
app.use("/api/auth", authRateLimiter, authRoutes);

// HQ routes
app.use("/api/hq/outlets", outletsRoutes);
app.use("/api/hq/menu", menuRoutes);
app.use("/api/hq/outlets/:outletId/menu", outletMenuRouter);
app.use("/api/hq/reports", reportsRoutes);

// Outlet routes
const outletMenuViewRouter = Router();
outletMenuViewRouter.get("/", authenticate, requireOutlet, getMyMenu);
app.use("/api/outlet/menu", outletMenuViewRouter);
app.use("/api/outlet/inventory", inventoryRoutes);
app.use("/api/outlet/sales", salesRoutes);

// Error handler
app.use(errorMiddleware);

const server = app.listen(env.PORT, () => {
  console.log(`Server running on port ${env.PORT} [${env.NODE_ENV}]`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await Promise.all([prisma.$disconnect(), closeRedisClient()]);
    process.exit(0);
  });
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});
process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

export default app;
