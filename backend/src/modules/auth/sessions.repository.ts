import type { DatabaseSync } from 'node:sqlite';
import type { UserRow } from '../users/users.types.js';

export interface SessionRow {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: string;
  revoked_at: string | null;
  user_agent: string | null;
  ip_address: string | null;
  created_at: string;
}

export interface CreateSessionData {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface ActiveSessionWithUser {
  session: SessionRow;
  user: UserRow;
}

export class SessionsRepository {
  constructor(private readonly db: DatabaseSync) {}

  public create(data: CreateSessionData): SessionRow {
    this.db
      .prepare(
        `INSERT INTO sessions (
          id, user_id, token_hash, expires_at, revoked_at, user_agent, ip_address, created_at
        ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?)`,
      )
      .run(
        data.id,
        data.userId,
        data.tokenHash,
        data.expiresAt,
        data.userAgent,
        data.ipAddress,
        data.createdAt,
      );

    return {
      id: data.id,
      user_id: data.userId,
      token_hash: data.tokenHash,
      expires_at: data.expiresAt,
      revoked_at: null,
      user_agent: data.userAgent,
      ip_address: data.ipAddress,
      created_at: data.createdAt,
    };
  }

  public findActiveWithUserByTokenHash(
    tokenHash: string,
    nowIso: string,
  ): ActiveSessionWithUser | null {
    const row = this.db
      .prepare(
        `SELECT
          s.id AS s_id,
          s.user_id AS s_user_id,
          s.token_hash AS s_token_hash,
          s.expires_at AS s_expires_at,
          s.revoked_at AS s_revoked_at,
          s.user_agent AS s_user_agent,
          s.ip_address AS s_ip_address,
          s.created_at AS s_created_at,
          u.*
        FROM sessions s
        INNER JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ?
          AND s.revoked_at IS NULL
          AND s.expires_at > ?
          AND u.is_active = 1`,
      )
      .get(tokenHash, nowIso) as (UserRow & Record<string, unknown>) | undefined;

    if (!row) {
      return null;
    }

    const session: SessionRow = {
      id: row.s_id as string,
      user_id: row.s_user_id as string,
      token_hash: row.s_token_hash as string,
      expires_at: row.s_expires_at as string,
      revoked_at: (row.s_revoked_at as string | null) ?? null,
      user_agent: (row.s_user_agent as string | null) ?? null,
      ip_address: (row.s_ip_address as string | null) ?? null,
      created_at: row.s_created_at as string,
    };

    const user: UserRow = {
      id: row.id,
      name: row.name,
      email: row.email,
      password_hash: row.password_hash,
      role: row.role,
      initials: row.initials,
      department_id: row.department_id,
      department_label: row.department_label,
      title: row.title,
      phone: row.phone,
      extension: row.extension,
      is_active: row.is_active,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };

    return { session, user };
  }

  public listActiveByUser(userId: string, nowIso: string): SessionRow[] {
    return this.db
      .prepare(
        `SELECT id, user_id, token_hash, expires_at, revoked_at, user_agent, ip_address, created_at
        FROM sessions
        WHERE user_id = ?
          AND revoked_at IS NULL
          AND expires_at > ?
        ORDER BY created_at DESC`,
      )
      .all(userId, nowIso) as unknown as SessionRow[];
  }

  public revokeById(sessionId: string, nowIso: string): boolean {
    const result = this.db
      .prepare('UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL')
      .run(nowIso, sessionId);
    return result.changes > 0;
  }

  public revokeByIdForUser(sessionId: string, userId: string, nowIso: string): boolean {
    const result = this.db
      .prepare(
        'UPDATE sessions SET revoked_at = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL',
      )
      .run(nowIso, sessionId, userId);
    return result.changes > 0;
  }

  public revokeAllForUser(userId: string, nowIso: string, exceptSessionId?: string): number {
    if (exceptSessionId) {
      const result = this.db
        .prepare(
          `UPDATE sessions
          SET revoked_at = ?
          WHERE user_id = ? AND id != ? AND revoked_at IS NULL`,
        )
        .run(nowIso, userId, exceptSessionId);
      return Number(result.changes);
    }

    const result = this.db
      .prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
      .run(nowIso, userId);
    return Number(result.changes);
  }
}
