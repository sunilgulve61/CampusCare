import crypto from 'node:crypto';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../common/errors.js';
import type { Logger } from '../../common/logger.js';
import type { AppConfig } from '../../config/env.js';
import { UsersRepository } from '../users/users.repository.js';
import { computeInitials, toPublicUser, type PublicUser } from '../users/users.types.js';
import { hashPassword, verifyDummyPassword, verifyPassword } from './password.js';
import { SessionsRepository, type SessionRow } from './sessions.repository.js';
import { generateSessionToken, hashSessionToken } from './tokens.js';
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from './validation.js';

export interface SessionMetadata {
  userAgent: string | null;
  ipAddress: string | null;
}

export interface AuthSessionSummary {
  id: string;
  createdAt: string;
  expiresAt: string;
  userAgent: string | null;
  ipAddress: string | null;
  isCurrent: boolean;
}

export interface AuthenticatedContext {
  user: PublicUser;
  sessionId: string;
  sessionCreatedAt: string;
  sessionExpiresAt: string;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
  expiresAt: Date;
  sessionId: string;
}

function toSessionSummary(row: SessionRow, currentSessionId: string): AuthSessionSummary {
  return {
    id: row.id,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    userAgent: row.user_agent,
    ipAddress: row.ip_address,
    isCurrent: row.id === currentSessionId,
  };
}

export class AuthService {
  private readonly logger: Logger;

  constructor(
    private readonly usersRepo: UsersRepository,
    private readonly sessionsRepo: SessionsRepository,
    private readonly config: AppConfig,
    logger: Logger,
  ) {
    this.logger = logger.child({ component: 'auth-service' });
  }

  private computeExpiry(remember: boolean): Date {
    const ms = remember
      ? this.config.sessionRememberDays * 24 * 60 * 60 * 1000
      : this.config.sessionTtlHours * 60 * 60 * 1000;
    return new Date(Date.now() + ms);
  }

  private createSession(
    userId: string,
    remember: boolean,
    metadata: SessionMetadata,
  ): { sessionId: string; token: string; expiresAt: Date } {
    const rawToken = generateSessionToken();
    const tokenHash = hashSessionToken(rawToken);
    const sessionId = `ses_${crypto.randomUUID()}`;
    const expiresAt = this.computeExpiry(remember);

    this.sessionsRepo.create({
      id: sessionId,
      userId,
      tokenHash,
      expiresAt: expiresAt.toISOString(),
      userAgent: metadata.userAgent ? metadata.userAgent.slice(0, 255) : null,
      ipAddress: metadata.ipAddress ? metadata.ipAddress.slice(0, 64) : null,
      createdAt: new Date().toISOString(),
    });

    return { sessionId, token: rawToken, expiresAt };
  }

  public async register(input: RegisterInput, metadata: SessionMetadata): Promise<AuthResult> {
    const existing = this.usersRepo.findByEmail(input.email);
    if (existing) {
      throw new ConflictError(
        'An account with this email already exists',
        'EMAIL_ALREADY_EXISTS',
      );
    }

    const passwordHash = await hashPassword(input.password);
    const now = new Date().toISOString();
    const userId = `usr_${crypto.randomUUID()}`;

    let userRow;
    try {
      userRow = this.usersRepo.create({
        id: userId,
        name: input.name,
        email: input.email,
        passwordHash,
        // Self-registration is strictly locked to the student role.
        role: 'student',
        initials: computeInitials(input.name),
        departmentLabel: input.departmentLabel ?? '',
        title: 'Undergraduate Student',
        phone: input.phone ?? '',
        isActive: true,
        now,
      });
    } catch (error) {
      if (error instanceof Error && /UNIQUE constraint failed/i.test(error.message)) {
        throw new ConflictError(
          'An account with this email already exists',
          'EMAIL_ALREADY_EXISTS',
        );
      }
      throw error;
    }

    const session = this.createSession(userRow.id, false, metadata);
    this.logger.info('Registered new student account', { userId: userRow.id });

    return {
      user: toPublicUser(userRow),
      token: session.token,
      expiresAt: session.expiresAt,
      sessionId: session.sessionId,
    };
  }

