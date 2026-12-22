import http from 'node:http';
import { createApp } from './app.js';
import { createLogger } from './common/logger.js';
import { loadConfig } from './config/env.js';
import { DatabaseManager } from './database/connection.js';
import { runMigrations } from './database/migrator.js';

function startServer(): void {
  const config = loadConfig();
  const logger = createLogger({
    level: config.logLevel,
    nodeEnv: config.nodeEnv,
    baseContext: { service: config.serviceName },
  });

  const database = new DatabaseManager({
    databasePath: config.databasePath,
    logger,
  });

  try {
    const db = database.connect();
    runMigrations(db, config.migrationsDir, logger);
  } catch (error) {
    logger.error('Startup failed during database initialization', { error });
    database.close();
    process.exitCode = 1;
    return;
  }

  const app = createApp({ config, logger, database });
  const server = http.createServer(app);

  let isShuttingDown = false;
  const shutdown = (signal: NodeJS.Signals): void => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;
    logger.info('Shutting down server', { signal });

    server.close((closeError) => {
      if (closeError) {
        logger.error('Error while closing HTTP server', { error: closeError });
        process.exitCode = 1;
      }
      try {
        database.close();
      } catch (dbError) {
        logger.error('Error while closing database during shutdown', { error: dbError });
        process.exitCode = 1;
      }
      logger.info('Shutdown complete');
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));

  server.on('error', (error) => {
    logger.error('HTTP server failed to start', { error });
    database.close();
    process.exitCode = 1;
  });

  server.listen(config.port, config.host, () => {
    logger.info('Server listening', {
      url: `http://${config.host}:${config.port}${config.apiPrefix}`,
      healthUrl: `http://${config.host}:${config.port}${config.apiPrefix}/health`,
      environment: config.nodeEnv,
      database: database.targetLabel,
    });
  });
}

try {
  startServer();
} catch (error) {
  console.error(
    error instanceof Error ? error.message : `Fatal startup error: ${String(error)}`,
  );
  process.exitCode = 1;
}
