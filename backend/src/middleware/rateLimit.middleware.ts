import { rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { redis } from "../config/redis.config";
import { AppError } from "../shared/errors/app.error";

/**
 * Global API Rate Limiter
 * - Uses Redis for distributed rate limiting.
 * - Limits each IP to 100 requests per 15 minutes by default.
 */
export const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    // @ts-expect-error - ioredis type mismatch with rate-limit-redis
    sendCommand: (...args: string[]) => redis.call(...args)
  }),
  handler: (req, res, next) => {
    next(new AppError("Too many requests from this IP, please try again after 15 minutes", 429));
  }
});

/**
 * Auth-Specific Rate Limiter
 * - Stricter limits for login and registration to prevent brute-force attacks.
 * - Relaxed in development for testing.
 */
const isDev = process.env.NODE_ENV === "development";

export const authRateLimiter = rateLimit({
  windowMs: isDev ? 1 * 60 * 1000 : 60 * 60 * 1000, // 1 minute in dev, 1 hour in prod
  max: isDev ? 100 : 10, // 100 attempts in dev, 10 in prod
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    // @ts-expect-error - ioredis type mismatch with rate-limit-redis
    sendCommand: (...args: string[]) => redis.call(...args)
  }),
  handler: (req, res, next) => {
    next(new AppError("Too many authentication attempts, please try again after an hour", 429));
  }
});
