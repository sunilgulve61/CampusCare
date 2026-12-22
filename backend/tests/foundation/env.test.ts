import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ConfigError, loadConfig } from '../../src/config/env.js';

describe('loadConfig', () => {
  it('loads valid development defaults when env is empty', () => {
    const config = loadConfig({});
    assert.equal(config.nodeEnv, 'development');
    assert.equal(config.port, 4000);
    assert.equal(config.host, '127.0.0.1');
    assert.equal(config.apiPrefix, '/api/v1');
    assert.deepEqual(config.corsOrigins, ['http://localhost:3000']);
    assert.equal(config.logLevel, 'info');
    assert.equal(config.serviceName, 'campuscare-backend');
    assert.ok(config.databasePath.endsWith('campuscare.sqlite'));
  });

  it('uses :memory: and silent logger defaults in test environment', () => {
    const config = loadConfig({ NODE_ENV: 'test' });
    assert.equal(config.nodeEnv, 'test');
    assert.equal(config.databasePath, ':memory:');
    assert.equal(config.logLevel, 'silent');
  });

  it('normalizes trailing slashes in API_PREFIX and splits CORS_ORIGIN', () => {
    const config = loadConfig({
      API_PREFIX: '/api/v2///',
      CORS_ORIGIN: 'http://localhost:3000, https://campuscare.example.edu ',
    });
    assert.equal(config.apiPrefix, '/api/v2');
    assert.deepEqual(config.corsOrigins, [
      'http://localhost:3000',
      'https://campuscare.example.edu',
    ]);
  });

  it('rejects missing required production settings', () => {
    assert.throws(
      () => loadConfig({ NODE_ENV: 'production' }),
      (error: unknown) => {
        assert.ok(error instanceof ConfigError);
        assert.ok(error.issues.some((issue) => issue.includes('CORS_ORIGIN')));
        assert.ok(error.issues.some((issue) => issue.includes('DATABASE_PATH')));
        return true;
      },
    );
  });

  it('rejects invalid port, env, prefix, and log level together', () => {
    assert.throws(
      () =>
        loadConfig({
          NODE_ENV: 'staging',
          PORT: '99999',
          API_PREFIX: 'api/v1',
          LOG_LEVEL: 'verbose',
        }),
      (error: unknown) => {
        assert.ok(error instanceof ConfigError);
        assert.equal(error.issues.length, 4);
        return true;
      },
    );
  });
});
