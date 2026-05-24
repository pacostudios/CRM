import { env } from "./env.config";

export const jwtConfig = {
  secret: process.env.JWT_SECRET || "supersecret",
  expiresIn: "7d"
};
