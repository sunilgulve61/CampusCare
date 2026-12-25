export const REPORT_CATEGORIES = [
  'Electrical',
  'Plumbing',
  'HVAC',
  'Carpentry',
  'IT & Network',
  'Sanitation',
  'Security & Safety',
  'Furniture',
] as const;

export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export interface DepartmentRow {
  id: string;
  name: string;
  short_name: string;
  lead_name: string;
  extension: string;
  dispatch_email: string;
  staff_count: number;
  workload_threshold: number;
  avg_resolve_hours: number;
  categories_json: string;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface DepartmentDto {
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
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkloadPolicyRow {
  id: number;
  default_ticket_ceiling: number;
  auto_escalation_rule: string;
  updated_at: string;
}

export interface WorkloadPolicyDto {
  defaultTicketCeiling: number;
  autoEscalationRule: string;
  updatedAt: string;
}

export function toDepartmentDto(row: DepartmentRow): DepartmentDto {
  let categories: ReportCategory[] = [];
  try {
    const parsed = JSON.parse(row.categories_json) as unknown;
    if (Array.isArray(parsed)) {
      categories = parsed.filter((c): c is ReportCategory => typeof c === 'string');
    }
  } catch {
    categories = [];
  }

  return {
    id: row.id,
    name: row.name,
    shortName: row.short_name,
    leadName: row.lead_name,
    extension: row.extension,
    dispatchEmail: row.dispatch_email,
    staffCount: row.staff_count,
    workloadThreshold: row.workload_threshold,
    avgResolveHours: row.avg_resolve_hours,
    categories,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toWorkloadPolicyDto(row: WorkloadPolicyRow): WorkloadPolicyDto {
  return {
    defaultTicketCeiling: row.default_ticket_ceiling,
    autoEscalationRule: row.auto_escalation_rule,
    updatedAt: row.updated_at,
  };
}
