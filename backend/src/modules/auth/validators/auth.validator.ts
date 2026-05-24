import { z } from "zod";

/**
 * Registration Validator Schema
 * - Ensures company and admin user details are provided.
 */
export const registerSchema = z.object({
  body: z.object({
    companyName: z.string().min(2, "Company name must be at least 2 characters").trim(),
    name: z.string().min(2, "Name must be at least 2 characters").trim(),
    email: z.string().email("Invalid email address").lowercase().trim(),
    password: z.string().min(8, "Password must be at least 8 characters"),
    phone: z.string().optional()
  })
});

/**
 * Login Validator Schema
 * - Strict validation for credentials.
 */
export const loginSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address").lowercase().trim(),
    password: z.string().min(1, "Password is required")
  })
});
