import crypto from 'node:crypto';
import { ForbiddenError, NotFoundError } from '../../common/errors.js';
import type { Logger } from '../../common/logger.js';
import type { DepartmentsRepository } from '../departments/departments.repository.js';
import type { ReportCategory } from '../departments/departments.types.js';
import type { UsersRepository } from '../users/users.repository.js';
import type { PublicUser } from '../users/users.types.js';
import type { ReportsRepository } from './reports.repository.js';
import type {
  CampusReportDto,
  ReportPriority,
  ReportStatus,
} from './reports.types.js';
import type { CreateReportInput, PhotoInput } from './reports.validation.js';

export class ReportsService {
  private readonly logger: Logger;

  constructor(
    private readonly reportsRepo: ReportsRepository,
    private readonly departmentsRepo: DepartmentsRepository,
    private readonly usersRepo: UsersRepository,
    logger: Logger,
  ) {
    this.logger = logger.child({ component: 'reports-service' });
  }

  private assertCanView(report: CampusReportDto, actor: PublicUser): void {
    if (actor.role === 'admin') return;
    if (actor.role === 'student' && report.reporterId === actor.id) return;
    if (
      actor.role === 'staff' &&
      (report.assignedStaffId === actor.id ||
        (actor.departmentId && report.assignedDepartmentId === actor.departmentId))
    ) {
      return;
    }
    throw new ForbiddenError('You do not have permission to access this report');
  }

  private assertCanUpdateStatus(report: CampusReportDto, actor: PublicUser): void {
    if (actor.role === 'admin') return;
    if (
      actor.role === 'staff' &&
      (report.assignedStaffId === actor.id ||
        (actor.departmentId && report.assignedDepartmentId === actor.departmentId))
    ) {
      return;
    }
    throw new ForbiddenError('Only assigned staff or administrators can update report status');
  }

  private generateTrackingNumber(): string {
    const year = new Date().getFullYear();
    const seq = 8950 + this.reportsRepo.countAll() + 1;
    const suffix = crypto.randomBytes(1).toString('hex').toUpperCase();
    return `#CC-${year}-${seq}${suffix}`;
  }

  public listReports(
    actor: PublicUser,
    query: {
      status?: ReportStatus;
      category?: ReportCategory;
      priority?: ReportPriority;
      departmentId?: string;
      search?: string;
    },
  ): CampusReportDto[] {
    return this.reportsRepo.list({
      ...(actor.role === 'student' ? { reporterId: actor.id } : {}),
      ...(actor.role === 'staff'
        ? {
            staffScope: {
              userId: actor.id,
              ...(actor.departmentId ? { departmentId: actor.departmentId } : {}),
            },
          }
        : {}),
      ...(actor.role === 'admin' && query.departmentId
        ? { assignedDepartmentId: query.departmentId }
        : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.search ? { search: query.search } : {}),
    });
  }

  public getReportById(reportId: string, actor: PublicUser): CampusReportDto {
    const report = this.reportsRepo.findById(reportId);
    if (!report) {
      throw new NotFoundError('Report not found');
    }
    this.assertCanView(report, actor);
    return report;
  }

  public createReport(input: CreateReportInput, actor: PublicUser): CampusReportDto {
    const now = new Date().toISOString();
    const id = `rpt-${crypto.randomUUID().slice(0, 8)}`;
    const trackingNumber = this.generateTrackingNumber();
    const slaHoursRemaining =
      input.priority === 'High' ? 6 : input.priority === 'Medium' ? 18 : 36;

    const report = this.reportsRepo.create({
      id,
      trackingNumber,
      title: input.title,
      category: input.category,
      description: input.description,
      location: input.location,
      buildingZone: input.buildingZone,
      priority: input.priority,
      reporterId: actor.id,
      reporterName: actor.name,
      reporterEmail: actor.email,
      reporterRole: actor.role,
      slaHoursRemaining,
      now,
      historyId: `h-${crypto.randomUUID().slice(0, 8)}`,
      photos: input.photos.map((p) => ({
        id: p.id ?? `ph-${crypto.randomUUID().slice(0, 8)}`,
        name: p.name,
        dataUrl: p.dataUrl,
        stage: p.stage,
      })),
    });

    this.logger.info('Created problem report', {
      reportId: report.id,
      trackingNumber: report.trackingNumber,
      reporterId: actor.id,
    });
    return report;
  }

