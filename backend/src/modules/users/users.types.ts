export const USER_ROLES = ['student', 'staff', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  initials: string;
  department_id: string | null;
  department_label: string;
  title: string;
  phone: string;
  extension: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface PublicUser {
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
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export function computeInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0)
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return initials || 'U';
}

export function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    initials: row.initials,
    ...(row.department_id !== null ? { departmentId: row.department_id } : {}),
    departmentLabel: row.department_label,
    title: row.title,
    phone: row.phone,
    ...(row.extension !== null ? { extension: row.extension } : {}),
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
