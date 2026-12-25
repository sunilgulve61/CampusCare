import assert from 'node:assert/strict';
import http from 'node:http';
import { afterEach, describe, it } from 'node:test';
import { createApp } from '../../src/app.js';
import { createLogger } from '../../src/common/logger.js';
import { loadConfig } from '../../src/config/env.js';
import { DatabaseManager } from '../../src/database/connection.js';
import { runMigrations } from '../../src/database/migrator.js';
import { hashPassword } from '../../src/modules/auth/password.js';
import { DepartmentsRepository } from '../../src/modules/departments/departments.repository.js';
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
  if (!address || typeof address === 'string') throw new Error('Expected TCP address');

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

async function seedUserAndLogin(
  baseUrl: string,
  database: DatabaseManager,
  user: { id: string; name: string; email: string; role: 'student' | 'staff' | 'admin'; departmentId?: string },
): Promise<string> {
  const repo = new UsersRepository(database.getConnection());
  const hash = await hashPassword('Password123');
  repo.create({
    id: user.id,
    name: user.name,
    email: user.email,
    passwordHash: hash,
    role: user.role,
    initials: user.name.slice(0, 2).toUpperCase(),
    departmentId: user.departmentId ?? null,
    departmentLabel: 'Campus',
    title: user.role,
    phone: '',
    isActive: true,
    now: new Date().toISOString(),
  });
  const res = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: user.email, password: 'Password123' }),
  });
  return ((await res.json()) as { data: { token: string } }).data.token;
}

afterEach(async () => {
  while (handles.length > 0) {
    const h = handles.pop();
    if (h) await h.close();
  }
});

describe('Module 3: Problem Reports, Assignments & Status History API', () => {
  it('runs the full CampusCare lifecycle: submit -> assign -> update status -> comment -> close', async () => {
    const { baseUrl, database } = await startServer();

    const deptRepo = new DepartmentsRepository(database.getConnection());
    deptRepo.create({
      id: 'dept-elec',
      name: 'Electrical Services',
      shortName: 'Electrical',
      leadName: 'Marcus Reynolds',
      extension: '4401',
      dispatchEmail: 'electrical@campus.edu',
      staffCount: 4,
      workloadThreshold: 10,
      categories: ['Electrical'],
      now: new Date().toISOString(),
    });

    const studentToken = await seedUserAndLogin(baseUrl, database, {
      id: 'usr-s1',
      name: 'Alex Morgan',
      email: 'student@campus.edu',
      role: 'student',
    });
    const otherStudentToken = await seedUserAndLogin(baseUrl, database, {
      id: 'usr-s2',
      name: 'Priya Nair',
      email: 'priya@campus.edu',
      role: 'student',
    });
    const staffToken = await seedUserAndLogin(baseUrl, database, {
      id: 'usr-staff1',
      name: 'Marcus Reynolds',
      email: 'staff@campus.edu',
      role: 'staff',
      departmentId: 'dept-elec',
    });
    const adminToken = await seedUserAndLogin(baseUrl, database, {
      id: 'usr-admin1',
      name: 'Claire Bennett',
      email: 'admin@campus.edu',
      role: 'admin',
    });

    // 1. Student creates report
    const createRes = await fetch(`${baseUrl}/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        title: 'Broken ceiling fan in Room 204',
        category: 'Electrical',
        priority: 'High',
        description: 'The rear ceiling fan stopped working during class.',
        location: 'Block A, Room 204',
        buildingZone: 'North Quad',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = ((await createRes.json()) as {
      data: { report: { id: string; trackingNumber: string; status: string; history: unknown[] } };
    }).data.report;
    assert.equal(created.status, 'Pending');
    assert.match(created.trackingNumber, /^#CC-\d{4}-/);
    assert.equal(created.history.length, 1);

    // 2. Other student cannot view someone else's report -> 403
    const forbiddenView = await fetch(`${baseUrl}/reports/${created.id}`, {
      headers: { Authorization: `Bearer ${otherStudentToken}` },
    });
    assert.equal(forbiddenView.status, 403);

    // 3. Student cannot assign report -> 403
    const forbiddenAssign = await fetch(`${baseUrl}/reports/${created.id}/assign`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({ departmentId: 'dept-elec' }),
    });
    assert.equal(forbiddenAssign.status, 403);

    // 4. Admin assigns report to Electrical Services (auto-picks staff member)
    const assignRes = await fetch(`${baseUrl}/reports/${created.id}/assign`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ departmentId: 'dept-elec' }),
    });
    assert.equal(assignRes.status, 200);
    const assigned = ((await assignRes.json()) as {
      data: { report: { status: string; assignedDepartmentId: string; assignedStaffId: string; history: unknown[] } };
    }).data.report;
    assert.equal(assigned.status, 'Assigned');
    assert.equal(assigned.assignedDepartmentId, 'dept-elec');
    assert.equal(assigned.assignedStaffId, 'usr-staff1');
    assert.equal(assigned.history.length, 2);

    // 5. Staff updates status to Solved
    const statusRes = await fetch(`${baseUrl}/reports/${created.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({ status: 'Solved', note: 'Replaced capacitor and tested fan.' }),
    });
    assert.equal(statusRes.status, 200);
    const solved = ((await statusRes.json()) as {
      data: { report: { status: string; progress: number; history: unknown[] } };
    }).data.report;
    assert.equal(solved.status, 'Solved');
    assert.equal(solved.progress, 100);
    assert.equal(solved.history.length, 3);

    // 6. Reporter adds a thank-you comment
    const commentRes = await fetch(`${baseUrl}/reports/${created.id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({ message: 'Confirmed, it works smoothly now!' }),
    });
    assert.equal(commentRes.status, 201);
    const commented = ((await commentRes.json()) as {
      data: { report: { comments: Array<{ message: string }> } };
    }).data.report;
    assert.equal(commented.comments.length, 1);

    // 7. Admin bulk-closes the solved report; history is preserved
    const closeRes = await fetch(`${baseUrl}/reports/bulk-close`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ reportIds: [created.id] }),
    });
    assert.equal(closeRes.status, 200);
    const closedItems = ((await closeRes.json()) as {
      data: { items: Array<{ status: string; history: unknown[] }> };
    }).data.items;
    assert.equal(closedItems.length, 1);
    assert.equal(closedItems[0]?.status, 'Closed');
    assert.equal(closedItems[0]?.history.length, 4);
  });
});
