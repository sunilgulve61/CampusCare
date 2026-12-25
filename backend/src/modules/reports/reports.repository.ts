import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { ReportCategory } from '../departments/departments.types.js';
import type { UserRole } from '../users/users.types.js';
import type {
  CampusReportDto,
  CommentRow,
  PhotoRow,
  PhotoStage,
  ReportPriority,
  ReportRow,
  ReportStatus,
  StatusHistoryRow,
} from './reports.types.js';

export interface ListReportsFilter {
  reporterId?: string;
  assignedStaffId?: string;
  assignedDepartmentId?: string;
  staffScope?: { userId: string; departmentId?: string };
  status?: ReportStatus;
  category?: ReportCategory;
  priority?: ReportPriority;
  search?: string;
}

export class ReportsRepository {
  constructor(private readonly db: DatabaseSync) {}

  private hydrate(row: ReportRow): CampusReportDto {
    const historyRows = this.db
      .prepare('SELECT * FROM report_status_history WHERE report_id = ? ORDER BY timestamp ASC')
      .all(row.id) as unknown as StatusHistoryRow[];

    const commentRows = this.db
      .prepare('SELECT * FROM report_comments WHERE report_id = ? ORDER BY timestamp ASC')
      .all(row.id) as unknown as CommentRow[];

    const photoRows = this.db
      .prepare('SELECT * FROM report_photos WHERE report_id = ? ORDER BY uploaded_at ASC')
      .all(row.id) as unknown as PhotoRow[];

    return {
      id: row.id,
      trackingNumber: row.tracking_number,
      title: row.title,
      category: row.category,
      description: row.description,
      location: row.location,
      buildingZone: row.building_zone,
      priority: row.priority,
      status: row.status,
      progress: row.progress,
      reporterId: row.reporter_id,
      reporterName: row.reporter_name,
      reporterEmail: row.reporter_email,
      ...(row.assigned_department_id !== null
        ? { assignedDepartmentId: row.assigned_department_id }
        : {}),
      ...(row.assigned_staff_id !== null ? { assignedStaffId: row.assigned_staff_id } : {}),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      ...(row.sla_hours_remaining !== null ? { slaHoursRemaining: row.sla_hours_remaining } : {}),
      photos: photoRows.map((p) => ({
        id: p.id,
        name: p.name,
        dataUrl: p.data_url,
        uploadedAt: p.uploaded_at,
        stage: p.stage,
      })),
      history: historyRows.map((h) => ({
        id: h.id,
        status: h.status,
        timestamp: h.timestamp,
        actorName: h.actor_name,
        actorRole: h.actor_role,
        note: h.note,
      })),
      comments: commentRows.map((c) => ({
        id: c.id,
        authorName: c.author_name,
        authorInitials: c.author_initials,
        authorRole: c.author_role,
        timestamp: c.timestamp,
        message: c.message,
        ...(c.is_internal === 1 ? { isInternal: true } : {}),
        ...(c.attachment_name !== null ? { attachmentName: c.attachment_name } : {}),
      })),
    };
  }

  public findRawById(id: string): ReportRow | null {
    const row = this.db
      .prepare('SELECT * FROM reports WHERE id = ?')
      .get(id) as ReportRow | undefined;
    return row ?? null;
  }

  public findById(id: string): CampusReportDto | null {
    const row = this.findRawById(id);
    return row ? this.hydrate(row) : null;
  }

  public countAll(): number {
    const row = this.db.prepare('SELECT COUNT(*) AS count FROM reports').get() as { count: number };
    return row.count;
  }

