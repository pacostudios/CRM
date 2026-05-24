import pinoHttp from "pino-http";
import { logger } from "../config/logger.config";

export const httpLogger = pinoHttp({
  logger
});