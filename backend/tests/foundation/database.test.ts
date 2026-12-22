import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { DatabaseError } from '../../src/common/errors.js';
import { DatabaseManager } from '../../src/database/connection.js';
import { getMigrationStatus, runMigrations } from '../../src/database/migrator.js';

function createTempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'campuscare-db-test-'));
}

describe('DatabaseManager', () => {
  it('connects to an in-memory SQLite database, enables foreign keys, pings, and closes cleanly', () => {
    const manager = new DatabaseManager({ databasePath: ':memory:' });
    assert.equal(manager.isConnected(), false);
    assert.equal(manager.ping().state, 'disconnected');

    const db = manager.connect();
    assert.equal(manager.isConnected(), true);

    const fkRow = db.prepare('PRAGMA foreign_keys').get() as { foreign_keys: number };
    assert.equal(fkRow.foreign_keys, 1);

    const status = manager.ping();
    assert.equal(status.state, 'connected');
    assert.equal(status.engine, 'sqlite');
    assert.equal(status.target, ':memory:');
    assert.equal(typeof status.latencyMs, 'number');

    manager.close();
    assert.equal(manager.isConnected(), false);
    assert.equal(manager.ping().state, 'disconnected');
    assert.throws(() => manager.getConnection(), DatabaseError);
  });

  it('creates parent directories for file-backed databases', () => {
    const tmpDir = createTempDir();
    const dbFile = path.join(tmpDir, 'nested', 'test.sqlite');
    const manager = new DatabaseManager({ databasePath: dbFile });

    try {
      manager.connect();
      assert.equal(fs.existsSync(dbFile), true);
      assert.equal(manager.ping().state, 'connected');
    } finally {
      manager.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('SQL migrator', () => {
  it('handles a missing migrations directory gracefully', () => {
    const manager = new DatabaseManager({ databasePath: ':memory:' });
    const missingDir = path.join(os.tmpdir(), 'campuscare-nonexistent-migrations');

    try {
      const db = manager.connect();
      const result = runMigrations(db, missingDir);
      assert.deepEqual(result.applied, []);
      assert.deepEqual(result.skipped, []);
      assert.deepEqual(getMigrationStatus(db, missingDir), {
        applied: [],
        pending: [],
      });
    } finally {
      manager.close();
    }
  });

  it('applies SQL migrations in order and stays idempotent on rerun', () => {
    const migrationsDir = createTempDir();
    const manager = new DatabaseManager({ databasePath: ':memory:' });

    fs.writeFileSync(
      path.join(migrationsDir, '001_create_probe.sql'),
      'CREATE TABLE _probe (id INTEGER PRIMARY KEY, label TEXT NOT NULL) STRICT;',
    );
    fs.writeFileSync(
      path.join(migrationsDir, '002_seed_probe.sql'),
      "INSERT INTO _probe (id, label) VALUES (1, 'ok');",
    );

    try {
      const db = manager.connect();

      const before = getMigrationStatus(db, migrationsDir);
      assert.deepEqual(before.applied, []);
      assert.deepEqual(before.pending, ['001_create_probe.sql', '002_seed_probe.sql']);

      const firstRun = runMigrations(db, migrationsDir);
      assert.deepEqual(firstRun.applied, ['001_create_probe.sql', '002_seed_probe.sql']);
      assert.deepEqual(firstRun.skipped, []);

      const row = db.prepare('SELECT label FROM _probe WHERE id = 1').get() as {
        label: string;
      };
      assert.equal(row.label, 'ok');

      const secondRun = runMigrations(db, migrationsDir);
      assert.deepEqual(secondRun.applied, []);
      assert.deepEqual(secondRun.skipped, ['001_create_probe.sql', '002_seed_probe.sql']);
    } finally {
      manager.close();
      fs.rmSync(migrationsDir, { recursive: true, force: true });
    }
  });

  it('rolls back failed migrations without recording them as applied', () => {
    const migrationsDir = createTempDir();
    const manager = new DatabaseManager({ databasePath: ':memory:' });

    fs.writeFileSync(
      path.join(migrationsDir, '001_broken.sql'),
      'CREATE TABLE _rolled_back (id INTEGER PRIMARY KEY) STRICT; INVALID SQL;',
    );

    try {
      const db = manager.connect();
      assert.throws(() => runMigrations(db, migrationsDir), DatabaseError);

      const status = getMigrationStatus(db, migrationsDir);
      assert.deepEqual(status.applied, []);
      assert.deepEqual(status.pending, ['001_broken.sql']);

      const table = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'table' AND name = '_rolled_back'",
        )
        .get();
      assert.equal(table, undefined);
    } finally {
      manager.close();
      fs.rmSync(migrationsDir, { recursive: true, force: true });
    }
  });
});
