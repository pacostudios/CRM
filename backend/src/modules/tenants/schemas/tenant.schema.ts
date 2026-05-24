import mongoose, { Schema } from "mongoose";

/**
 * Tenant Schema
 * Defines the multi-tenant configuration, branding, and SaaS governance settings.
 */
const tenantSchema = new Schema(
  {
    companyName: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String },
    
    // Branding & White Labeling Configuration
    branding: {
      logo: { type: String, default: "" },
      favicon: { type: String, default: "" },
      colors: {
        primary: { type: String, default: "#2563eb" },
        secondary: { type: String, default: "#475569" },
        accent: { type: String, default: "#f59e0b" }
      },
      customDomain: { type: String, default: "" }
    },

    // Official WhatsApp Cloud API Settings
    whatsapp: {
      phoneNumberId: { type: String, default: "" },
      businessAccountId: { type: String, default: "" },
      accessToken: { type: String, default: "" },
      webhookVerifyToken: { type: String, default: "" },
      isConnected: { type: Boolean, default: false }
    },

    // SaaS Governance & Subscription Control
    maxStaff: { type: Number, default: 5 },
    currentStaffCount: { type: Number, default: 1 },
    expiresAt: { type: Date },
    status: { 
      type: String, 
      enum: ["ACTIVE", "SUSPENDED", "EXPIRED"], 
      default: "ACTIVE" 
    },
    
    // Feature Gating (Modular Control)
    features: {
      whatsappEnabled: { type: Boolean, default: true },
      automationEnabled: { type: Boolean, default: false },
      analyticsEnabled: { type: Boolean, default: false }
    },

    // Lead Auto-Assignment Configuration
    assignmentSettings: {
      autoAssignmentEnabled: { type: Boolean, default: true },
      mode: { type: String, enum: ["ROUND_ROBIN", "MANUAL"], default: "ROUND_ROBIN" },
      lastAssignedUserIndex: { type: Number, default: 0 }
    },

    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export const TenantModel = mongoose.models.Tenant || mongoose.model("Tenant", tenantSchema);
