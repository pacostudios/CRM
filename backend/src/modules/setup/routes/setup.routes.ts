import { Router } from "express";
import { setupController } from "../controllers/setup.controller";

const router = Router();

/**
 * @route   POST /api/setup/init-super-admin
 * @desc    Hidden endpoint to initialize the platform Super Admin
 * @access  Private (Secret Key Required)
 */
router.post("/init-super-admin", setupController.initSuperAdmin);

export default router;
