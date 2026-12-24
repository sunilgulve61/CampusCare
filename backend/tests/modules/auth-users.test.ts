import assert from 'node:assert/strict';
import http from 'node:http';
import { afterEach, describe, it } from 'node:test';
import { createApp } from '../../src/app.js';
import { createLogger } from '../../src/common/logger.js';
import { loadConfig } from '../../src/config/env.js';
import { DatabaseManager } from '../../src/database/connection.js';
import { runMigrations } from '../../src/database/migrator.js';
import { hashPassword } from '../../src/modules/auth/password.js';
import { UsersRepository } from '../../src/modules/users/users.repository.js';

interface TestHandle {
  baseUrl: string;
  database: DatabaseManager;
  close: () => Promise<void>;
}

const handles: TestHandle[] = [];

async function startServer(options?: { authRateLimitMax?: number }): Promise<TestHandle> {
  const config = loadConfig({
    NODE_ENV: 'test',
    DATABASE_PATH: ':memory:',
    CORS_ORIGIN: 'http://localhost:3000',
    LOG_LEVEL: 'silent',
    ...(options?.authRateLimitMax !== undefined
      ? { AUTH_RATE_LIMIT_MAX: String(options.authRateLimitMax) }
      : { AUTH_RATE_LIMIT_MAX: '50' }),
  });

  const logger = createLogger({ level: config.logLevel, nodeEnv: config.nodeEnv });
  const database = new DatabaseManager({ databasePath: config.databasePath, logger });
  const db = database.connect();
  runMigrations(db, config.migrationsDir, logger);

  const app = createApp({ config, logger, database });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Expected TCP address');
  }

  const handle: TestHandle = {
    baseUrl: `http://127.0.0.1:${address.port}/api/v1`,
    database,
    close: async () => {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      database.close();
    },
  };
  handles.push(handle);
  return handle;
}

async function seedAdmin(database: DatabaseManager, email = 'admin@campus.edu', password = 'AdminPassword1'): Promise<string> {
  const repo = new UsersRepository(database.getConnection());
  const now = new Date().toISOString();
  const hash = await hashPassword(password);
  const row = repo.create({
    id: 'usr-admin-test',
    name: 'Claire Bennett',
    email,
    passwordHash: hash,
    role: 'admin',
    initials: 'CB',
    departmentLabel: 'Campus Operations',
    title: 'Administrator',
    phone: '555-9100',
    isActive: true,
    now,
  });
  return row.id;
}

afterEach(async () => {
  while (handles.length > 0) {
    const h = handles.pop();
    if (h) await h.close();
  }
});

