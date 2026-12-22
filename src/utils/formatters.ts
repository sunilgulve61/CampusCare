import { CampusReport, Department, UserAccount } from '../types/campuscare';

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatShortDate(iso);
}

export function exportReportsToCsv(
  reports: CampusReport[],
  departments: Department[],
  users: UserAccount[],
  filename = 'campuscare-reports.csv'
): void {
  const headers = [
    'Tracking Number',
    'Title',
    'Category',
    'Priority',
    'Status',
    'Progress (%)',
    'Location',
    'Zone',
    'Reporter',
    'Department',
    'Assigned Staff',
    'Submitted Date',
    'Updated Date',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = reports.map((r) => {
    const dept = departments.find((d) => d.id === r.assignedDepartmentId)?.name ?? 'Unassigned';
    const staff = users.find((u) => u.id === r.assignedStaffId)?.name ?? 'Unassigned';
    return [
      r.trackingNumber,
      r.title,
      r.category,
      r.priority,
      r.status,
      r.progress,
      r.location,
      r.buildingZone,
      r.reporterName,
      dept,
      staff,
      formatShortDate(r.createdAt),
      formatShortDate(r.updatedAt),
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}
