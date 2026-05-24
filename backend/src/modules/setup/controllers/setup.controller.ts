import { Request, Response } from "express";
import { UserModel } from "../../users/schemas/user.schema";
import { TenantModel } from "../../tenants/schemas/tenant.schema";
import { asyncHandler } from "../../../shared/utils/asyncHandler";
import { ApiResponse } from "../../../shared/responses/api.response";
import { AppError } from "../../../shared/errors/app.error";
import { hashPassword } from "../../../shared/utils/password";
import { env } from "../../../config/env.config";
import mongoose from "mongoose";

export class SetupController {
  /**
   * Initializes the first SUPER_ADMIN for the platform.
   * This is a hidden, one-time use endpoint.
   */
  initSuperAdmin = asyncHandler(async (req: Request, res: Response) => {
    const { name, email, password, setupSecret } = req.body;

    // 1. Verify Setup Secret (from body or header)
    const providedSecret = setupSecret || req.headers["x-setup-secret"];
    if (providedSecret !== env.SETUP_SECRET) {
      throw new AppError("Invalid setup secret", 401);
    }

    // 2. Prevent multiple Super Admins if already initialized
    const existingSuperAdmin = await UserModel.findOne({ role: "SUPER_ADMIN" });
    if (existingSuperAdmin) {
      throw new AppError("Platform is already initialized", 400);
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // 3. Create a system-level "Platform" tenant
      const [platformTenant] = await TenantModel.create([
        {
          companyName: "Platform Administration",
          slug: "platform-admin",
          email: email,
          status: "ACTIVE",
          maxStaff: 999, // Super Admin tenant has no limit
          isActive: true
        }
      ], { session });

      // 4. Create the Super Admin user
      const hashedPassword = await hashPassword(password);
      const [superAdmin] = await UserModel.create([
        {
          name,
          email,
          password: hashedPassword,
          role: "SUPER_ADMIN",
          tenantId: platformTenant._id
        }
      ], { session });

      await session.commitTransaction();

      return res.status(201).json(
        new ApiResponse(true, "Platform initialized successfully. Super Admin created.", {
          id: superAdmin._id,
          email: superAdmin.email,
          tenantId: platformTenant._id
        })
      );
    } catch (error: any) {
      await session.abortTransaction();
      throw new AppError(`Setup failed: ${error.message}`, 500);
    } finally {
      session.endSession();
    }
  });
}

export const setupController = new SetupController();
