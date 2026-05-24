import { Request, Response } from "express";
import { UserModel } from "../schemas/user.schema";
import { TenantModel } from "../../tenants/schemas/tenant.schema";
import { asyncHandler } from "../../../shared/utils/asyncHandler";
import { ApiResponse } from "../../../shared/responses/api.response";
import { AppError } from "../../../shared/errors/app.error";
import { hashPassword } from "../../../shared/utils/password";
import mongoose from "mongoose";

export class UserController {
  /**
   * Hierarchical Staff Creation
   * - TENANT_ADMIN can create SALES_MANAGER & AGENT.
   * - SALES_MANAGER can create AGENT.
   * - Sets 'reportsTo' to the creator's ID.
   */
  createStaff = asyncHandler(async (req: Request, res: Response) => {
    const { name, email, password, role, accessibleModules } = req.body;
    const currentUser = req.user!;
    const tenantId = currentUser.tenantId;

    // 1. Role Hierarchy Check
    if (currentUser.role === "SALES_MANAGER" && role === "SALES_MANAGER") {
      throw new AppError("Sales Managers can only create Agents", 403);
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // 2. Fetch Tenant and check limits
      const tenant = await TenantModel.findById(tenantId).session(session);
      if (!tenant) throw new AppError("Tenant not found", 404);

      if (tenant.currentStaffCount >= tenant.maxStaff) {
        throw new AppError(`Staff limit reached (${tenant.maxStaff}). Please upgrade your plan.`, 403);
      }

      // 3. Check if email already exists
      const existingUser = await UserModel.findOne({ email }).session(session);
      if (existingUser) {
        throw new AppError("Email is already registered", 400);
      }

      // 4. Create User with reporting link and modules
      const hashedPassword = await hashPassword(password);
      const [newUser] = await UserModel.create([
        {
          name,
          email,
          password: hashedPassword,
          role,
          tenantId,
          reportsTo: currentUser.id, // Link to the person who created them
          accessibleModules: accessibleModules || ["LEADS"]
        }
      ], { session });

      // 5. Increment Tenant Staff Count
      tenant.currentStaffCount += 1;
      await tenant.save({ session });

      await session.commitTransaction();

      return res.status(201).json(
        new ApiResponse(true, "Staff member created successfully", {
          id: newUser._id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          reportsTo: newUser.reportsTo,
          accessibleModules: newUser.accessibleModules
        })
      );
    } catch (error: any) {
      await session.abortTransaction();
      if (error instanceof AppError) throw error;
      throw new AppError(`User creation failed: ${error.message}`, 500);
    } finally {
      session.endSession();
    }
  });

  /**
   * Lists staff members for the current tenant.
   * - Optional filter: ?role=AGENT or ?role=SALES_MANAGER
   */
  getStaff = asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.user?.tenantId;
    const { role } = req.query;

    if (!tenantId) {
      throw new AppError("Access denied: No tenant context found", 403);
    }
    
    // Build query object
    const query: any = { tenantId };
    if (role) {
      query.role = role;
    }

    const staff = await UserModel.find(query)
      .populate("reportsTo", "name role")
      .lean();

    return res.status(200).json(
      new ApiResponse(true, "Staff members fetched successfully", staff)
    );
  });

  /**
   * Lists only the direct reports for the logged-in user.
   * - Admin sees people they directly created.
   * - Manager sees only their Agents.
   */
  getMyTeam = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const tenantId = req.user?.tenantId;

    if (!userId || !tenantId) {
      throw new AppError("Access denied: Invalid user context", 403);
    }

    const team = await UserModel.find({ 
      tenantId, 
      reportsTo: userId 
    }).lean();

    return res.status(200).json(
      new ApiResponse(true, "Team members fetched successfully", team)
    );
  });

  /**
   * Toggles the active status of a staff member.
   * Hierarchy Enforcement:
   * - Admin can toggle anyone in their tenant.
   * - Manager can only toggle those who report to them.
   */
  toggleStaffStatus = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { isActive } = req.body;
    const currentUser = req.user!;

    const userToUpdate = await UserModel.findOne({ _id: id, tenantId: currentUser.tenantId });

    if (!userToUpdate) {
      throw new AppError("User not found in your organization", 404);
    }

    // Prevent self-deactivation
    if (userToUpdate._id.toString() === currentUser.id) {
      throw new AppError("You cannot deactivate your own account", 400);
    }

    // Hierarchy Check
    if (currentUser.role === "SALES_MANAGER") {
      if (userToUpdate.reportsTo?.toString() !== currentUser.id) {
        throw new AppError("You can only manage your direct reports", 403);
      }
    }

    userToUpdate.isActive = isActive;
    await userToUpdate.save();

    return res.status(200).json(
      new ApiResponse(true, `Staff member ${isActive ? "activated" : "deactivated"} successfully`, userToUpdate)
    );
  });

  /**
   * Updates which modules a staff member can access.
   * Hierarchy Enforcement:
   * - Admin can manage anyone.
   * - Manager can only manage their reports.
   */
  updateStaffModules = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { accessibleModules } = req.body;
    const currentUser = req.user!;

    if (!Array.isArray(accessibleModules)) {
      throw new AppError("accessibleModules must be an array", 400);
    }

    const userToUpdate = await UserModel.findOne({ _id: id, tenantId: currentUser.tenantId });

    if (!userToUpdate) {
      throw new AppError("User not found in your organization", 404);
    }

    // Hierarchy Check
    if (currentUser.role === "SALES_MANAGER") {
      if (userToUpdate.reportsTo?.toString() !== currentUser.id) {
        throw new AppError("You can only manage your direct reports", 403);
      }
    }

    userToUpdate.accessibleModules = accessibleModules;
    await userToUpdate.save();

    return res.status(200).json(
      new ApiResponse(true, "Staff modules updated successfully", userToUpdate)
    );
  });
}

export const userController = new UserController();
