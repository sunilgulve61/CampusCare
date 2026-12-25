import { Router, type Express } from 'express';
import type { Logger } from '../common/logger.js';
import type { AppConfig } from '../config/env.js';
import type { DatabaseManager } from '../database/connection.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { createAuthRouter } from '../modules/auth/auth.routes.js';
import { AuthService } from '../modules/auth/auth.service.js';
import { SessionsRepository } from '../modules/auth/sessions.repository.js';
import { UsersRepository } from '../modules/users/users.repository.js';
import { createUsersRouter } from '../modules/users/users.routes.js';
import { UsersService } from '../modules/users/users.service.js';
import { DepartmentsRepository } from '../modules/departments/departments.repository.js';
import { createDepartmentsRouter } from '../modules/departments/departments.routes.js';
import { DepartmentsService } from '../modules/departments/departments.service.js';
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

  if (deps.database.isConnected()) {
    const db = deps.database.getConnection();
    const usersRepo = new UsersRepository(db);
    const sessionsRepo = new SessionsRepository(db);
    const authService = new AuthService(usersRepo, sessionsRepo, deps.config, deps.logger);
    const usersService = new UsersService(usersRepo, sessionsRepo, deps.logger);
    const authMiddleware = createAuthMiddleware(authService, deps.config);
    const departmentsRepo = new DepartmentsRepository(db);
    const departmentsService = new DepartmentsService(departmentsRepo, deps.logger);

    apiRouter.use('/auth', createAuthRouter({ authService, authMiddleware, config: deps.config }));
    apiRouter.use('/users', createUsersRouter({ usersService, authMiddleware }));
    apiRouter.use(
      '/departments',
      createDepartmentsRouter({ departmentsService, authMiddleware }),
    );
  }

  app.use(deps.config.apiPrefix, apiRouter);
}
