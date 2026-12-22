export type UserRole = 'student' | 'staff' | 'admin';

export type ReportStatus =
  | 'Pending'
  | 'Assigned'
  | 'In Progress'
  | 'Solved'
  | 'Closed';

export type ReportPriority = 'Low' | 'Medium' | 'High';

export type ReportCategory =
  | 'Electrical'
  | 'Plumbing'
  | 'HVAC'
  | 'Carpentry'
  | 'IT & Network'
  | 'Sanitation'
  | 'Security & Safety'
  | 'Furniture';

export type AppView =
  | 'dashboard'
  | 'new-report'
  | 'my-reports'
  | 'admin-reports'
  | 'departments'
  | 'analytics'
  | 'report-details'
  | 'staff-task-update'
  | 'settings'
  | 'help';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  initials: string;
  departmentId?: string;
  departmentLabel: string;
  title: string;
  phone: string;
  extension?: string;
}

export interface Department {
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
}

export interface StatusHistoryEntry {
  id: string;
  status: ReportStatus;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  note: string;
}

export interface ReportComment {
  id: string;
  authorName: string;
  authorInitials: string;
  authorRole: UserRole;
  timestamp: string;
  message: string;
  isInternal?: boolean;
  attachmentName?: string;
}

export interface CampusPhoto {
  id: string;
  name: string;
  dataUrl: string;
  uploadedAt: string;
  stage: 'report' | 'completion';
}

export interface CampusReport {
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
  photos: CampusPhoto[];
  history: StatusHistoryEntry[];
  comments: ReportComment[];
}

export interface WorkloadPolicy {
  defaultTicketCeiling: number;
  autoEscalationRule: string;
}

export interface NotificationPrefs {
  emailUpdates: boolean;
  criticalAlerts: boolean;
  weeklyDigest: boolean;
}
