import { Request, Response, NextFunction } from "express";
import { AppError } from "../shared/errors/app.error";

/**
 * Role Restriction Middleware
 * - Restricts access to specific roles.
 * @param {...string} roles - Allowed roles (e.g., "TENANT_ADMIN", "AGENT").
 */
export const restrictTo = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new AppError("You do not have permission to perform this action", 403)
      );
    }
    next();
  };
};
