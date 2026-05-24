import jwt from "jsonwebtoken";
import { jwtConfig } from "../../config/jwt.config";

/**
 * Generates a signed JWT for a user.
 * @param {string} userId - The unique user ID.
 * @param {string} role - The user's RBAC role.
 * @param {string} tenantId - The associated tenant ID.
 * @returns {string} - Signed JWT.
 */
export const generateToken = (userId: string, role: string, tenantId: string): string => {
  return jwt.sign(
    { id: userId, role, tenantId },
    jwtConfig.secret,
    { expiresIn: jwtConfig.expiresIn as any }
  );
};
