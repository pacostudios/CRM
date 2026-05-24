import mongoose from "mongoose";
import { TenantModel } from "../../tenants/schemas/tenant.schema";
import { UserModel } from "../../users/schemas/user.schema";
import { AppError } from "../../../shared/errors/app.error";
import { hashPassword, comparePassword } from "../../../shared/utils/password";
import { slugify } from "../../../shared/utils/slug";
import { generateToken } from "../../../shared/responses/jwt";

export class AuthService {
  /**
   * Registers a new tenant and its first administrator user atomically.
   * @param {any} data - Validated registration data.
   */
  async register(data: any) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // 1. Check if tenant slug already exists
      const slug = slugify(data.companyName);
      const existingTenant = await TenantModel.findOne({ slug }).session(session);
      if (existingTenant) {
        throw new AppError("A company with this name already exists", 400);
      }

      // 2. Check if user email already exists
      const existingUser = await UserModel.findOne({ email: data.email }).session(session);
      if (existingUser) {
        throw new AppError("Email is already registered", 400);
      }

      // 3. Create Tenant
      const [tenant] = await TenantModel.create(
        [
          {
            companyName: data.companyName,
            slug,
            email: data.email,
            phone: data.phone,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Default 30 days
            currentStaffCount: 1
          }
        ],
        { session }
      );

      // 4. Create Admin User
      const hashedPassword = await hashPassword(data.password);
      const [user] = await UserModel.create(
        [
          {
            name: data.name,
            email: data.email,
            password: hashedPassword,
            role: "TENANT_ADMIN",
            tenantId: tenant._id
          }
        ],
        { session }
      );

      await session.commitTransaction();
      
      const token = generateToken(user._id.toString(), user.role, user.tenantId.toString());

      return {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        },
        tenant: {
          id: tenant._id,
          companyName: tenant.companyName,
          slug: tenant.slug
        },
        token
      };
    } catch (error: any) {
      await session.abortTransaction();
      if (error instanceof AppError) throw error;
      throw new AppError(`Registration failed: ${error.message}`, 500);
    } finally {
      session.endSession();
    }
  }

  /**
   * Authenticates a user and issues a JWT.
   * @param {any} data - Validated login data.
   */
  async login(data: any) {
    // 1. Find user and include password for comparison
    const user = await UserModel.findOne({ email: data.email }).select("+password");
    if (!user || !user.isActive) {
      throw new AppError("Invalid email or password", 401);
    }

    // 2. Compare password
    const isMatch = await comparePassword(data.password, user.password);
    if (!isMatch) {
      throw new AppError("Invalid email or password", 401);
    }

    // 3. Generate Token
    const token = generateToken(user._id.toString(), user.role, user.tenantId.toString());

    // 4. Fetch Tenant Details
    const tenant = await TenantModel.findById(user.tenantId).lean();

    return {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      tenant: {
        id: tenant?._id,
        companyName: tenant?.companyName,
        slug: tenant?.slug
      },
      token
    };
  }
}

export const authService = new AuthService();
