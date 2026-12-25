import crypto from 'node:crypto';
import { ConflictError, ForbiddenError, NotFoundError } from '../../common/errors.js';
import type { Logger } from '../../common/logger.js';
import { toPublicUser, type PublicUser } from '../users/users.types.js';
import type { DepartmentsRepository } from './departments.repository.js';
import {
  toDepartmentDto,
  toWorkloadPolicyDto,
  type DepartmentDto,
  type WorkloadPolicyDto,
} from './departments.types.js';
import type {
  CreateDepartmentInput,
  UpdateDepartmentInput,
  UpdatePolicyInput,
} from './departments.validation.js';

export class DepartmentsService {
  private readonly logger: Logger;

  constructor(
    private readonly repo: DepartmentsRepository,
    logger: Logger,
  ) {
    this.logger = logger.child({ component: 'departments-service' });
  }

  public listDepartments(includeInactive = false): DepartmentDto[] {
    return this.repo.list(includeInactive).map(toDepartmentDto);
  }

  public getDepartmentById(id: string): DepartmentDto {
    const row = this.repo.findById(id);
    if (!row) {
      throw new NotFoundError('Department not found');
    }
    return toDepartmentDto(row);
  }

  public createDepartment(input: CreateDepartmentInput, actorId: string): DepartmentDto {
    const existing = this.repo.findByName(input.name);
    if (existing) {
      throw new ConflictError(
        `Department "${input.name}" already exists`,
        'DEPARTMENT_ALREADY_EXISTS',
      );
    }

    const row = this.repo.create({
      id: `dept-${crypto.randomUUID().slice(0, 8)}`,
      name: input.name,
      shortName: input.shortName,
      leadName: input.leadName,
      extension: input.extension,
      dispatchEmail: input.dispatchEmail,
      staffCount: input.staffCount,
      workloadThreshold: input.workloadThreshold,
      categories: input.categories,
      now: new Date().toISOString(),
    });

    this.logger.info('Created department', { actorId, departmentId: row.id });
    return toDepartmentDto(row);
  }

  public updateDepartment(
    id: string,
    input: UpdateDepartmentInput,
    actorId: string,
  ): DepartmentDto {
    const existing = this.repo.findById(id);
    if (!existing) {
      throw new NotFoundError('Department not found');
    }

    if (input.name && input.name.toLowerCase() !== existing.name.toLowerCase()) {
      const conflict = this.repo.findByName(input.name);
      if (conflict && conflict.id !== id) {
        throw new ConflictError(
          `Department "${input.name}" already exists`,
          'DEPARTMENT_ALREADY_EXISTS',
        );
      }
    }

    const updated = this.repo.update(id, {
      ...input,
      updatedAt: new Date().toISOString(),
    });
    if (!updated) {
      throw new NotFoundError('Department not found');
    }

    this.logger.info('Updated department', { actorId, departmentId: id });
    return toDepartmentDto(updated);
  }

  public getDepartmentRoster(departmentId: string, actor: PublicUser): PublicUser[] {
    const dept = this.repo.findById(departmentId);
    if (!dept) {
      throw new NotFoundError('Department not found');
    }

    if (actor.role === 'student') {
      throw new ForbiddenError('Students cannot view department staff rosters');
    }

    if (actor.role === 'staff' && actor.departmentId !== departmentId) {
      throw new ForbiddenError('Staff can only view their own department roster');
    }

    return this.repo.findRoster(departmentId).map(toPublicUser);
  }

  public getPolicy(): WorkloadPolicyDto {
    return toWorkloadPolicyDto(this.repo.getPolicy());
  }

  public updatePolicy(input: UpdatePolicyInput, actorId: string): WorkloadPolicyDto {
    const row = this.repo.updatePolicy(
      input.defaultTicketCeiling,
      input.autoEscalationRule,
      new Date().toISOString(),
    );
    this.logger.info('Updated global workload policy', { actorId });
    return toWorkloadPolicyDto(row);
  }
}
