import { Request, Response } from "express";
import { authService } from "../services/auth.service";
import { asyncHandler } from "../../../shared/utils/asyncHandler";
import { ApiResponse } from "../../../shared/responses/api.response";
import { redis } from "../../../config/redis.config";
import jwt from "jsonwebtoken";
import { jwtConfig } from "../../../config/jwt.config";

export class AuthController {
  /**
   * Handles tenant and admin registration.
   */
  register = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body);
    
    return res.status(201).json(
      new ApiResponse(true, "Registration successful", result)
    );
  });

  /**
   * Handles user login.
   */
  login = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body);
    
    return res.status(200).json(
      new ApiResponse(true, "Login successful", result)
    );
  });

  /**
   * Logs out user by blacklisting the current token in Redis.
   */
  logout = asyncHandler(async (req: Request, res: Response) => {
    const token = req.headers.authorization?.split(" ")[1];

    if (token) {
      // Decode to get expiry time
      const decoded: any = jwt.decode(token);
      const expiry = decoded?.exp;
      
      if (expiry) {
        const now = Math.floor(Date.now() / 1000);
        const ttl = expiry - now;

        if (ttl > 0) {
          // Store in Redis with TTL so it auto-clears when token would have expired
          await redis.set(`blacklist:${token}`, "true", "EX", ttl);
        }
      }
    }

    return res.status(200).json(
      new ApiResponse(true, "Logged out successfully")
    );
  });
}

export const authController = new AuthController();
