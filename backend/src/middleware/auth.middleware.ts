import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { jwtConfig } from "../config/jwt.config";
import { AppError } from "../shared/errors/app.error";
import { asyncHandler } from "../shared/utils/asyncHandler";
import { TenantModel } from "../modules/tenants/schemas/tenant.schema";
import { UserModel } from "../modules/users/schemas/user.schema";
import { redis } from "../config/redis.config";

// Extend Express Request type to include user details
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: string;
        tenantId: string;
      };
    }
  }
}

/**
 * Auth Middleware
 * - Verifies the JWT from the Authorization header.
 * - Populates req.user with the decoded payload.
 * - Enforces Token Blacklisting (Logout).
 * - Enforces User Activity (isActive).
 * - Enforces Tenant lifecycle (Status & Expiry).
 */
export const protect = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  let token: string | undefined;

  // 1. Check for token in headers
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    throw new AppError("You are not logged in. Please log in to get access.", 401);
  }

  // 2. Check if token is blacklisted (Logout)
  const isBlacklisted = await redis.get(`blacklist:${token}`);
  if (isBlacklisted) {
    throw new AppError("Token is no longer valid. Please log in again.", 401);
  }

  // 3. Verify token
  try {
    const decoded = jwt.verify(token, jwtConfig.secret) as any;

    // 4. Attach user to request
    req.user = {
      id: decoded.id,
      role: decoded.role,
      tenantId: decoded.tenantId
    };

    if (!req.user || !req.user.tenantId) {
      throw new AppError("Authentication failed: invalid user context", 401);
    }

    // 5. Verify User is still active
    const user = await UserModel.findById(req.user.id).select("isActive");
    if (!user || !user.isActive) {
      throw new AppError("Your account has been deactivated. Please contact your administrator.", 401);
    }

    // 6. Skip lifecycle checks for Super Admins
    if (req.user.role === "SUPER_ADMIN") {
      return next();
    }

    // 7. Allow subscription-status check even if expired
    if (req.path.includes("/subscription-status")) {
      return next();
    }

    // 8. Enforce Tenant Lifecycle (Status & Expiry)
    const tenant = await TenantModel.findById(req.user.tenantId).select("status expiresAt");
    
    if (!tenant) {
      throw new AppError("Associated tenant not found", 404);
    }

    // Check for Manual Suspension
    if (tenant.status === "SUSPENDED") {
      throw new AppError("Your account has been suspended. Please contact support.", 403);
    }

    // Check for Expiry
    const now = new Date();
    if (tenant.expiresAt && now > tenant.expiresAt) {
      if (tenant.status !== "EXPIRED") {
        await TenantModel.findByIdAndUpdate(req.user.tenantId, { status: "EXPIRED" });
      }
      throw new AppError("Your subscription has expired. Please renew to continue.", 403);
    }

    if (tenant.status === "EXPIRED") {
      throw new AppError("Your subscription has expired. Please renew to continue.", 403);
    }

    next();
  } catch (error: any) {
    if (error instanceof AppError) throw error;
    throw new AppError("Invalid or expired token. Please log in again.", 401);
  }
});
