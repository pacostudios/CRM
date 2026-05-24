import { Router } from "express";
import { adminController } from "../controllers/admin.controller";
import { protect } from "../../../middleware/auth.middleware";
import { restrictTo } from "../../../middleware/role.middleware";

const router = Router();

// All administrative routes require SUPER_ADMIN role
router.use(protect, restrictTo("SUPER_ADMIN"));

/**
 * @route   GET /api/admin/tenants
 * @desc    List all tenants
 */
router.get("/tenants", adminController.getAllTenants);

/**
 * @route   PATCH /api/admin/tenants/:id
 * @desc    Update tenant limits, expiry, and status
 */
router.patch("/tenants/:id", adminController.updateTenant);

/**
 * @route   GET /api/admin/tenants/:id/staff
 * @desc    List all staff for a specific tenant
 */
router.get("/tenants/:id/staff", adminController.getTenantStaff);

/**
 * @route   GET /api/admin/stats
 * @desc    Get platform-wide statistics
 */
router.get("/stats", adminController.getStats);

export default router;
