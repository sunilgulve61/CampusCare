import { loadConfig } from '../config/env.js';
import { createLogger } from '../common/logger.js';
import { DatabaseManager } from './connection.js';
import { getMigrationStatus, runMigrations } from './migrator.js';

function main(): void {
  const command = process.argv[2] ?? 'status';
  const config = loadConfig();
  const logger = createLogger({
    level: config.logLevel,
    nodeEnv: config.nodeEnv,
  });

  const dbManager = new DatabaseManager({
    databasePath: config.databasePath,
    logger,
  });

  try {
    const db = dbManager.connect();

    if (command === 'migrate') {
      const result = runMigrations(db, config.migrationsDir, logger);
      console.log(
        JSON.stringify(
          {
            command: 'migrate',
            database: dbManager.targetLabel,
            applied: result.applied,
            skipped: result.skipped,
          },
          null,
          2,
        ),
      );
      return;
    }

    if (command === 'status') {
      const status = getMigrationStatus(db, config.migrationsDir);
      console.log(
        JSON.stringify(
          {
            command: 'status',
            database: dbManager.targetLabel,
            applied: status.applied,
            pending: status.pending,
          },
          null,
          2,
        ),
      );
      return;
    }

    throw new Error(`Unknown database CLI command "${command}". Use "migrate" or "status".`);
  } finally {
    dbManager.close();
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