  public async login(input: LoginInput, metadata: SessionMetadata): Promise<AuthResult> {
    const userRow = this.usersRepo.findByEmail(input.email);

    if (!userRow) {
      await verifyDummyPassword(input.password);
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const validPassword = await verifyPassword(input.password, userRow.password_hash);
    if (!validPassword) {
      this.logger.warn('Failed login attempt', { userId: userRow.id });
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    if (userRow.is_active !== 1) {
      throw new ForbiddenError(
        'This account has been deactivated. Contact Campus Operations.',
        'ACCOUNT_DEACTIVATED',
      );
    }

    if (input.role !== undefined && userRow.role !== input.role) {
      throw new ForbiddenError(
        `This account does not have ${input.role} portal access`,
        'ROLE_MISMATCH',
      );
    }

    const session = this.createSession(userRow.id, input.remember, metadata);
    this.logger.info('User signed in', { userId: userRow.id, role: userRow.role });

    return {
      user: toPublicUser(userRow),
      token: session.token,
      expiresAt: session.expiresAt,
      sessionId: session.sessionId,
    };
  }

  public authenticateToken(rawToken: string): AuthenticatedContext | null {
    const tokenHash = hashSessionToken(rawToken);
    const active = this.sessionsRepo.findActiveWithUserByTokenHash(
      tokenHash,
      new Date().toISOString(),
    );
    if (!active) {
      return null;
    }
    return {
      user: toPublicUser(active.user),
      sessionId: active.session.id,
      sessionCreatedAt: active.session.created_at,
      sessionExpiresAt: active.session.expires_at,
    };
  }

  public logout(rawToken: string | null): void {
    if (!rawToken) {
      return;
    }
    const tokenHash = hashSessionToken(rawToken);
    const active = this.sessionsRepo.findActiveWithUserByTokenHash(
      tokenHash,
      new Date().toISOString(),
    );
    if (active) {
      this.sessionsRepo.revokeById(active.session.id, new Date().toISOString());
      this.logger.info('User signed out', { userId: active.user.id });
    }
  }

  public updateCurrentProfile(userId: string, input: UpdateProfileInput): PublicUser {
    const updated = this.usersRepo.updateProfile(userId, {
      ...(input.name !== undefined
        ? { name: input.name, initials: computeInitials(input.name) }
        : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.departmentLabel !== undefined
        ? { departmentLabel: input.departmentLabel }
        : {}),
      updatedAt: new Date().toISOString(),
    });
    if (!updated) {
      throw new NotFoundError('User account not found');
    }
    this.logger.info('User updated profile', { userId });
    return toPublicUser(updated);
  }

  public async changePassword(
    userId: string,
    currentSessionId: string,
    input: ChangePasswordInput,
  ): Promise<{ revokedSessions: number }> {
    const userRow = this.usersRepo.findById(userId);
    if (!userRow) {
      throw new NotFoundError('User account not found');
    }

    const validCurrent = await verifyPassword(input.currentPassword, userRow.password_hash);
    if (!validCurrent) {
      throw new UnauthorizedError('Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
    }

    const newHash = await hashPassword(input.newPassword);
    const now = new Date().toISOString();
    this.usersRepo.updatePasswordHash(userId, newHash, now);
    const revokedSessions = this.sessionsRepo.revokeAllForUser(userId, now, currentSessionId);

    this.logger.info('User changed password', { userId, revokedSessions });
    return { revokedSessions };
  }

  public listSessions(userId: string, currentSessionId: string): AuthSessionSummary[] {
    const rows = this.sessionsRepo.listActiveByUser(userId, new Date().toISOString());
    return rows.map((row) => toSessionSummary(row, currentSessionId));
  }

  public revokeSession(userId: string, sessionId: string): void {
    const revoked = this.sessionsRepo.revokeByIdForUser(
      sessionId,
      userId,
      new Date().toISOString(),
    );
    if (!revoked) {
      throw new NotFoundError('Active session not found');
    }
  }
}
