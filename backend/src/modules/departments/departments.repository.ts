import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { UserRow } from '../users/users.types.js';
import type {
  DepartmentRow,
  ReportCategory,
  WorkloadPolicyRow,
} from './departments.types.js';

export interface CreateDepartmentData {
  id: string;
  name: string;
  shortName: string;
  leadName: string;
  extension: string;
  dispatchEmail: string;
  staffCount: number;
  workloadThreshold: number;
  avgResolveHours?: number;
  categories: ReportCategory[];
  now: string;
}

export interface UpdateDepartmentData {
  name?: string;
  shortName?: string;
  leadName?: string;
  extension?: string;
  dispatchEmail?: string;
  staffCount?: number;
  workloadThreshold?: number;
  categories?: ReportCategory[];
  isActive?: boolean;
  updatedAt: string;
}

const DEFAULT_POLICY: Omit<WorkloadPolicyRow, 'updated_at'> = {
  id: 1,
  default_ticket_ceiling: 12,
  auto_escalation_rule: 'Route to secondary squad after 48h',
};

export class DepartmentsRepository {
  constructor(private readonly db: DatabaseSync) {}

  public list(includeInactive = false): DepartmentRow[] {
    if (includeInactive) {
      return this.db
        .prepare('SELECT * FROM departments ORDER BY name ASC')
        .all() as unknown as DepartmentRow[];
    }
    return this.db
      .prepare('SELECT * FROM departments WHERE is_active = 1 ORDER BY name ASC')
      .all() as unknown as DepartmentRow[];
  }

  public findById(id: string): DepartmentRow | null {
    const row = this.db
      .prepare('SELECT * FROM departments WHERE id = ?')
      .get(id) as DepartmentRow | undefined;
    return row ?? null;
  }

  public findByName(name: string): DepartmentRow | null {
    const row = this.db
      .prepare('SELECT * FROM departments WHERE name = ? COLLATE NOCASE')
      .get(name) as DepartmentRow | undefined;
    return row ?? null;
  }

  public create(data: CreateDepartmentData): DepartmentRow {
    this.db
      .prepare(
        `INSERT INTO departments (
          id, name, short_name, lead_name, extension, dispatch_email,
          staff_count, workload_threshold, avg_resolve_hours, categories_json,
          is_active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      )
      .run(
        data.id,
        data.name,
        data.shortName,
        data.leadName,
        data.extension,
        data.dispatchEmail,
        data.staffCount,
        data.workloadThreshold,
        data.avgResolveHours ?? 12.0,
        JSON.stringify(data.categories),
        data.now,
        data.now,
      );

    const created = this.findById(data.id);
    if (!created) {
      throw new Error('Failed to retrieve newly created department');
    }
    return created;
  }

  public update(id: string, updates: UpdateDepartmentData): DepartmentRow | null {
    const fields: string[] = [];
    const params: SQLInputValue[] = [];

    if (updates.name !== undefined) {
      fields.push('name = ?');
      params.push(updates.name);
    }
    if (updates.shortName !== undefined) {
      fields.push('short_name = ?');
      params.push(updates.shortName);
    }
    if (updates.leadName !== undefined) {
      fields.push('lead_name = ?');
      params.push(updates.leadName);
    }
    if (updates.extension !== undefined) {
      fields.push('extension = ?');
      params.push(updates.extension);
    }
    if (updates.dispatchEmail !== undefined) {
      fields.push('dispatch_email = ?');
      params.push(updates.dispatchEmail);
    }
    if (updates.staffCount !== undefined) {
      fields.push('staff_count = ?');
      params.push(updates.staffCount);
    }
    if (updates.workloadThreshold !== undefined) {
      fields.push('workload_threshold = ?');
      params.push(updates.workloadThreshold);
    }
    if (updates.categories !== undefined) {
      fields.push('categories_json = ?');
      params.push(JSON.stringify(updates.categories));
    }
    if (updates.isActive !== undefined) {
      fields.push('is_active = ?');
      params.push(updates.isActive ? 1 : 0);
    }

    fields.push('updated_at = ?');
    params.push(updates.updatedAt);
    params.push(id);

    const result = this.db
      .prepare(`UPDATE departments SET ${fields.join(', ')} WHERE id = ?`)
      .run(...params);

    if (result.changes === 0) {
      return null;
    }
    return this.findById(id);
  }

  public findRoster(departmentId: string): UserRow[] {
    return this.db
      .prepare(
        `SELECT * FROM users
        WHERE role = 'staff' AND department_id = ? AND is_active = 1
        ORDER BY name ASC`,
      )
      .all(departmentId) as unknown as UserRow[];
  }

  public getPolicy(): WorkloadPolicyRow {
    const existing = this.db
      .prepare('SELECT * FROM workload_policy WHERE id = 1')
      .get() as WorkloadPolicyRow | undefined;
    if (existing) {
      return existing;
    }

    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT OR IGNORE INTO workload_policy (id, default_ticket_ceiling, auto_escalation_rule, updated_at)
        VALUES (?, ?, ?, ?)`,
      )
      .run(
        DEFAULT_POLICY.id,
        DEFAULT_POLICY.default_ticket_ceiling,
        DEFAULT_POLICY.auto_escalation_rule,
        now,
      );

    return this.db
      .prepare('SELECT * FROM workload_policy WHERE id = 1')
      .get() as unknown as WorkloadPolicyRow;
  }

  public updatePolicy(
    defaultTicketCeiling: number,
    autoEscalationRule: string,
    updatedAt: string,
  ): WorkloadPolicyRow {
    this.db
      .prepare(
        `INSERT INTO workload_policy (id, default_ticket_ceiling, auto_escalation_rule, updated_at)
        VALUES (1, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          default_ticket_ceiling = excluded.default_ticket_ceiling,
          auto_escalation_rule = excluded.auto_escalation_rule,
          updated_at = excluded.updated_at`,
      )
      .run(defaultTicketCeiling, autoEscalationRule, updatedAt);

    return this.getPolicy();
  }
}
