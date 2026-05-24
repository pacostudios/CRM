import mongoose from "mongoose";
import { env } from "../config/env.config";
import { logger } from "../config/logger.config";
export const connectDatabase = async () => {
  try {
    await mongoose.connect(env.MONGO_URI);

    logger.info("MongoDB Connected");
  } catch (error) {
    logger.error(error, "Database Connection Failed");

    process.exit(1);
  }
};