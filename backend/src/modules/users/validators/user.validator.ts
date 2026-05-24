import { z } from "zod";

/**
 * Staff Creation Validator Schema
 */
export const createStaffSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters").trim(),
    email: z.string().email("Invalid email address").lowercase().trim(),
    password: z.string().min(8, "Password must be at least 8 characters"),
    role: z.enum(["SALES_MANAGER", "AGENT"], {
      message: "Invalid role. Choose SALES_MANAGER or AGENT"
    }),
    accessibleModules: z.array(z.enum(["WHATSAPP", "LEADS", "CAMPAIGNS", "AUTOMATIONS", "ANALYTICS"])).optional()
  })
});
