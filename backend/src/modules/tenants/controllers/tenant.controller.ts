import { Request, Response } from "express";
import { TenantModel } from "../schemas/tenant.schema";
import { asyncHandler } from "../../../shared/utils/asyncHandler";
import { ApiResponse } from "../../../shared/responses/api.response";
import { AppError } from "../../../shared/errors/app.error";

export class TenantController {
  /**
   * Fetches the current tenant's profile.
   */
  getMe = asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.user?.tenantId;
    
    const tenant = await TenantModel.findById(tenantId).lean();
    if (!tenant) {
      throw new AppError("Tenant not found", 404);
    }

    return res.status(200).json(
      new ApiResponse(true, "Tenant profile fetched", tenant)
    );
  });

  /**
   * Updates the current tenant's profile (Branding, WhatsApp, etc.).
   */
  updateMe = asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.user?.tenantId;
    
    // Security: Only allow specific fields to be updated via this endpoint
    const allowedUpdates = ["companyName", "phone", "branding", "whatsapp"];
    const updates = Object.keys(req.body);
    const isValidOperation = updates.every((update) => allowedUpdates.includes(update));

    if (!isValidOperation) {
      throw new AppError("Invalid updates provided", 400);
    }

    const tenant = await TenantModel.findByIdAndUpdate(
      tenantId,
      req.body,
      { new: true, runValidators: true }
    );

    if (!tenant) {
      throw new AppError("Tenant not found", 404);
    }

    return res.status(200).json(
      new ApiResponse(true, "Tenant profile updated", tenant)
    );
  });

  /**
   * Returns a detailed subscription status for the tenant.
   * Includes expiry countdown and feature access flags.
   */
  getSubscriptionStatus = asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.user?.tenantId;
    
    const tenant = await TenantModel.findById(tenantId)
      .select("status expiresAt maxStaff currentStaffCount features")
      .lean();

    if (!tenant) {
      throw new AppError("Tenant not found", 404);
    }

    // Calculate days remaining
    let daysRemaining = 0;
    if (tenant.expiresAt) {
      const diffTime = new Date(tenant.expiresAt).getTime() - new Date().getTime();
      daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    return res.status(200).json(
      new ApiResponse(true, "Subscription status fetched", {
        ...tenant,
        daysRemaining: daysRemaining > 0 ? daysRemaining : 0,
        isExpired: tenant.status === "EXPIRED" || (tenant.expiresAt && new Date() > new Date(tenant.expiresAt))
      })
    );
  });
}

export const tenantController = new TenantController();
