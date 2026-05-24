import app from "./app";
import { env } from "./config/env.config";
import { connectDatabase } from "./database/connection";
import { logger } from "./config/logger.config"
const startServer = async () => {
  await connectDatabase();

  app.listen(env.PORT, () => {
    logger.info(`Server running on port ${env.PORT}`);
  });
};

startServer();