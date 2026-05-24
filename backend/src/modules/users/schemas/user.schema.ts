import mongoose, { Schema } from "mongoose";

/**
 * User Schema
 * Handles authentication, RBAC roles, and Tenant association.
 */
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false }, // Security: Hidden by default
    role: {
      type: String,
      enum: ["SUPER_ADMIN", "TENANT_ADMIN", "SALES_MANAGER", "AGENT"],
      required: true
    },
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    reportsTo: { type: Schema.Types.ObjectId, ref: "User" }, // Reference to manager/admin
    accessibleModules: { 
      type: [String], 
      enum: ["WHATSAPP", "LEADS", "CAMPAIGNS", "AUTOMATIONS", "ANALYTICS"],
      default: ["LEADS"] // Every user gets Leads by default
    },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// Performance & Lookup Indexes
userSchema.index({ tenantId: 1, email: 1 });
userSchema.index({ reportsTo: 1 }); // Index for fast "my-team" queries

export const UserModel = mongoose.models.User || mongoose.model("User", userSchema);
