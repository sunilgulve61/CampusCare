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

async function startServer(): Promise<TestHandle> {
  const config = loadConfig({
    NODE_ENV: 'test',
    DATABASE_PATH: ':memory:',
    CORS_ORIGIN: 'http://localhost:3000',
    LOG_LEVEL: 'silent',
    AUTH_RATE_LIMIT_MAX: '50',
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

async function seedAndLogin(
  baseUrl: string,
  database: DatabaseManager,
  user: {
    id: string;
    name: string;
    email: string;
    password: string;
    role: 'student' | 'staff' | 'admin';
    departmentId?: string;
  },
): Promise<string> {
  const repo = new UsersRepository(database.getConnection());
  const hash = await hashPassword(user.password);
  repo.create({
    id: user.id,
    name: user.name,
    email: user.email,
    passwordHash: hash,
    role: user.role,
    initials: user.name.slice(0, 2).toUpperCase(),
    departmentId: user.departmentId ?? null,
    departmentLabel: 'Test Dept',
    title: user.role,
    phone: '',
    isActive: true,
    now: new Date().toISOString(),
  });

  const res = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: user.email, password: user.password }),
  });
  const body = (await res.json()) as { data: { token: string } };
  return body.data.token;
}

afterEach(async () => {
  while (handles.length > 0) {
    const h = handles.pop();
    if (h) await h.close();
  }
});

describe('Module 2: Departments & Policy API', () => {
  it('requires authentication on all department endpoints', async () => {
    const { baseUrl } = await startServer();
    const res = await fetch(`${baseUrl}/departments`);
    assert.equal(res.status, 401);
  });

  it('supports admin CRUD, duplicate name conflict, and workload policy updates', async () => {
    const { baseUrl, database } = await startServer();
    const adminToken = await seedAndLogin(baseUrl, database, {
      id: 'usr-admin',
      name: 'Claire Bennett',
      email: 'admin@campus.edu',
      password: 'Password123',
      role: 'admin',
    });

    // Create department
    const createRes = await fetch(`${baseUrl}/departments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Grounds & Landscaping',
        leadName: 'Jordan Patel',
        extension: '4420',
        dispatchEmail: 'grounds@campus.edu',
        staffCount: 5,
        workloadThreshold: 10,
        categories: ['Carpentry'],
      }),
    });
    assert.equal(createRes.status, 201);
    const created = ((await createRes.json()) as { data: { department: { id: string; name: string } } }).data.department;
    assert.equal(created.name, 'Grounds & Landscaping');

    // Duplicate name -> 409
    const dupRes = await fetch(`${baseUrl}/departments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'grounds & landscaping',
        leadName: 'Other Lead',
        dispatchEmail: 'other@campus.edu',
      }),
    });
    assert.equal(dupRes.status, 409);

    // Update department limits
    const patchRes = await fetch(`${baseUrl}/departments/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ staffCount: 7, workloadThreshold: 14 }),
    });
    assert.equal(patchRes.status, 200);
    const updated = ((await patchRes.json()) as {
      data: { department: { staffCount: number; workloadThreshold: number } };
    }).data.department;
    assert.equal(updated.staffCount, 7);
    assert.equal(updated.workloadThreshold, 14);

    // Global policy update
    const policyRes = await fetch(`${baseUrl}/departments/policy`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        defaultTicketCeiling: 16,
        autoEscalationRule: 'Notify supervisor immediately',
      }),
    });
    assert.equal(policyRes.status, 200);
    const policyBody = (await policyRes.json()) as {
      data: { policy: { defaultTicketCeiling: number; autoEscalationRule: string } };
    };
    assert.equal(policyBody.data.policy.defaultTicketCeiling, 16);
    assert.equal(policyBody.data.policy.autoEscalationRule, 'Notify supervisor immediately');
  });

  it('enforces RBAC for department mutations and roster access', async () => {
    const { baseUrl, database } = await startServer();
    const adminToken = await seedAndLogin(baseUrl, database, {
      id: 'usr-admin',
      name: 'Claire Bennett',
      email: 'admin@campus.edu',
      password: 'Password123',
      role: 'admin',
    });

    const createRes = await fetch(`${baseUrl}/departments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Electrical Services',
        leadName: 'Marcus Reynolds',
        extension: '4401',
        dispatchEmail: 'electrical@campus.edu',
        staffCount: 4,
        workloadThreshold: 10,
        categories: ['Electrical'],
      }),
    });
    const deptId = ((await createRes.json()) as { data: { department: { id: string } } }).data.department.id;

    const studentToken = await seedAndLogin(baseUrl, database, {
      id: 'usr-student',
      name: 'Alex Morgan',
      email: 'student@campus.edu',
      password: 'Password123',
      role: 'student',
    });
    const staffToken = await seedAndLogin(baseUrl, database, {
      id: 'usr-staff',
      name: 'Marcus Reynolds',
      email: 'staff@campus.edu',
      password: 'Password123',
      role: 'staff',
      departmentId: deptId,
    });

    // Student can list departments, cannot create or view roster
    assert.equal(
      (await fetch(`${baseUrl}/departments`, { headers: { Authorization: `Bearer ${studentToken}` } })).status,
      200,
    );
    assert.equal(
      (
        await fetch(`${baseUrl}/departments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
          body: JSON.stringify({
            name: 'Unauthorized Dept',
            leadName: 'No One',
            dispatchEmail: 'no@campus.edu',
          }),
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(`${baseUrl}/departments/${deptId}/roster`, {
          headers: { Authorization: `Bearer ${studentToken}` },
        })
      ).status,
      403,
    );

    // Staff in department can view own roster
    const rosterRes = await fetch(`${baseUrl}/departments/${deptId}/roster`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    assert.equal(rosterRes.status, 200);
    const rosterBody = (await rosterRes.json()) as { data: { items: Array<{ id: string }> } };
    assert.equal(rosterBody.data.items.length, 1);
    assert.equal(rosterBody.data.items[0]?.id, 'usr-staff');
  });
});
