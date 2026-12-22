import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DatabaseError } from '../common/errors.js';
import type { Logger } from '../common/logger.js';

export type DatabaseStatusState = 'connected' | 'disconnected';

export interface DatabaseStatus {
  state: DatabaseStatusState;
  engine: 'sqlite';
  target: string;
  latencyMs?: number;
  error?: string;
}

export interface DatabaseManagerOptions {
  databasePath: string;
  logger?: Logger;
}

export class DatabaseManager {
  private readonly databasePath: string;
  private readonly logger: Logger | undefined;
  private connection: DatabaseSync | null = null;

  constructor(options: DatabaseManagerOptions) {
    this.databasePath = options.databasePath;
    this.logger = options.logger?.child({ component: 'database' });
  }

  public get path(): string {
    return this.databasePath;
  }

  public get targetLabel(): string {
    return this.databasePath === ':memory:' ? ':memory:' : path.basename(this.databasePath);
  }

  public isConnected(): boolean {
    return this.connection !== null && this.connection.isOpen;
  }

  public connect(): DatabaseSync {
    if (this.connection !== null && this.connection.isOpen) {
      return this.connection;
    }

    try {
      if (this.databasePath !== ':memory:') {
        const parentDir = path.dirname(this.databasePath);
        fs.mkdirSync(parentDir, { recursive: true });
      }

      const db = new DatabaseSync(this.databasePath);
      db.exec('PRAGMA foreign_keys = ON;');
      db.exec('PRAGMA busy_timeout = 5000;');
      if (this.databasePath !== ':memory:') {
        db.exec('PRAGMA journal_mode = WAL;');
      }

      // Verify connection with a lightweight probe
      db.prepare('SELECT 1 AS ok').get();

      this.connection = db;
      this.logger?.info('Database connected', {
        engine: 'sqlite',
        target: this.targetLabel,
      });
      return db;
    } catch (error) {
      this.connection = null;
      this.logger?.error('Database connection failed', {
        engine: 'sqlite',
        target: this.targetLabel,
        error,
      });
      throw new DatabaseError('Failed to connect to SQLite database', error);
    }
  }

  public getConnection(): DatabaseSync {
    if (this.connection === null || !this.connection.isOpen) {
      throw new DatabaseError('Database connection is not initialized');
    }
    return this.connection;
  }

  public ping(): DatabaseStatus {
    if (this.connection === null || !this.connection.isOpen) {
      return {
        state: 'disconnected',
        engine: 'sqlite',
        target: this.targetLabel,
        error: 'Database connection is not open',
      };
    }

    const startedAt = performance.now();
    try {
      const row = this.connection.prepare('SELECT 1 AS ok').get() as
        | { ok: number }
        | undefined;
      const latencyMs = Number((performance.now() - startedAt).toFixed(2));
      if (!row || row.ok !== 1) {
        return {
          state: 'disconnected',
          engine: 'sqlite',
          target: this.targetLabel,
          latencyMs,
          error: 'Unexpected health query result',
        };
      }
      return {
        state: 'connected',
        engine: 'sqlite',
        target: this.targetLabel,
        latencyMs,
      };
    } catch (error) {
      return {
        state: 'disconnected',
        engine: 'sqlite',
        target: this.targetLabel,
        error: error instanceof Error ? error.message : 'Database ping failed',
      };
    }
  }

  public close(): void {
    if (this.connection === null) {
      return;
    }
    try {
      if (this.connection.isOpen) {
        this.connection.close();
      }
      this.logger?.info('Database disconnected', {
        engine: 'sqlite',
        target: this.targetLabel,
      });
    } catch (error) {
      this.logger?.error('Error while closing database connection', {
        engine: 'sqlite',
        target: this.targetLabel,
        error,
      });
      throw new DatabaseError('Failed to close SQLite database cleanly', error);
    } finally {
      this.connection = null;
    }
  }
}
