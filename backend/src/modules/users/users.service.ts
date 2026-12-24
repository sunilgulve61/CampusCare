import crypto from 'node:crypto';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../common/errors.js';
import type { Logger } from '../../common/logger.js';
import { hashPassword } from '../auth/password.js';
import type { SessionsRepository } from '../auth/sessions.repository.js';
import type { AdminCreateUserInput } from '../auth/validation.js';
import type { UsersRepository } from './users.repository.js';
import { computeInitials, toPublicUser, type PublicUser, type UserRole } from './users.types.js';

export interface ListUsersParams {
  role?: UserRole;
  isActive?: boolean;
  search?: string;
  limit: number;
  offset: number;
}

export interface ListUsersResult {
  items: PublicUser[];
  total: number;
  limit: number;
  offset: number;
}

export class UsersService {
  private readonly logger: Logger;

  constructor(
    private readonly usersRepo: UsersRepository,
    private readonly sessionsRepo: SessionsRepository,
    logger: Logger,
  ) {
    this.logger = logger.child({ component: 'users-service' });
  }

  public listUsers(params: ListUsersParams): ListUsersResult {
    const { rows, total } = this.usersRepo.list(params);
    return {
      items: rows.map(toPublicUser),
      total,
      limit: params.limit,
      offset: params.offset,
    };
  }

  public getUserById(targetUserId: string, actor: PublicUser): PublicUser {
    if (actor.role !== 'admin' && actor.id !== targetUserId) {
      throw new ForbiddenError('You can only view your own user profile');
    }

    const row = this.usersRepo.findById(targetUserId);
    if (!row) {
      throw new NotFoundError('User not found');
    }
    return toPublicUser(row);
  }

  public async createUser(input: AdminCreateUserInput, actorId: string): Promise<PublicUser> {
    const existing = this.usersRepo.findByEmail(input.email);
    if (existing) {
      throw new ConflictError(
        'An account with this email already exists',
        'EMAIL_ALREADY_EXISTS',
      );
    }

    const passwordHash = await hashPassword(input.password);
    const now = new Date().toISOString();
    const defaultTitle =
      input.role === 'admin'
        ? 'Campus Operations Administrator'
        : input.role === 'staff'
          ? 'Maintenance Staff'
          : 'Undergraduate Student';

    const row = this.usersRepo.create({
      id: `usr_${crypto.randomUUID()}`,
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
      initials: computeInitials(input.name),
      departmentId: input.departmentId ?? null,
      departmentLabel: input.departmentLabel ?? '',
      title: input.title ?? defaultTitle,
      phone: input.phone ?? '',
      extension: input.extension ?? null,
      isActive: true,
      now,
    });

    this.logger.info('Admin created user account', {
      actorId,
      createdUserId: row.id,
      role: row.role,
    });
    return toPublicUser(row);
  }

  public updateUserStatus(
    targetUserId: string,
    isActive: boolean,
    actorId: string,
  ): PublicUser {
    const existing = this.usersRepo.findById(targetUserId);
    if (!existing) {
      throw new NotFoundError('User not found');
    }

    if (!isActive && targetUserId === actorId) {
      throw new BadRequestError('You cannot deactivate your own account', {
        code: 'CANNOT_DEACTIVATE_SELF',
      });
    }

    if (
      !isActive &&
      existing.role === 'admin' &&
      existing.is_active === 1 &&
      this.usersRepo.countActiveAdmins() <= 1
    ) {
      throw new BadRequestError('Cannot deactivate the last active administrator');
    }

    const now = new Date().toISOString();
    const updated = this.usersRepo.updateStatus(targetUserId, isActive, now);
    if (!updated) {
      throw new NotFoundError('User not found');
    }

    if (!isActive) {
      this.sessionsRepo.revokeAllForUser(targetUserId, now);
    }

    this.logger.info('Admin updated user active status', {
      actorId,
      targetUserId,
      isActive,
    });
    return toPublicUser(updated);
  }

  public updateUserRole(targetUserId: string, role: UserRole, actorId: string): PublicUser {
    const existing = this.usersRepo.findById(targetUserId);
    if (!existing) {
      throw new NotFoundError('User not found');
    }

    if (targetUserId === actorId && role !== 'admin') {
      throw new BadRequestError('You cannot remove your own administrator role');
    }

    if (
      existing.role === 'admin' &&
      role !== 'admin' &&
      existing.is_active === 1 &&
      this.usersRepo.countActiveAdmins() <= 1
    ) {
      throw new BadRequestError('Cannot demote the last active administrator');
    }

    const updated = this.usersRepo.updateRole(targetUserId, role, new Date().toISOString());
    if (!updated) {
      throw new NotFoundError('User not found');
    }

    this.logger.info('Admin updated user role', {
      actorId,
      targetUserId,
      previousRole: existing.role,
      nextRole: role,
    });
    return toPublicUser(updated);
  }
}
