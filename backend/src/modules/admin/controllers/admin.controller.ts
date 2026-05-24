import { Request, Response } from "express";
import { TenantModel } from "../../tenants/schemas/tenant.schema";
import { UserModel } from "../../users/schemas/user.schema";
import { asyncHandler } from "../../../shared/utils/asyncHandler";
import { ApiResponse } from "../../../shared/responses/api.response";
import { AppError } from "../../../shared/errors/app.error";

export class AdminController {
  /**
   * Lists all tenants on the platform.
   */
  getAllTenants = asyncHandler(async (req: Request, res: Response) => {
    const tenants = await TenantModel.find().sort({ createdAt: -1 }).lean();
    
    return res.status(200).json(
      new ApiResponse(true, "All tenants fetched", tenants)
    );
  });

  /**
   * Updates a specific tenant's subscription, limits, and status.
   * Exclusive to SUPER_ADMIN.
   */
  updateTenant = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    
    // Security: Fields only a SUPER_ADMIN should touch
    const allowedUpdates = [
      "maxStaff", 
      "expiresAt", 
      "status", 
      "features", 
      "isActive"
    ];
    
    const updates = Object.keys(req.body);
    const isValidOperation = updates.every((update) => allowedUpdates.includes(update));

    if (!isValidOperation) {
      throw new AppError("Invalid administrative updates provided", 400);
    }

    const tenant = await TenantModel.findByIdAndUpdate(
      id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!tenant) {
      throw new AppError("Tenant not found", 404);
    }

    return res.status(200).json(
      new ApiResponse(true, "Tenant updated successfully by Super Admin", tenant)
    );
  });

  /**
   * Lists all staff members for a specific tenant.
   * Exclusive to SUPER_ADMIN.
   */
  getTenantStaff = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const staff = await UserModel.find({ tenantId: id })
      .populate("reportsTo", "name role")
      .lean();

    return res.status(200).json(
      new ApiResponse(true, "Tenant staff fetched", staff)
    );
  });

  /**
   * Fetches platform-wide stats.
   */
  getStats = asyncHandler(async (req: Request, res: Response) => {
    const totalTenants = await TenantModel.countDocuments();
    const totalUsers = await UserModel.countDocuments();
    const activeTenants = await TenantModel.countDocuments({ status: "ACTIVE" });

    return res.status(200).json(
      new ApiResponse(true, "Platform stats fetched", {
        totalTenants,
        totalUsers,
        activeTenants
      })
    );
  });
}

export const adminController = new AdminController();
