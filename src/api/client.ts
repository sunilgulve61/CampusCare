import { Department, ReportCategory, UserAccount, UserRole, WorkloadPolicy } from '../types/campuscare';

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
