import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { UserRole, UserRow } from './users.types.js';

export interface CreateUserData {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  initials: string;
  departmentId?: string | null;
  departmentLabel?: string;
  title?: string;
  phone?: string;
  extension?: string | null;
  isActive?: boolean;
  now: string;
}

export interface ListUsersFilter {
  role?: UserRole;
  isActive?: boolean;
  search?: string;
  limit: number;
  offset: number;
}

export interface UpdateProfileData {
  name?: string;
  initials?: string;
  phone?: string;
  departmentLabel?: string;
  updatedAt: string;
}

export class UsersRepository {
  constructor(private readonly db: DatabaseSync) {}

  public findById(id: string): UserRow | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(id) as UserRow | undefined;
    return row ?? null;
  }

  public findByEmail(email: string): UserRow | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE')
      .get(email) as UserRow | undefined;
    return row ?? null;
  }

  public countActiveAdmins(): number {
    const row = this.db
      .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND is_active = 1")
      .get() as { count: number };
    return row.count;
  }

  public list(filter: ListUsersFilter): { rows: UserRow[]; total: number } {
    const conditions: string[] = [];
    const params: SQLInputValue[] = [];

    if (filter.role !== undefined) {
      conditions.push('role = ?');
      params.push(filter.role);
    }
    if (filter.isActive !== undefined) {
      conditions.push('is_active = ?');
      params.push(filter.isActive ? 1 : 0);
    }
    if (filter.search !== undefined && filter.search.trim().length > 0) {
      const pattern = `%${filter.search.trim().toLowerCase()}%`;
      conditions.push(
        '(LOWER(name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(department_label) LIKE ?)',
      );
      params.push(pattern, pattern, pattern);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const totalRow = this.db
      .prepare(`SELECT COUNT(*) AS count FROM users ${whereClause}`)
      .get(...params) as { count: number };

    const rows = this.db
      .prepare(
        `SELECT * FROM users ${whereClause} ORDER BY created_at DESC, name ASC LIMIT ? OFFSET ?`,
      )
      .all(...params, filter.limit, filter.offset) as unknown as UserRow[];

    return { rows, total: totalRow.count };
  }

  public create(data: CreateUserData): UserRow {
    this.db
      .prepare(
        `INSERT INTO users (
          id, name, email, password_hash, role, initials,
          department_id, department_label, title, phone, extension,
          is_active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        data.id,
        data.name,
        data.email.toLowerCase(),
        data.passwordHash,
        data.role,
        data.initials,
        data.departmentId ?? null,
        data.departmentLabel ?? '',
        data.title ?? '',
        data.phone ?? '',
        data.extension ?? null,
        data.isActive === false ? 0 : 1,
        data.now,
        data.now,
      );

    const created = this.findById(data.id);
    if (!created) {
      throw new Error('Failed to retrieve newly created user');
    }
    return created;
  }

  public updateProfile(id: string, updates: UpdateProfileData): UserRow | null {
    const fields: string[] = [];
    const params: SQLInputValue[] = [];

    if (updates.name !== undefined) {
      fields.push('name = ?');
      params.push(updates.name);
    }
    if (updates.initials !== undefined) {
      fields.push('initials = ?');
      params.push(updates.initials);
    }
    if (updates.phone !== undefined) {
      fields.push('phone = ?');
      params.push(updates.phone);
    }
    if (updates.departmentLabel !== undefined) {
      fields.push('department_label = ?');
      params.push(updates.departmentLabel);
    }

    fields.push('updated_at = ?');
    params.push(updates.updatedAt);
    params.push(id);

    const result = this.db
      .prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`)
      .run(...params);

    if (result.changes === 0) {
      return null;
    }
    return this.findById(id);
  }

  public updatePasswordHash(id: string, passwordHash: string, updatedAt: string): boolean {
    const result = this.db
      .prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
      .run(passwordHash, updatedAt, id);
    return result.changes > 0;
  }

  public updateStatus(id: string, isActive: boolean, updatedAt: string): UserRow | null {
    const result = this.db
      .prepare('UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?')
      .run(isActive ? 1 : 0, updatedAt, id);
    if (result.changes === 0) {
      return null;
    }
    return this.findById(id);
  }

  public updateRole(id: string, role: UserRole, updatedAt: string): UserRow | null {
    const result = this.db
      .prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ?')
      .run(role, updatedAt, id);
    if (result.changes === 0) {
      return null;
    }
    return this.findById(id);
  }
}