  public assignReport(
    reportId: string,
    departmentId: string,
    staffId: string | undefined,
    actor: PublicUser,
    notePrefix = 'Assigned',
  ): CampusReportDto {
    const existing = this.reportsRepo.findById(reportId);
    if (!existing) {
      throw new NotFoundError('Report not found');
    }

    const dept = this.departmentsRepo.findById(departmentId);
    if (!dept) {
      throw new NotFoundError('Department not found');
    }

    let resolvedStaffId: string | null = null;
    let resolvedStaffName: string | null = null;
    if (staffId) {
      const staff = this.usersRepo.findById(staffId);
      if (!staff || staff.role !== 'staff') {
        throw new NotFoundError('Assigned staff member not found');
      }
      resolvedStaffId = staff.id;
      resolvedStaffName = staff.name;
    } else {
      const roster = this.departmentsRepo.findRoster(departmentId);
      if (roster[0]) {
        resolvedStaffId = roster[0].id;
        resolvedStaffName = roster[0].name;
      }
    }

    const nextStatus: ReportStatus =
      existing.status === 'Pending' ? 'Assigned' : existing.status;
    const progress = existing.progress === 0 ? 15 : existing.progress;
    const note = `${notePrefix} to ${dept.name}${resolvedStaffName ? ` (${resolvedStaffName})` : ''}.`;

    const updated = this.reportsRepo.assign({
      reportId,
      departmentId,
      staffId: resolvedStaffId,
      nextStatus,
      progress,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      note,
      historyId: `h-${crypto.randomUUID().slice(0, 8)}`,
      now: new Date().toISOString(),
    });
    if (!updated) {
      throw new NotFoundError('Report not found');
    }

    this.logger.info('Assigned report', { reportId, departmentId, staffId: resolvedStaffId });
    return updated;
  }

  public bulkAssign(
    reportIds: string[],
    departmentId: string,
    staffId: string | undefined,
    actor: PublicUser,
  ): CampusReportDto[] {
    const updated: CampusReportDto[] = [];
    for (const id of reportIds) {
      const exists = this.reportsRepo.findRawById(id);
      if (!exists) continue;
      updated.push(this.assignReport(id, departmentId, staffId, actor, 'Bulk assigned'));
    }
    return updated;
  }

  public bulkClose(reportIds: string[], actor: PublicUser): CampusReportDto[] {
    const now = new Date().toISOString();
    const updated: CampusReportDto[] = [];
    for (const id of reportIds) {
      const existing = this.reportsRepo.findRawById(id);
      if (!existing || existing.status === 'Closed') continue;
      const result = this.reportsRepo.updateStatus({
        reportId: id,
        status: 'Closed',
        progress: 100,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        note: 'Verified and officially closed (history preserved).',
        historyId: `h-${crypto.randomUUID().slice(0, 8)}`,
        now,
      });
      if (result) updated.push(result);
    }
    return updated;
  }

  public updateStatus(
    reportId: string,
    status: ReportStatus,
    note: string,
    progress: number | undefined,
    actor: PublicUser,
  ): CampusReportDto {
    const existing = this.reportsRepo.findById(reportId);
    if (!existing) {
      throw new NotFoundError('Report not found');
    }
    this.assertCanUpdateStatus(existing, actor);

    const computedProgress =
      progress !== undefined
        ? progress
        : status === 'Pending'
          ? 0
          : status === 'Assigned'
            ? Math.max(15, existing.progress)
            : status === 'In Progress'
              ? Math.max(40, existing.progress === 100 ? 60 : existing.progress)
              : 100;

    const updated = this.reportsRepo.updateStatus({
      reportId,
      status,
      progress: computedProgress,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      note: note || `Status updated to ${status}.`,
      historyId: `h-${crypto.randomUUID().slice(0, 8)}`,
      now: new Date().toISOString(),
    });
    if (!updated) {
      throw new NotFoundError('Report not found');
    }
    return updated;
  }

  public addComment(
    reportId: string,
    message: string,
    attachmentName: string | undefined,
    actor: PublicUser,
  ): CampusReportDto {
    const existing = this.reportsRepo.findById(reportId);
    if (!existing) {
      throw new NotFoundError('Report not found');
    }
    this.assertCanView(existing, actor);

    const updated = this.reportsRepo.addComment({
      id: `c-${crypto.randomUUID().slice(0, 8)}`,
      reportId,
      authorId: actor.id,
      authorName: actor.name,
      authorInitials: actor.initials,
      authorRole: actor.role,
      message,
      attachmentName: attachmentName ?? null,
      now: new Date().toISOString(),
    });
    if (!updated) {
      throw new NotFoundError('Report not found');
    }
    return updated;
  }

  public addPhoto(reportId: string, photo: PhotoInput, actor: PublicUser): CampusReportDto {
    const existing = this.reportsRepo.findById(reportId);
    if (!existing) {
      throw new NotFoundError('Report not found');
    }
    this.assertCanView(existing, actor);

    const updated = this.reportsRepo.addPhoto({
      id: photo.id ?? `ph-${crypto.randomUUID().slice(0, 8)}`,
      reportId,
      name: photo.name,
      dataUrl: photo.dataUrl,
      stage: photo.stage,
      now: new Date().toISOString(),
    });
    if (!updated) {
      throw new NotFoundError('Report not found');
    }
    return updated;
  }

  public removePhoto(reportId: string, photoId: string, actor: PublicUser): void {
    const existing = this.reportsRepo.findById(reportId);
    if (!existing) {
      throw new NotFoundError('Report not found');
    }
    if (actor.role !== 'admin' && existing.reporterId !== actor.id) {
      throw new ForbiddenError('Only the reporter or an administrator can remove photos');
    }
    const removed = this.reportsRepo.removePhoto(reportId, photoId);
    if (!removed) {
      throw new NotFoundError('Photo not found');
    }
  }
}
