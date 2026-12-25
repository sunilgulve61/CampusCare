import { createLogger } from '../common/logger.js';
import { loadConfig } from '../config/env.js';
import { hashPassword } from '../modules/auth/password.js';
import { DepartmentsRepository } from '../modules/departments/departments.repository.js';
import type { ReportCategory } from '../modules/departments/departments.types.js';
import { UsersRepository } from '../modules/users/users.repository.js';
import { computeInitials, type UserRole } from '../modules/users/users.types.js';
import { DatabaseManager } from './connection.js';
import { runMigrations } from './migrator.js';

interface SeedAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId?: string;
  departmentLabel: string;
  title: string;
  phone: string;
  extension?: string;
}

const DEV_ACCOUNTS: readonly SeedAccount[] = [
  {
    id: 'usr-student-1',
    name: 'Alex Morgan',
    email: 'student@campus.edu',
    role: 'student',
    departmentLabel: 'Computer Science · Year 3',
    title: 'Undergraduate Student',
    phone: '+1 (555) 204-8812',
  },
  {
    id: 'usr-student-2',
    name: 'Priya Nair',
    email: 'priya.nair@campus.edu',
    role: 'student',
    departmentLabel: 'Mechanical Engineering · Year 2',
    title: 'Undergraduate Student',
    phone: '+1 (555) 391-4409',
  },
  {
    id: 'usr-staff-1',
    name: 'Marcus Reynolds',
    email: 'mreynolds@campus.edu',
    role: 'staff',
    departmentId: 'dept-elec',
    departmentLabel: 'Electrical Services',
    title: 'Lead Electrical & AV Technician',
    phone: '+1 (555) 382-4812',
    extension: '4812',
  },
  {
    id: 'usr-staff-2',
    name: 'Sarah Jenkins',
    email: 'sjenkins@campus.edu',
    role: 'staff',
    departmentId: 'dept-plumb',
    departmentLabel: 'Plumbing & Infrastructure',
    title: 'Senior Plumbing Specialist',
    phone: '+1 (555) 382-4402',
    extension: '4402',
  },
  {
    id: 'usr-staff-3',
    name: 'Robert Chen',
    email: 'rchen@campus.edu',
    role: 'staff',
    departmentId: 'dept-hvac',
    departmentLabel: 'HVAC & Climate Control',
    title: 'HVAC Systems Lead',
    phone: '+1 (555) 382-4403',
    extension: '4403',
  },
  {
    id: 'usr-staff-4',
    name: 'Arthur Pendelton',
    email: 'apendelton@campus.edu',
    role: 'staff',
    departmentId: 'dept-it',
    departmentLabel: 'IT & Network Infrastructure',
    title: 'Network Support Engineer',
    phone: '+1 (555) 382-4405',
    extension: '4405',
  },
  {
    id: 'usr-staff-5',
    name: 'Elena Rostova',
    email: 'erostova@campus.edu',
    role: 'staff',
    departmentId: 'dept-fac',
    departmentLabel: 'General Facilities',
    title: 'Facilities Coordinator',
    phone: '+1 (555) 382-4404',
    extension: '4404',
  },
  {
    id: 'usr-staff-6',
    name: 'David Miller',
    email: 'dmiller@campus.edu',
    role: 'staff',
    departmentId: 'dept-sec',
    departmentLabel: 'Campus Security & Safety',
    title: 'Safety Operations Officer',
    phone: '+1 (555) 382-4410',
    extension: '4410',
  },
  {
    id: 'usr-admin-1',
    name: 'Claire Bennett',
    email: 'admin@campus.edu',
    role: 'admin',
    departmentLabel: 'Facilities & Campus Operations',
    title: 'Campus Operations Administrator',
    phone: '+1 (555) 382-9100',
    extension: '9100',
  },
];

