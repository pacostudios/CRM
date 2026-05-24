import { Request, Response, NextFunction } from "express";
import { AppError } from "../shared/errors/app.error";
import { TenantModel } from "../modules/tenants/schemas/tenant.schema";
import { UserModel } from "../modules/users/schemas/user.schema";

/**
 * Module Access Middleware
 * - Tier 1: Checks if the Tenant has the module enabled (Subscription Level).
 * - Tier 2: Checks if the User has the module in their accessible list (Permission Level).
 * 
 * @param {string} moduleName - The name of the module (e.g., "WHATSAPP", "ANALYTICS")
 */
export const requireModule = (moduleName: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userContext = req.user;
      if (!userContext) {
        return next(new AppError("User context not found", 401));
      }

      // Skip checks for Super Admin (they have access to everything)
      if (userContext.role === "SUPER_ADMIN") {
        return next();
      }

      // 1. Fetch Tenant Features (Tier 1)
      const tenant = await TenantModel.findById(userContext.tenantId).select("features");
      if (!tenant) {
        return next(new AppError("Tenant context not found", 404));
      }

      // Map module name to schema field
      const featureFlagMap: Record<string, boolean> = {
        "WHATSAPP": tenant.features.whatsappEnabled,
        "AUTOMATIONS": tenant.features.automationEnabled,
        "ANALYTICS": tenant.features.analyticsEnabled,
        "LEADS": true, // Always enabled
        "CAMPAIGNS": true // Always enabled
      };

      if (!featureFlagMap[moduleName]) {
        return next(new AppError(`The ${moduleName} module is not enabled for your organization.`, 403));
      }

      // 2. Fetch User Permissions (Tier 2)
      // Tenant Admins usually have access to all enabled modules
      if (userContext.role === "TENANT_ADMIN") {
        return next();
      }

      const user = await UserModel.findById(userContext.id).select("accessibleModules");
      if (!user || !user.accessibleModules.includes(moduleName)) {
        return next(new AppError(`You do not have permission to access the ${moduleName} module.`, 403));
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
