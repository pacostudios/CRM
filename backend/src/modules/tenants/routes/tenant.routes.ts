import { Router } from "express";
import { tenantController } from "../controllers/tenant.controller";
import { protect } from "../../../middleware/auth.middleware";
import { restrictTo } from "../../../middleware/role.middleware";

const router = Router();

// All tenant routes are protected
router.use(protect);

/**
 * @route   GET /api/tenants/me
 * @desc    Get current tenant details
 * @access  Private (All Roles)
 */
router.get("/me", tenantController.getMe);

/**
 * @route   GET /api/tenants/subscription-status
 * @desc    Get detailed subscription status and expiry
 * @access  Private (All Roles)
 */
router.get("/subscription-status", tenantController.getSubscriptionStatus);

/**
 * @route   PATCH /api/tenants/me
 * @desc    Update current tenant details
 * @access  Private (Admin Only)
 */
router.patch(
  "/me",
  restrictTo("TENANT_ADMIN"),
  tenantController.updateMe
);

export default router;
