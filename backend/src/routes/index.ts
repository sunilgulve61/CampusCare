import { Router, type Express } from 'express';
import type { Logger } from '../common/logger.js';
import type { AppConfig } from '../config/env.js';
import type { DatabaseManager } from '../database/connection.js';
import { createHealthRouter } from './health.routes.js';

export interface RouteDependencies {
  config: AppConfig;
  logger: Logger;
  database: DatabaseManager;
}

/**
 * Registers the API router under `config.apiPrefix`.
 *
 * Future business modules should be created under `src/modules/<module-name>/`
 * and mounted onto `apiRouter` here (for example: `apiRouter.use('/reports', reportsRouter)`).
 */
export function registerRoutes(app: Express, deps: RouteDependencies): void {
  const apiRouter = Router();

  apiRouter.use('/health', createHealthRouter(deps));

  app.use(deps.config.apiPrefix, apiRouter);
}
