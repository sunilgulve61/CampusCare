import express, { type Express } from 'express';
import type { Logger } from './common/logger.js';
import type { AppConfig } from './config/env.js';
import type { DatabaseManager } from './database/connection.js';
import { createCorsMiddleware } from './middleware/cors.js';
import { createErrorHandler, notFoundHandler } from './middleware/error-handler.js';
import { createRequestLogger } from './middleware/request-logger.js';
import { securityHeaders } from './middleware/security-headers.js';
import { registerRoutes } from './routes/index.js';

export interface CreateAppOptions {
  config: AppConfig;
  logger: Logger;
  database: DatabaseManager;
  /**
   * Optional hook for tests to attach routes before the 404/error handlers.
   */
  configureRoutes?: (app: Express) => void;
}

/**
 * Builds and configures the Express application without binding a network port.
 * This allows automated tests to import and exercise the app in isolation.
 */
export function createApp(options: CreateAppOptions): Express {
  const { config, logger, database, configureRoutes } = options;
  const app = express();

  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(createCorsMiddleware(config.corsOrigins));
  app.use(express.json({ limit: '1mb' }));
  app.use(createRequestLogger(logger));

  registerRoutes(app, { config, logger, database });

  if (configureRoutes) {
    configureRoutes(app);
  }

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger, config.nodeEnv));

  return app;
}
