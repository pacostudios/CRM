import express from "express";
import cors from "cors";
import helmet from "helmet";
import { httpLogger } from "./middleware/logger.middleware";
import { errorMiddleware } from "./middleware/error.middleware";
import { globalRateLimiter } from "./middleware/rateLimit.middleware";
import authRoutes from "./modules/auth/routes/auth.routes";
import tenantRoutes from "./modules/tenants/routes/tenant.routes";
import userRoutes from "./modules/users/routes/user.routes";
import adminRoutes from "./modules/admin/routes/admin.routes";
import setupRoutes from "./modules/setup/routes/setup.routes";

const app = express();

/**
 * Global Middleware (Gateway Pattern)
 */

// 1. Security Headers
app.use(helmet());

// 2. Cross-Origin Resource Sharing
app.use(cors());

// 3. Request Logging (Structured Pino)
app.use(httpLogger);

// 4. Rate Limiting (Redis-Backed)
app.use("/api", globalRateLimiter);

// 5. Body Parsing
app.use(express.json());

/**
 * Routes
 */

app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "CRM Backend Running",
    timestamp: new Date().toISOString()
  });
});

// Authentication Routes
app.use("/api/auth", authRoutes);

// Tenant Management Routes
app.use("/api/tenants", tenantRoutes);

// User Management Routes
app.use("/api/users", userRoutes);

// Platform Administration Routes (Super Admin)
app.use("/api/admin", adminRoutes);

// Platform Setup Routes (Hidden)
app.use("/api/setup", setupRoutes);

/**
 * Error Handling (Centralized)
 */
app.use(errorMiddleware);

export default app;
