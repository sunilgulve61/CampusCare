import assert from 'node:assert/strict';
import http from 'node:http';
import { afterEach, describe, it } from 'node:test';
import { createApp } from '../../src/app.js';
import { asyncHandler } from '../../src/common/async-handler.js';
import { BadRequestError } from '../../src/common/errors.js';
import { createLogger } from '../../src/common/logger.js';
import { loadConfig } from '../../src/config/env.js';
import { DatabaseManager } from '../../src/database/connection.js';

interface TestServerHandle {
  baseUrl: string;
  database: DatabaseManager;
  close: () => Promise<void>;
}

const activeHandles: TestServerHandle[] = [];

async function startTestServer(options?: {
  connectDb?: boolean;
  configureRoutes?: Parameters<typeof createApp>[0]['configureRoutes'];
  logSink?: (line: string, level: 'debug' | 'info' | 'warn' | 'error') => void;
}): Promise<TestServerHandle> {
  const config = loadConfig({
    NODE_ENV: 'test',
    DATABASE_PATH: ':memory:',
    CORS_ORIGIN: 'http://localhost:3000',
    LOG_LEVEL: options?.logSink ? 'info' : 'silent',
  });
  const logger = createLogger({
    level: config.logLevel,
    nodeEnv: config.nodeEnv,
    ...(options?.logSink ? { sink: options.logSink } : {}),
  });
  const database = new DatabaseManager({ databasePath: config.databasePath, logger });

  if (options?.connectDb ?? true) {
    database.connect();
  }

  const app = createApp({
    config,
    logger,
    database,
    ...(options?.configureRoutes ? { configureRoutes: options.configureRoutes } : {}),
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Expected TCP address from test server');
  }

  const handle: TestServerHandle = {
    baseUrl: `http://127.0.0.1:${address.port}`,
    database,
    close: async () => {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      database.close();
    },
  };

  activeHandles.push(handle);
  return handle;
}

afterEach(async () => {
  while (activeHandles.length > 0) {
    const handle = activeHandles.pop();
    if (handle) {
      await handle.close();
    }
  }
});

describe('foundation HTTP application', () => {
  it('responds to GET /api/v1/health with status and connected database', async () => {
    const logs: string[] = [];
    const { baseUrl } = await startTestServer({
      logSink: (line) => logs.push(line),
    });

    const response = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: 'http://localhost:3000' },
    });

    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:3000');
    assert.ok(response.headers.get('x-request-id'));
    assert.equal(response.headers.get('x-powered-by'), null);

    const body = (await response.json()) as {
      success: boolean;
      data: {
        status: string;
        service: string;
        environment: string;
        uptimeSeconds: number;
        timestamp: string;
        database: { state: string; engine: string; target: string };
      };
    };

    assert.equal(body.success, true);
    assert.equal(body.data.status, 'ok');
    assert.equal(body.data.service, 'campuscare-backend');
    assert.equal(body.data.environment, 'test');
    assert.equal(typeof body.data.uptimeSeconds, 'number');
    assert.equal(body.data.database.state, 'connected');
    assert.equal(body.data.database.engine, 'sqlite');
    assert.ok(logs.some((line) => line.includes('/api/v1/health')));
  });

  it('responds 200 on readiness when DB is connected and 503 when disconnected', async () => {
    const { baseUrl, database } = await startTestServer({ connectDb: true });

    const readyRes = await fetch(`${baseUrl}/api/v1/health/ready`);
    assert.equal(readyRes.status, 200);
    const readyBody = (await readyRes.json()) as {
      success: boolean;
      data: { status: string; database: { state: string } };
    };
    assert.equal(readyBody.success, true);
    assert.equal(readyBody.data.status, 'ready');
    assert.equal(readyBody.data.database.state, 'connected');

    database.close();

    const notReadyRes = await fetch(`${baseUrl}/api/v1/health/ready`);
    assert.equal(notReadyRes.status, 503);
    const notReadyBody = (await notReadyRes.json()) as {
      success: boolean;
      error: { code: string; message: string };
      requestId: string;
    };
    assert.equal(notReadyBody.success, false);
    assert.equal(notReadyBody.error.code, 'DATABASE_UNAVAILABLE');
    assert.ok(notReadyBody.requestId);
  });

  it('returns the standard error envelope for unknown routes', async () => {
    const { baseUrl } = await startTestServer();
    const response = await fetch(`${baseUrl}/api/v1/does-not-exist`, {
      headers: { 'X-Request-Id': 'req-test-404' },
    });

    assert.equal(response.status, 404);
    assert.equal(response.headers.get('x-request-id'), 'req-test-404');

    const body = (await response.json()) as {
      success: boolean;
      error: { code: string; message: string };
      requestId: string;
    };
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'NOT_FOUND');
    assert.match(body.error.message, /\/api\/v1\/does-not-exist/);
    assert.equal(body.requestId, 'req-test-404');
  });

  it('handles operational AppError, async rejections, unexpected errors, and invalid JSON', async () => {
    const { baseUrl } = await startTestServer({
      configureRoutes: (app) => {
        app.get('/__test/bad-request', (_req, _res, next) => {
          next(new BadRequestError('Invalid parameter', { field: 'example' }));
        });
        app.get(
          '/__test/async-crash',
          asyncHandler(async () => {
            throw new Error('Sensitive internal failure');
          }),
        );
        app.post('/__test/json', (_req, res) => {
          res.json({ ok: true });
        });
      },
    });

    const badReqRes = await fetch(`${baseUrl}/__test/bad-request`);
    assert.equal(badReqRes.status, 400);
    const badReqBody = (await badReqRes.json()) as {
      success: boolean;
      error: { code: string; message: string; details: { field: string } };
    };
    assert.equal(badReqBody.success, false);
    assert.equal(badReqBody.error.code, 'BAD_REQUEST');
    assert.equal(badReqBody.error.details.field, 'example');

    const crashRes = await fetch(`${baseUrl}/__test/async-crash`);
    assert.equal(crashRes.status, 500);
    const crashBody = (await crashRes.json()) as {
      success: boolean;
      error: { code: string; message: string };
    };
    assert.equal(crashBody.success, false);
    assert.equal(crashBody.error.code, 'INTERNAL_SERVER_ERROR');

    const badJsonRes = await fetch(`${baseUrl}/__test/json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    });
    assert.equal(badJsonRes.status, 400);
    const badJsonBody = (await badJsonRes.json()) as {
      success: boolean;
      error: { code: string };
    };
    assert.equal(badJsonBody.success, false);
    assert.equal(badJsonBody.error.code, 'INVALID_JSON');
  });

  it('responds to CORS preflight OPTIONS requests with 204', async () => {
    const { baseUrl } = await startTestServer();
    const response = await fetch(`${baseUrl}/api/v1/health`, {
      method: 'OPTIONS',
      headers: { Origin: 'http://localhost:3000' },
    });

    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:3000');
  });
});
