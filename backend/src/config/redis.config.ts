import Redis from "ioredis";
import { env } from "./env.config";
import { logger } from "./logger.config";

/**
 * Redis Client Configuration
 */
const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

export const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  }
});

redis.on("connect", () => {
  logger.info("Redis Connected");
});

redis.on("error", (error) => {
  logger.error(error, "Redis Connection Error");
});
