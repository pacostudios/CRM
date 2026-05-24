import pino from "pino";

/**
 * Logger Configuration
 * - Development: Pretty-printed logs for readability.
 * - Production/Docker: JSON logs for performance and log management compatibility.
 */
const isProduction = process.env.NODE_ENV === "production";

/**
 * Logger Configuration
 * - Development: Pretty-printed logs for readability (requires pino-pretty).
 * - Production/Docker: JSON logs for performance and log management compatibility.
 */
export const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  transport: isProduction || process.env.NODE_ENV === "test"
    ? undefined
    : {
        target: "pino-pretty",
        options: {
          colorize: true,
          translateTime: "HH:MM:ss Z",
          ignore: "pid,hostname"
        }
      }
});
