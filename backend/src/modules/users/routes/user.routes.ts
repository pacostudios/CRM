import { Router } from "express";
import { userController } from "../controllers/user.controller";
import { protect } from "../../../middleware/auth.middleware";
import { restrictTo } from "../../../middleware/role.middleware";
import { validate } from "../../../shared/validators/validate";
import { createStaffSchema } from "../validators/user.validator";

const router = Router();

// All staff management routes require authentication
router.use(protect);

/**
 * @route   POST /api/users
 * @desc    Add new staff member (Admin/Manager only)
 * @access  Private
 */
router.post(
  "/",
  restrictTo("TENANT_ADMIN", "SALES_MANAGER"),
  validate(createStaffSchema),
  userController.createStaff
);

/**
 * @route   GET /api/users/my-team
 * @desc    List direct reports for the logged-in user
 * @access  Private
 */
router.get("/my-team", userController.getMyTeam);

/**
 * @route   PATCH /api/users/:id/status
 * @desc    Toggle staff active status (Admin/Manager only)
 * @access  Private
 */
router.post(
  "/:id/status",
  restrictTo("TENANT_ADMIN", "SALES_MANAGER"),
  userController.toggleStaffStatus
);

/**
 * @route   PATCH /api/users/:id/modules
 * @desc    Update staff module permissions (Admin/Manager only)
 * @access  Private
 */
router.patch(
  "/:id/modules",
  restrictTo("TENANT_ADMIN", "SALES_MANAGER"),
  userController.updateStaffModules
);

/**
 * @route   GET /api/users
 * @desc    List all staff members for the tenant (Admin only view recommended)
 * @access  Private
 */
router.get("/", restrictTo("TENANT_ADMIN", "SUPER_ADMIN"), userController.getStaff);

export default router;
