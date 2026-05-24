import { Request, Response, NextFunction } from "express";
import { AppError } from "../shared/errors/app.error";
import { logger } from "../config/logger.config";

export const errorMiddleware = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  logger.error(err);

  const statusCode =
    err instanceof AppError ? err.statusCode : 500;

  return res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error"
  });
};