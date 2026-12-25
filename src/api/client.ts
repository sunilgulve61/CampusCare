import { CampusPhoto, CampusReport, Department, ReportCategory, ReportPriority, ReportStatus, UserAccount, UserRole, WorkloadPolicy } from '../types/campuscare';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api/v1';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: { fields?: Record<string, string> };
  };
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    // Non-JSON response
  }

  if (!response.ok || !payload?.success) {
    const code = payload?.error?.code ?? 'REQUEST_FAILED';
    const message = payload?.error?.message ?? `Request failed (${response.status})`;
    const fields = payload?.error?.details?.fields;
    throw new ApiError(response.status, code, message, fields);
  }

  return payload.data as T;
}

export interface AuthResponse {
  user: UserAccount & { isActive?: boolean; createdAt?: string; updatedAt?: string };
  token: string;
  expiresAt: string;
}

export interface MeResponse {
  user: UserAccount & { isActive?: boolean; createdAt?: string; updatedAt?: string };
  session: {
    id: string;
    createdAt: string;
    expiresAt: string;
  };
}

export const authApi = {
  register(input: {
    name: string;
    email: string;
    password: string;
    departmentLabel?: string;
    phone?: string;
  }) {
    return apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  login(input: {
    email: string;
    password: string;
    role?: UserRole;
    remember?: boolean;
  }) {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  logout() {
    return apiRequest<{ loggedOut: boolean }>('/auth/logout', {
      method: 'POST',
    });
  },

  me() {
    return apiRequest<MeResponse>('/auth/me');
  },

  updateProfile(updates: {
    name?: string;
    phone?: string;
    departmentLabel?: string;
  }) {
    return apiRequest<{ user: UserAccount }>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  changePassword(input: { currentPassword: string; newPassword: string }) {
    return apiRequest<{ passwordUpdated: boolean; revokedSessions: number }>(
      '/auth/change-password',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
  },
};

export const departmentsApi = {
  list() {
    return apiRequest<{ items: Department[] }>('/departments');
  },

  create(input: {
    name: string;
    shortName: string;
    leadName: string;
    extension: string;
    dispatchEmail: string;
    staffCount: number;
    workloadThreshold: number;
    categories: ReportCategory[];
  }) {
    return apiRequest<{ department: Department }>('/departments', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  update(
    id: string,
    updates: Partial<{
      name: string;
      shortName: string;
      leadName: string;
      extension: string;
      dispatchEmail: string;
      staffCount: number;
      workloadThreshold: number;
      categories: ReportCategory[];
      isActive: boolean;
    }>
  ) {
    return apiRequest<{ department: Department }>(`/departments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  roster(id: string) {
    return apiRequest<{ items: UserAccount[] }>(`/departments/${id}/roster`);
  },

  getPolicy() {
    return apiRequest<{ policy: WorkloadPolicy }>('/departments/policy');
  },

  updatePolicy(policy: WorkloadPolicy) {
    return apiRequest<{ policy: WorkloadPolicy }>('/departments/policy', {
      method: 'PATCH',
      body: JSON.stringify(policy),
    });
  },
};

export const reportsApi = {
  list() {
    return apiRequest<{ items: CampusReport[] }>('/reports');
  },

  create(input: {
    category: ReportCategory;
    priority: ReportPriority;
    title: string;
    location: string;
    buildingZone: string;
    description: string;
    photos: CampusPhoto[];
  }) {
    return apiRequest<{ report: CampusReport }>('/reports', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  assign(reportId: string, departmentId: string, staffId?: string) {
    return apiRequest<{ report: CampusReport }>(`/reports/${reportId}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ departmentId, ...(staffId ? { staffId } : {}) }),
    });
  },

  bulkAssign(reportIds: string[], departmentId: string, staffId?: string) {
    return apiRequest<{ items: CampusReport[] }>('/reports/bulk-assign', {
      method: 'POST',
      body: JSON.stringify({ reportIds, departmentId, ...(staffId ? { staffId } : {}) }),
    });
  },

  bulkClose(reportIds: string[]) {
    return apiRequest<{ items: CampusReport[] }>('/reports/bulk-close', {
      method: 'POST',
      body: JSON.stringify({ reportIds }),
    });
  },

  updateStatus(reportId: string, status: ReportStatus, note: string, progress?: number) {
    return apiRequest<{ report: CampusReport }>(`/reports/${reportId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note, ...(progress !== undefined ? { progress } : {}) }),
    });
  },

  addComment(reportId: string, message: string, attachmentName?: string) {
    return apiRequest<{ report: CampusReport }>(`/reports/${reportId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ message, ...(attachmentName ? { attachmentName } : {}) }),
    });
  },

  addPhoto(reportId: string, photo: CampusPhoto) {
    return apiRequest<{ report: CampusReport }>(`/reports/${reportId}/photos`, {
      method: 'POST',
      body: JSON.stringify({
        id: photo.id,
        name: photo.name,
        dataUrl: photo.dataUrl,
        stage: photo.stage,
      }),
    });
  },

  removePhoto(reportId: string, photoId: string) {
    return apiRequest<{ removed: boolean; photoId: string }>(
      `/reports/${reportId}/photos/${photoId}`,
      { method: 'DELETE' }
    );
  },
};
