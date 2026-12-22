import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { DatabaseError } from '../common/errors.js';
import type { Logger } from '../common/logger.js';

const MIGRATIONS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
) STRICT;
`;

export interface MigrationStatus {
  applied: readonly string[];
  pending: readonly string[];
}

export interface MigrationRunResult {
  applied: readonly string[];
  skipped: readonly string[];
}

/**
 * Ensures the infrastructure metadata table for tracking SQL migrations exists.
 * Domain/business tables belong in future module migrations placed under
 * `src/database/migrations/*.sql`.
 */
export function ensureMigrationsTable(db: DatabaseSync): void {
  db.exec(MIGRATIONS_TABLE_SQL);
}

function listMigrationFiles(migrationsDir: string): string[] {
  if (!fs.existsSync(migrationsDir)) {
    return [];
  }
  return fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.sql'))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

function getAppliedVersions(db: DatabaseSync): string[] {
  ensureMigrationsTable(db);
  const rows = db
    .prepare('SELECT version FROM schema_migrations ORDER BY version ASC')
    .all() as Array<{ version: string }>;
  return rows.map((row) => row.version);
}

export function getMigrationStatus(
  db: DatabaseSync,
  migrationsDir: string,
): MigrationStatus {
  const applied = getAppliedVersions(db);
  const appliedSet = new Set(applied);
  const files = listMigrationFiles(migrationsDir);
  const pending = files.filter((file) => !appliedSet.has(file));
  return { applied, pending };
}

export function runMigrations(
  db: DatabaseSync,
  migrationsDir: string,
  logger?: Logger,
): MigrationRunResult {
  const log = logger?.child({ component: 'migrator' });
  const { applied, pending } = getMigrationStatus(db, migrationsDir);

  if (pending.length === 0) {
    log?.info('No pending database migrations', { appliedCount: applied.length });
    return { applied: [], skipped: applied };
  }

  const insertMigration = db.prepare(
    'INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)',
  );
  const newlyApplied: string[] = [];

  for (const filename of pending) {
    const filePath = path.join(migrationsDir, filename);
    const sql = fs.readFileSync(filePath, 'utf8');

    try {
      db.exec('BEGIN');
      db.exec(sql);
      insertMigration.run(filename, new Date().toISOString());
      db.exec('COMMIT');
      newlyApplied.push(filename);
      log?.info('Applied database migration', { version: filename });
    } catch (error) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // Ignore rollback failure when transaction is already aborted.
      }
      log?.error('Failed to apply database migration', { version: filename, error });
      throw new DatabaseError(`Migration "${filename}" failed`, error);
    }
  }

  return { applied: newlyApplied, skipped: applied };
}