describe('Module 1: Auth & Users API', () => {
  it('registers a student account, ignores role escalation, sets HttpOnly cookie, and rejects duplicate email', async () => {
    const { baseUrl } = await startServer();

    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Jordan Lee',
        email: 'Jordan.Lee@campus.edu',
        password: 'Password123',
        role: 'admin', // must be ignored on self-registration
        departmentLabel: 'Physics · Year 1',
      }),
    });

    assert.equal(res.status, 201);
    const setCookie = res.headers.get('set-cookie') ?? '';
    assert.match(setCookie, /cc_session=/);
    assert.match(setCookie, /HttpOnly/i);

    const body = (await res.json()) as {
      success: boolean;
      data: { user: { email: string; role: string; initials: string; password_hash?: string }; token: string };
    };
    assert.equal(body.success, true);
    assert.equal(body.data.user.email, 'jordan.lee@campus.edu');
    assert.equal(body.data.user.role, 'student');
    assert.equal(body.data.user.initials, 'JL');
    assert.equal(body.data.user.password_hash, undefined);
    assert.ok(body.data.token.length > 20);

    // Duplicate email rejected with 409
    const dupRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Jordan Duplicate',
        email: 'jordan.lee@campus.edu',
        password: 'Password123',
      }),
    });
    assert.equal(dupRes.status, 409);
    const dupBody = (await dupRes.json()) as { error: { code: string } };
    assert.equal(dupBody.error.code, 'EMAIL_ALREADY_EXISTS');
  });

  it('rejects weak passwords and invalid registration fields', async () => {
    const { baseUrl } = await startServer();

    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'A',
        email: 'not-an-email',
        password: 'short',
      }),
    });
    assert.equal(res.status, 400);
    const body = (await res.json()) as {
      error: { code: string; details: { fields: Record<string, string> } };
    };
    assert.equal(body.error.code, 'VALIDATION_ERROR');
    assert.ok(body.error.details.fields.name);
    assert.ok(body.error.details.fields.email);
    assert.ok(body.error.details.fields.password);
  });

  it('supports login, role verification, profile update, password change, sessions, and logout', async () => {
    const { baseUrl } = await startServer();

    // Register user
    await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alex Morgan',
        email: 'alex@campus.edu',
        password: 'Password123',
      }),
    });

    // Wrong password -> 401
    const badLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alex@campus.edu', password: 'WrongPassword1' }),
    });
    assert.equal(badLogin.status, 401);

    // Role mismatch -> 403
    const mismatchLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'alex@campus.edu',
        password: 'Password123',
        role: 'admin',
      }),
    });
    assert.equal(mismatchLogin.status, 403);

    // Valid login (session 1 & session 2)
    const login1 = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alex@campus.edu', password: 'Password123', remember: true }),
    });
    assert.equal(login1.status, 200);
    const token1 = ((await login1.json()) as { data: { token: string } }).data.token;

    const login2 = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alex@campus.edu', password: 'Password123' }),
    });
    const token2 = ((await login2.json()) as { data: { token: string } }).data.token;

    // GET /auth/me without token -> 401
    const unauthMe = await fetch(`${baseUrl}/auth/me`);
    assert.equal(unauthMe.status, 401);

    // GET /auth/me with Bearer token -> 200
    const meRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(meRes.status, 200);

    // PATCH /auth/me disallowed field -> 400
    const badPatch = await fetch(`${baseUrl}/auth/me`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({ role: 'admin' }),
    });
    assert.equal(badPatch.status, 400);

    // PATCH /auth/me valid update -> updates name and initials
    const patchRes = await fetch(`${baseUrl}/auth/me`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({ name: 'Alexandra Rivera', phone: '+1 555-0199' }),
    });
    assert.equal(patchRes.status, 200);
    const patchBody = (await patchRes.json()) as {
      data: { user: { name: string; initials: string; phone: string } };
    };
    assert.equal(patchBody.data.user.name, 'Alexandra Rivera');
    assert.equal(patchBody.data.user.initials, 'AR');
    assert.equal(patchBody.data.user.phone, '+1 555-0199');

    // Change password with token1 -> revokes token2
    const pwRes = await fetch(`${baseUrl}/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({ currentPassword: 'Password123', newPassword: 'NewPassword456' }),
    });
    assert.equal(pwRes.status, 200);
    const pwBody = (await pwRes.json()) as { data: { revokedSessions: number } };
    assert.ok(pwBody.data.revokedSessions >= 1);

    // token2 is now invalid
    const revokedCheck = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${token2}` },
    });
    assert.equal(revokedCheck.status, 401);

    // token1 is still valid
    const stillValid = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(stillValid.status, 200);

    // Logout revokes token1
    const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(logoutRes.status, 200);

    const afterLogout = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(afterLogout.status, 401);
  });

  it('enforces RBAC on /users endpoints and revokes sessions on account deactivation', async () => {
    const { baseUrl, database } = await startServer();
    const adminId = await seedAdmin(database);

    // Admin login
    const adminLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@campus.edu', password: 'AdminPassword1' }),
    });
    const adminToken = ((await adminLogin.json()) as { data: { token: string } }).data.token;

    // Admin creates a staff user
    const createStaffRes = await fetch(`${baseUrl}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Marcus Reynolds',
        email: 'mreynolds@campus.edu',
        password: 'StaffPassword1',
        role: 'staff',
        departmentId: 'dept-elec',
        departmentLabel: 'Electrical Services',
      }),
    });
    assert.equal(createStaffRes.status, 201);
    const staffUser = ((await createStaffRes.json()) as { data: { user: { id: string } } }).data.user;

    // Staff login
    const staffLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'mreynolds@campus.edu', password: 'StaffPassword1' }),
    });
    const staffToken = ((await staffLogin.json()) as { data: { token: string } }).data.token;

    // Staff cannot list users -> 403
    const forbiddenList = await fetch(`${baseUrl}/users`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    assert.equal(forbiddenList.status, 403);

    // Staff cannot view another user's profile -> 403
    const forbiddenGet = await fetch(`${baseUrl}/users/${adminId}`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    assert.equal(forbiddenGet.status, 403);

    // Staff can view own profile -> 200
    const selfGet = await fetch(`${baseUrl}/users/${staffUser.id}`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    assert.equal(selfGet.status, 200);

    // Admin lists users filtered by role=staff
    const listRes = await fetch(`${baseUrl}/users?role=staff`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listRes.status, 200);
    const listBody = (await listRes.json()) as { data: { items: Array<{ id: string }>; total: number } };
    assert.equal(listBody.data.total, 1);
    assert.equal(listBody.data.items[0]?.id, staffUser.id);

    // Admin cannot deactivate self -> 400
    const selfDeact = await fetch(`${baseUrl}/users/${adminId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isActive: false }),
    });
    assert.equal(selfDeact.status, 400);

    // Admin deactivates staff -> immediately revokes staff session
    const deactRes = await fetch(`${baseUrl}/users/${staffUser.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isActive: false }),
    });
    assert.equal(deactRes.status, 200);

    const staffAfterDeact = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    assert.equal(staffAfterDeact.status, 401);

    // Deactivated staff cannot log back in -> 403
    const relogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'mreynolds@campus.edu', password: 'StaffPassword1' }),
    });
    assert.equal(relogin.status, 403);
  });

  it('rate-limits repeated auth attempts', async () => {
    const { baseUrl } = await startServer({ authRateLimitMax: 2 });

    const r1 = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@campus.edu', password: 'Password1' }),
    });
    assert.equal(r1.status, 401);

    const r2 = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@campus.edu', password: 'Password1' }),
    });
    assert.equal(r2.status, 401);

    const r3 = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@campus.edu', password: 'Password1' }),
    });
    assert.equal(r3.status, 429);
  });
});
