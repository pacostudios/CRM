import { Router } from "express";
import { authController } from "../controllers/auth.controller";
import { registerSchema, loginSchema } from "../validators/auth.validator";
import { validate } from "../../../shared/validators/validate";
import { authRateLimiter } from "../../../middleware/rateLimit.middleware";
import { protect } from "../../../middleware/auth.middleware";

const router = Router();

/**
 * @route   POST /api/auth/register
 * @desc    Register a new tenant and admin user
 * @access  Public
 */
router.post(
  "/register",
  authRateLimiter,
  validate(registerSchema),
  authController.register
);

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and get token
 * @access  Public
 */
router.post(
  "/login",
  authRateLimiter,
  validate(loginSchema),
  authController.login
);

/**
 * @route   POST /api/auth/logout
 * @desc    Invalidate current session
 * @access  Private
 */
router.post("/logout", protect, authController.logout);

export default router;
