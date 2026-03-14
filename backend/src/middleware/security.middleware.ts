import cors, { CorsOptions } from "cors";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { env } from "../config/env";
import { AppError } from "./error.middleware";

const allowedOrigins = new Set(env.CORS_ORIGINS);

const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (!origin && env.CORS_ALLOW_NO_ORIGIN) {
      callback(null, true);
      return;
    }

    if (allowedOrigins.size === 0) {
      if (env.NODE_ENV !== "production") {
        callback(null, true);
        return;
      }

      callback(new AppError(403, "CORS blocked: origin not allowed"));
      return;
    }

    if (origin && allowedOrigins.has(origin)) {
      callback(null, true);
      return;
    }

    callback(new AppError(403, "CORS blocked: origin not allowed"));
  },
  credentials: env.CORS_CREDENTIALS,
  optionsSuccessStatus: 204,
};

export const corsMiddleware = cors(corsOptions);

export const helmetMiddleware = helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
});

export const globalRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests, please try again later.",
  },
});

export const authRateLimiter = rateLimit({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts, please try again later.",
  },
});