const DEV_DEPARTMENTS: readonly {
  id: string;
  name: string;
  shortName: string;
  leadName: string;
  extension: string;
  dispatchEmail: string;
  staffCount: number;
  workloadThreshold: number;
  avgResolveHours: number;
  categories: ReportCategory[];
}[] = [
  {
    id: 'dept-elec',
    name: 'Electrical Services',
    shortName: 'Electrical',
    leadName: 'Marcus Reynolds',
    extension: '4401',
    dispatchEmail: 'electrical-desk@campus.edu',
    staffCount: 8,
    workloadThreshold: 10,
    avgResolveHours: 12.5,
    categories: ['Electrical'],
  },
  {
    id: 'dept-plumb',
    name: 'Plumbing & Infrastructure',
    shortName: 'Plumbing',
    leadName: 'Sarah Jenkins',
    extension: '4402',
    dispatchEmail: 'plumbing-desk@campus.edu',
    staffCount: 6,
    workloadThreshold: 12,
    avgResolveHours: 18.2,
    categories: ['Plumbing', 'Sanitation'],
  },
  {
    id: 'dept-hvac',
    name: 'HVAC & Climate Control',
    shortName: 'HVAC',
    leadName: 'Robert Chen',
    extension: '4403',
    dispatchEmail: 'hvac-desk@campus.edu',
    staffCount: 10,
    workloadThreshold: 12,
    avgResolveHours: 24.1,
    categories: ['HVAC'],
  },
  {
    id: 'dept-fac',
    name: 'General Facilities',
    shortName: 'Facilities',
    leadName: 'Elena Rostova',
    extension: '4404',
    dispatchEmail: 'facilities@campus.edu',
    staffCount: 12,
    workloadThreshold: 10,
    avgResolveHours: 14.8,
    categories: ['Carpentry', 'Furniture', 'Sanitation'],
  },
  {
    id: 'dept-it',
    name: 'IT & Network Infrastructure',
    shortName: 'IT & Network',
    leadName: 'Arthur Pendelton',
    extension: '4405',
    dispatchEmail: 'it-support@campus.edu',
    staffCount: 6,
    workloadThreshold: 8,
    avgResolveHours: 8.2,
    categories: ['IT & Network'],
  },
  {
    id: 'dept-sec',
    name: 'Campus Security & Safety',
    shortName: 'Security',
    leadName: 'David Miller',
    extension: '4410',
    dispatchEmail: 'security-desk@campus.edu',
    staffCount: 6,
    workloadThreshold: 8,
    avgResolveHours: 4.5,
    categories: ['Security & Safety'],
  },
];

async function runSeed(): Promise<void> {
  const config = loadConfig();
  const logger = createLogger({ level: config.logLevel, nodeEnv: config.nodeEnv });
  const dbManager = new DatabaseManager({ databasePath: config.databasePath, logger });

  try {
    const db = dbManager.connect();
    runMigrations(db, config.migrationsDir, logger);
    const usersRepo = new UsersRepository(db);
    const departmentsRepo = new DepartmentsRepository(db);
    const now = new Date().toISOString();

    if (config.nodeEnv === 'production') {
      const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
      const adminPassword = process.env.ADMIN_PASSWORD;
      if (!adminEmail || !adminPassword || adminPassword.length < 8) {
        throw new Error(
          'In production, set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) to bootstrap the initial admin account.',
        );
      }
      if (usersRepo.findByEmail(adminEmail)) {
        console.log(`Admin account "${adminEmail}" already exists — skipped.`);
        return;
      }
      const passwordHash = await hashPassword(adminPassword);
      usersRepo.create({
        id: 'usr-admin-bootstrap',
        name: 'CampusCare Administrator',
        email: adminEmail,
        passwordHash,
        role: 'admin',
        initials: 'CA',
        departmentLabel: 'Facilities & Campus Operations',
        title: 'Campus Operations Administrator',
        phone: '',
        isActive: true,
        now,
      });
      console.log(`Created bootstrap admin account: ${adminEmail}`);
      return;
    }

    const devPassword = process.env.SEED_DEFAULT_PASSWORD?.trim() || 'Campus2026';
    const passwordHash = await hashPassword(devPassword);

    let created = 0;
    let skipped = 0;

    for (const account of DEV_ACCOUNTS) {
      if (usersRepo.findByEmail(account.email)) {
        skipped += 1;
        continue;
      }
      usersRepo.create({
        id: account.id,
        name: account.name,
        email: account.email,
        passwordHash,
        role: account.role,
        initials: computeInitials(account.name),
        departmentId: account.departmentId ?? null,
        departmentLabel: account.departmentLabel,
        title: account.title,
        phone: account.phone,
        extension: account.extension ?? null,
        isActive: true,
        now,
      });
      created += 1;
    }

    let deptCreated = 0;
    let deptSkipped = 0;
    for (const dept of DEV_DEPARTMENTS) {
      if (departmentsRepo.findById(dept.id) || departmentsRepo.findByName(dept.name)) {
        deptSkipped += 1;
        continue;
      }
      departmentsRepo.create({ ...dept, now });
      deptCreated += 1;
    }
    departmentsRepo.getPolicy();

    console.log(
      JSON.stringify(
        {
          command: 'seed',
          database: dbManager.targetLabel,
          users: { created, skipped },
          departments: { created: deptCreated, skipped: deptSkipped },
        },
        null,
        2,
      ),
    );
  } finally {
    dbManager.close();
  }
}

runSeed().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
