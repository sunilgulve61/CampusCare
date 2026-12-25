import type { ReportCategory } from '../departments/departments.types.js';
import type { UserRole } from '../users/users.types.js';

export const REPORT_STATUSES = [
  'Pending',
  'Assigned',
  'In Progress',
  'Solved',
  'Closed',
] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_PRIORITIES = ['Low', 'Medium', 'High'] as const;
export type ReportPriority = (typeof REPORT_PRIORITIES)[number];

export const PHOTO_STAGES = ['report', 'completion'] as const;
export type PhotoStage = (typeof PHOTO_STAGES)[number];

export interface ReportRow {
  id: string;
  tracking_number: string;
  title: string;
  category: ReportCategory;
  description: string;
  location: string;
  building_zone: string;
  priority: ReportPriority;
  status: ReportStatus;
  progress: number;
  reporter_id: string;
  reporter_name: string;
  reporter_email: string;
  assigned_department_id: string | null;
  assigned_staff_id: string | null;
  sla_hours_remaining: number | null;
  created_at: string;
  updated_at: string;
}

export interface StatusHistoryRow {
  id: string;
  report_id: string;
  status: ReportStatus;
  timestamp: string;
  actor_id: string | null;
  actor_name: string;
  actor_role: UserRole;
  note: string;
}

export interface CommentRow {
  id: string;
  report_id: string;
  author_id: string | null;
  author_name: string;
  author_initials: string;
  author_role: UserRole;
  timestamp: string;
  message: string;
  is_internal: number;
  attachment_name: string | null;
}

export interface PhotoRow {
  id: string;
  report_id: string;
  name: string;
  data_url: string;
  uploaded_at: string;
  stage: PhotoStage;
}

export interface ReportPhotoDto {
  id: string;
  name: string;
  dataUrl: string;
  uploadedAt: string;
  stage: PhotoStage;
}

export interface StatusHistoryDto {
  id: string;
  status: ReportStatus;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  note: string;
}

export interface ReportCommentDto {
  id: string;
  authorName: string;
  authorInitials: string;
  authorRole: UserRole;
  timestamp: string;
  message: string;
  isInternal?: boolean;
  attachmentName?: string;
}

export interface CampusReportDto {
  id: string;
  trackingNumber: string;
  title: string;
  category: ReportCategory;
  description: string;
  location: string;
  buildingZone: string;
  priority: ReportPriority;
  status: ReportStatus;
  progress: number;
  reporterId: string;
  reporterName: string;
  reporterEmail: string;
  assignedDepartmentId?: string;
  assignedStaffId?: string;
  createdAt: string;
  updatedAt: string;
  slaHoursRemaining?: number;
  photos: ReportPhotoDto[];
  history: StatusHistoryDto[];
  comments: ReportCommentDto[];
}
