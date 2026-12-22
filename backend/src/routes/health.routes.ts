import { Router } from 'express';
import { ServiceUnavailableError } from '../common/errors.js';
import { sendSuccess } from '../common/http.js';
import type { AppConfig } from '../config/env.js';
import type { DatabaseManager } from '../database/connection.js';

export interface HealthRoutesDependencies {
  config: AppConfig;
  database: DatabaseManager;
}

export function createHealthRouter({
  config,
  database,
}: HealthRoutesDependencies): Router {
  const router = Router();

  // Liveness endpoint: confirms the HTTP application process is running.
  router.get('/', (_req, res) => {
    const dbStatus = database.ping();
    sendSuccess(res, {
      status: 'ok',
      service: config.serviceName,
      environment: config.nodeEnv,
      uptimeSeconds: Number(process.uptime().toFixed(2)),
      timestamp: new Date().toISOString(),
      database: dbStatus,
    });
  });

  // Readiness endpoint: verifies required database connectivity.
  router.get('/ready', (_req, res, next) => {
    const dbStatus = database.ping();
    if (dbStatus.state !== 'connected') {
      next(
        new ServiceUnavailableError('Database is not ready', {
          code: 'DATABASE_UNAVAILABLE',
          details: { database: dbStatus },
        }),
      );
      return;
    }

    sendSuccess(res, {
      status: 'ready',
      service: config.serviceName,
      timestamp: new Date().toISOString(),
      database: dbStatus,
    });
  });

  return router;
}