  public list(filter: ListReportsFilter): CampusReportDto[] {
    const conditions: string[] = [];
    const params: SQLInputValue[] = [];

    if (filter.reporterId) {
      conditions.push('reporter_id = ?');
      params.push(filter.reporterId);
    }
    if (filter.staffScope) {
      if (filter.staffScope.departmentId) {
        conditions.push('(assigned_staff_id = ? OR assigned_department_id = ?)');
        params.push(filter.staffScope.userId, filter.staffScope.departmentId);
      } else {
        conditions.push('assigned_staff_id = ?');
        params.push(filter.staffScope.userId);
      }
    }
    if (filter.assignedStaffId) {
      conditions.push('assigned_staff_id = ?');
      params.push(filter.assignedStaffId);
    }
    if (filter.assignedDepartmentId) {
      conditions.push('assigned_department_id = ?');
      params.push(filter.assignedDepartmentId);
    }
    if (filter.status) {
      conditions.push('status = ?');
      params.push(filter.status);
    }
    if (filter.category) {
      conditions.push('category = ?');
      params.push(filter.category);
    }
    if (filter.priority) {
      conditions.push('priority = ?');
      params.push(filter.priority);
    }
    if (filter.search && filter.search.trim().length > 0) {
      const pattern = `%${filter.search.trim().toLowerCase()}%`;
      conditions.push(
        '(LOWER(title) LIKE ? OR LOWER(tracking_number) LIKE ? OR LOWER(location) LIKE ? OR LOWER(description) LIKE ?)',
      );
      params.push(pattern, pattern, pattern, pattern);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM reports ${where} ORDER BY created_at DESC`)
      .all(...params) as unknown as ReportRow[];

    return rows.map((row) => this.hydrate(row));
  }

  public create(data: {
    id: string;
    trackingNumber: string;
    title: string;
    category: ReportCategory;
    description: string;
    location: string;
    buildingZone: string;
    priority: ReportPriority;
    reporterId: string;
    reporterName: string;
    reporterEmail: string;
    reporterRole: UserRole;
    slaHoursRemaining: number;
    now: string;
    historyId: string;
    photos: Array<{ id: string; name: string; dataUrl: string; stage: PhotoStage }>;
  }): CampusReportDto {
    this.db.exec('BEGIN');
    try {
      this.db
        .prepare(
          `INSERT INTO reports (
            id, tracking_number, title, category, description, location, building_zone,
            priority, status, progress, reporter_id, reporter_name, reporter_email,
            assigned_department_id, assigned_staff_id, sla_hours_remaining, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', 0, ?, ?, ?, NULL, NULL, ?, ?, ?)`,
        )
        .run(
          data.id,
          data.trackingNumber,
          data.title,
          data.category,
          data.description,
          data.location,
          data.buildingZone,
          data.priority,
          data.reporterId,
          data.reporterName,
          data.reporterEmail,
          data.slaHoursRemaining,
          data.now,
          data.now,
        );

      this.db
        .prepare(
          `INSERT INTO report_status_history (
            id, report_id, status, timestamp, actor_id, actor_name, actor_role, note
          ) VALUES (?, ?, 'Pending', ?, ?, ?, ?, ?)`,
        )
        .run(
          data.historyId,
          data.id,
          data.now,
          data.reporterId,
          data.reporterName,
          data.reporterRole,
          'Report submitted and waiting for admin review.',
        );

      const insertPhoto = this.db.prepare(
        `INSERT INTO report_photos (id, report_id, name, data_url, uploaded_at, stage)
        VALUES (?, ?, ?, ?, ?, ?)`,
      );
      for (const photo of data.photos) {
        insertPhoto.run(photo.id, data.id, photo.name, photo.dataUrl, data.now, photo.stage);
      }

      this.db.exec('COMMIT');
    } catch (error) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // Ignore
      }
      throw error;
    }

    return this.findById(data.id)!;
  }

  public assign(data: {
    reportId: string;
    departmentId: string;
    staffId: string | null;
    nextStatus: ReportStatus;
    progress: number;
    actorId: string;
    actorName: string;
    actorRole: UserRole;
    note: string;
    historyId: string;
    now: string;
  }): CampusReportDto | null {
    const existing = this.findRawById(data.reportId);
    if (!existing) return null;

    this.db.exec('BEGIN');
    try {
      this.db
        .prepare(
          `UPDATE reports
          SET assigned_department_id = ?, assigned_staff_id = ?, status = ?, progress = ?, updated_at = ?
          WHERE id = ?`,
        )
        .run(
          data.departmentId,
          data.staffId,
          data.nextStatus,
          data.progress,
          data.now,
          data.reportId,
        );

      this.db
        .prepare(
          `INSERT INTO report_status_history (
            id, report_id, status, timestamp, actor_id, actor_name, actor_role, note
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          data.historyId,
          data.reportId,
          data.nextStatus,
          data.now,
          data.actorId,
          data.actorName,
          data.actorRole,
          data.note,
        );

      this.db.exec('COMMIT');
    } catch (error) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // Ignore
      }
      throw error;
    }

    return this.findById(data.reportId);
  }

  public updateStatus(data: {
    reportId: string;
    status: ReportStatus;
    progress: number;
    actorId: string;
    actorName: string;
    actorRole: UserRole;
    note: string;
    historyId: string;
    now: string;
  }): CampusReportDto | null {
    const existing = this.findRawById(data.reportId);
    if (!existing) return null;

    this.db.exec('BEGIN');
    try {
      this.db
        .prepare('UPDATE reports SET status = ?, progress = ?, updated_at = ? WHERE id = ?')
        .run(data.status, data.progress, data.now, data.reportId);

      this.db
        .prepare(
          `INSERT INTO report_status_history (
            id, report_id, status, timestamp, actor_id, actor_name, actor_role, note
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          data.historyId,
          data.reportId,
          data.status,
          data.now,
          data.actorId,
          data.actorName,
          data.actorRole,
          data.note,
        );

      this.db.exec('COMMIT');
    } catch (error) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // Ignore
      }
      throw error;
    }

    return this.findById(data.reportId);
  }

  public addComment(data: {
    id: string;
    reportId: string;
    authorId: string;
    authorName: string;
    authorInitials: string;
    authorRole: UserRole;
    message: string;
    attachmentName: string | null;
    now: string;
  }): CampusReportDto | null {
    const existing = this.findRawById(data.reportId);
    if (!existing) return null;

    this.db
      .prepare(
        `INSERT INTO report_comments (
          id, report_id, author_id, author_name, author_initials, author_role,
          timestamp, message, is_internal, attachment_name
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      )
      .run(
        data.id,
        data.reportId,
        data.authorId,
        data.authorName,
        data.authorInitials,
        data.authorRole,
        data.now,
        data.message,
        data.attachmentName,
      );

    this.db
      .prepare('UPDATE reports SET updated_at = ? WHERE id = ?')
      .run(data.now, data.reportId);

    return this.findById(data.reportId);
  }

  public addPhoto(data: {
    id: string;
    reportId: string;
    name: string;
    dataUrl: string;
    stage: PhotoStage;
    now: string;
  }): CampusReportDto | null {
    const existing = this.findRawById(data.reportId);
    if (!existing) return null;

    this.db
      .prepare(
        `INSERT INTO report_photos (id, report_id, name, data_url, uploaded_at, stage)
        VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(data.id, data.reportId, data.name, data.dataUrl, data.now, data.stage);

    this.db
      .prepare('UPDATE reports SET updated_at = ? WHERE id = ?')
      .run(data.now, data.reportId);

    return this.findById(data.reportId);
  }

  public removePhoto(reportId: string, photoId: string): boolean {
    const result = this.db
      .prepare('DELETE FROM report_photos WHERE id = ? AND report_id = ?')
      .run(photoId, reportId);
    return result.changes > 0;
  }
}
