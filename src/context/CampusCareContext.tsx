import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi, departmentsApi, reportsApi } from '../api/client';
import {
  AppView,
  CampusPhoto,
  CampusReport,
  Department,
  NotificationPrefs,
  ReportCategory,
  ReportPriority,
  ReportStatus,
  UserAccount,
  UserRole,
  WorkloadPolicy,
} from '../types/campuscare';
import {
  SEED_DEPARTMENTS,
  SEED_POLICY,
  SEED_REPORTS,
  SEED_USERS,
} from '../data/seedData';

const STORAGE_KEY = 'campuscare_frontend_state_v1';

interface PersistedState {
  currentUserId: string | null;
  users: UserAccount[];
  reports: CampusReport[];
  departments: Department[];
  policy: WorkloadPolicy;
  darkMode: boolean;
  notifications: NotificationPrefs;
}

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning';
}

interface CreateReportInput {
  category: ReportCategory;
  priority: ReportPriority;
  title: string;
  location: string;
  buildingZone: string;
  description: string;
  photos: CampusPhoto[];
}

interface CampusCareContextValue {
  currentUser: UserAccount | null;
  authLoading: boolean;
  users: UserAccount[];
  reports: CampusReport[];
  departments: Department[];
  policy: WorkloadPolicy;
  darkMode: boolean;
  notifications: NotificationPrefs;
  activeView: AppView;
  selectedReportId: string | null;
  toasts: ToastMessage[];

  login: (
    email: string,
    password: string,
    role?: UserRole,
    remember?: boolean
  ) => Promise<UserAccount>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    departmentLabel?: string;
    phone?: string;
  }) => Promise<UserAccount>;
  loginAsUser: (userId: string) => void;
  logout: () => Promise<void>;
  navigate: (view: AppView, reportId?: string) => void;
  toggleDarkMode: () => void;
  updateProfile: (
    updates: Partial<Pick<UserAccount, 'name' | 'phone' | 'departmentLabel'>>
  ) => Promise<UserAccount>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  updateNotifications: (updates: Partial<NotificationPrefs>) => void;
  updatePolicy: (policy: WorkloadPolicy) => Promise<void>;

  createReport: (input: CreateReportInput) => CampusReport;
  assignReport: (reportId: string, departmentId: string, staffId?: string) => void;
  bulkAssignReports: (reportIds: string[], departmentId: string, staffId?: string) => void;
  bulkCloseReports: (reportIds: string[]) => void;
  updateReportStatus: (
    reportId: string,
    status: ReportStatus,
    note: string,
    progress?: number
  ) => void;
  addReportComment: (reportId: string, message: string, attachmentName?: string) => void;
  addReportPhoto: (reportId: string, photo: CampusPhoto) => void;
  removeReportPhoto: (reportId: string, photoId: string) => void;

  addDepartment: (dept: Omit<Department, 'id' | 'avgResolveHours'>) => Promise<Department>;
  updateDepartmentLimits: (
    deptId: string,
    workloadThreshold: number,
    staffCount: number
  ) => Promise<Department>;
  resetDemoData: () => void;
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  emailUpdates: true,
  criticalAlerts: true,
  weeklyDigest: false,
};

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        currentUserId: parsed.currentUserId ?? null,
        users: parsed.users?.length ? parsed.users : SEED_USERS,
        reports: parsed.reports?.length ? parsed.reports : SEED_REPORTS,
        departments: parsed.departments?.length ? parsed.departments : SEED_DEPARTMENTS,
        policy: parsed.policy ?? SEED_POLICY,
        darkMode: Boolean(parsed.darkMode),
        notifications: parsed.notifications ?? DEFAULT_NOTIFICATIONS,
      };
    }
  } catch {
    // Fallback to seed data if storage is unavailable
  }
  return {
    currentUserId: null,
    users: SEED_USERS,
    reports: SEED_REPORTS,
    departments: SEED_DEPARTMENTS,
    policy: SEED_POLICY,
    darkMode: false,
    notifications: DEFAULT_NOTIFICATIONS,
  };
}

const CampusCareContext = createContext<CampusCareContextValue | null>(null);

export const CampusCareProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [authUser, setAuthUser] = useState<UserAccount | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(
    SEED_REPORTS[0].id
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    let active = true;
    authApi
      .me()
      .then((res) => {
        if (!active) return;
        setAuthUser(res.user);
        setState((prev) => ({ ...prev, currentUserId: res.user.id }));
      })
      .catch(() => {
        if (!active) return;
        setAuthUser(null);
        setState((prev) => ({ ...prev, currentUserId: null }));
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in browser storage
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  useEffect(() => {
    if (!authUser) return;
    let active = true;
    Promise.all([departmentsApi.list(), departmentsApi.getPolicy(), reportsApi.list()])
      .then(([deptRes, policyRes, reportRes]) => {
        if (!active) return;
        setState((prev) => ({
          ...prev,
          departments: deptRes.items,
          policy: policyRes.policy,
          reports: reportRes.items,
        }));
        if (reportRes.items[0]) {
          setSelectedReportId((prev) =>
            reportRes.items.some((r) => r.id === prev) ? prev : reportRes.items[0].id
          );
        }
      })
      .catch(() => {
        // Keep current state if endpoints are temporarily unreachable
      });
    return () => {
      active = false;
    };
  }, [authUser]);

  const notify = (text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const currentUser = authUser;

  const login = async (
    email: string,
    password: string,
    role?: UserRole,
    remember = false
  ): Promise<UserAccount> => {
    const res = await authApi.login({ email, password, role, remember });
    setAuthUser(res.user);
    setState((prev) => ({ ...prev, currentUserId: res.user.id }));
    setActiveView('dashboard');
    notify(`Signed in as ${res.user.name} (${res.user.role})`, 'info');
    return res.user;
  };

  const register = async (input: {
    name: string;
    email: string;
    password: string;
    departmentLabel?: string;
    phone?: string;
  }): Promise<UserAccount> => {
    const res = await authApi.register(input);
    setAuthUser(res.user);
    setState((prev) => ({ ...prev, currentUserId: res.user.id }));
    setActiveView('dashboard');
    notify(`Welcome to CampusCare, ${res.user.name}!`, 'success');
    return res.user;
  };

  const loginAsUser = (userId: string) => {
    const user = state.users.find((u) => u.id === userId);
    if (!user) return;
    notify(
      `Quick role switching requires signing in as ${user.email}.`,
      'info'
    );
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session state even if network request fails
    }
    setAuthUser(null);
    setState((prev) => ({ ...prev, currentUserId: null }));
    setActiveView('dashboard');
  };

  const navigate = (view: AppView, reportId?: string) => {
    if (reportId) setSelectedReportId(reportId);
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleDarkMode = () => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const updateProfile = async (
    updates: Partial<Pick<UserAccount, 'name' | 'phone' | 'departmentLabel'>>
  ): Promise<UserAccount> => {
    const res = await authApi.updateProfile(updates);
    setAuthUser(res.user);
    notify('Profile details updated.');
    return res.user;
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<void> => {
    const res = await authApi.changePassword({ currentPassword, newPassword });
    notify(
      res.revokedSessions > 0
        ? `Password updated. Signed out ${res.revokedSessions} other session(s).`
        : 'Password updated successfully.'
    );
  };

  const updateNotifications = (updates: Partial<NotificationPrefs>) => {
    setState((prev) => ({
      ...prev,
      notifications: { ...prev.notifications, ...updates },
    }));
    notify('Notification preferences saved.');
  };

  const updatePolicy = async (policy: WorkloadPolicy) => {
    const res = await departmentsApi.updatePolicy(policy);
    setState((prev) => ({ ...prev, policy: res.policy }));
    notify('Global workload policy updated.');
  };

  const createReport = (input: CreateReportInput): CampusReport => {
    const actor = currentUser ?? state.users[0];
    const now = new Date().toISOString();
    const numericId = 8950 + state.reports.length + Math.floor(Math.random() * 40);
    const trackingNumber = `#CC-2026-${numericId}`;
    const optimistic: CampusReport = {
      id: `rpt-tmp-${Date.now()}`,
      trackingNumber,
      title: input.title.trim(),
      category: input.category,
      priority: input.priority,
      description: input.description.trim(),
      location: input.location.trim(),
      buildingZone: input.buildingZone,
      status: 'Pending',
      progress: 0,
      reporterId: actor.id,
      reporterName: actor.name,
      reporterEmail: actor.email,
      createdAt: now,
      updatedAt: now,
      slaHoursRemaining: input.priority === 'High' ? 6 : input.priority === 'Medium' ? 18 : 36,
      photos: input.photos,
      history: [
        {
          id: `h-${Date.now()}`,
          status: 'Pending',
          timestamp: now,
          actorName: actor.name,
          actorRole: actor.role,
          note: 'Report submitted and waiting for admin review.',
        },
      ],
      comments: [],
    };
    setState((prev) => ({ ...prev, reports: [optimistic, ...prev.reports] }));
    setSelectedReportId(optimistic.id);
    reportsApi
      .create(input)
      .then((res) => {
        setState((prev) => ({
          ...prev,
          reports: prev.reports.map((r) => (r.id === optimistic.id ? res.report : r)),
        }));
        setSelectedReportId((prev) => (prev === optimistic.id ? res.report.id : prev));
        notify(`Report ${res.report.trackingNumber} submitted successfully.`);
      })
      .catch(() => {
        setState((prev) => ({
          ...prev,
          reports: prev.reports.filter((r) => r.id !== optimistic.id),
        }));
        notify('Failed to submit report to server.', 'warning');
      });
    return optimistic;
  };

  const assignReport = (
    reportId: string,
    departmentId: string,
    staffId?: string
  ) => {
    reportsApi
      .assign(reportId, departmentId, staffId)
      .then((res) => {
        setState((prev) => ({
          ...prev,
          reports: prev.reports.map((r) => (r.id === reportId ? res.report : r)),
        }));
        notify('Report assigned successfully.');
      })
      .catch(() => {
        notify('Failed to assign report.', 'warning');
      });
  };

  const bulkAssignReports = (
    reportIds: string[],
    departmentId: string,
    staffId?: string
  ) => {
    reportsApi
      .bulkAssign(reportIds, departmentId, staffId)
      .then((res) => {
        const updatedMap = new Map(res.items.map((r) => [r.id, r]));
        setState((prev) => ({
          ...prev,
          reports: prev.reports.map((r) => updatedMap.get(r.id) ?? r),
        }));
        notify(`Assigned ${res.items.length} report(s).`);
      })
      .catch(() => {
        notify('Failed to bulk assign reports.', 'warning');
      });
  };

  const bulkCloseReports = (reportIds: string[]) => {
    reportsApi
      .bulkClose(reportIds)
      .then((res) => {
        const updatedMap = new Map(res.items.map((r) => [r.id, r]));
        setState((prev) => ({
          ...prev,
          reports: prev.reports.map((r) => updatedMap.get(r.id) ?? r),
        }));
        notify(`Closed ${res.items.length} report(s). Records remain archived in history.`);
      })
      .catch(() => {
        notify('Failed to close selected reports.', 'warning');
      });
  };

  const updateReportStatus = (
    reportId: string,
    status: ReportStatus,
    note: string,
    progress?: number
  ) => {
    reportsApi
      .updateStatus(reportId, status, note, progress)
      .then((res) => {
        setState((prev) => ({
          ...prev,
          reports: prev.reports.map((r) => (r.id === reportId ? res.report : r)),
        }));
        notify(`Report status updated to ${status}.`);
      })
      .catch(() => {
        notify('Failed to update report status.', 'warning');
      });
  };

  const addReportComment = (
    reportId: string,
    message: string,
    attachmentName?: string
  ) => {
    reportsApi
      .addComment(reportId, message, attachmentName)
      .then((res) => {
        setState((prev) => ({
          ...prev,
          reports: prev.reports.map((r) => (r.id === reportId ? res.report : r)),
        }));
        notify('Update posted to report thread.');
      })
      .catch(() => {
        notify('Failed to post comment.', 'warning');
      });
  };

  const addReportPhoto = (reportId: string, photo: CampusPhoto) => {
    reportsApi
      .addPhoto(reportId, photo)
      .then((res) => {
        setState((prev) => ({
          ...prev,
          reports: prev.reports.map((r) => (r.id === reportId ? res.report : r)),
        }));
        notify('Photo attached to report.');
      })
      .catch(() => {
        notify('Failed to attach photo.', 'warning');
      });
  };

  const removeReportPhoto = (reportId: string, photoId: string) => {
    reportsApi
      .removePhoto(reportId, photoId)
      .then(() => {
        setState((prev) => ({
          ...prev,
          reports: prev.reports.map((r) =>
            r.id === reportId
              ? { ...r, photos: r.photos.filter((p) => p.id !== photoId) }
              : r
          ),
        }));
      })
      .catch(() => {
        notify('Failed to remove photo.', 'warning');
      });
  };

  const addDepartment = async (
    dept: Omit<Department, 'id' | 'avgResolveHours'>
  ): Promise<Department> => {
    const res = await departmentsApi.create(dept);
    setState((prev) => ({
      ...prev,
      departments: [...prev.departments, res.department],
    }));
    notify(`Department "${res.department.name}" created.`);
    return res.department;
  };

  const updateDepartmentLimits = async (
    deptId: string,
    workloadThreshold: number,
    staffCount: number
  ): Promise<Department> => {
    const res = await departmentsApi.update(deptId, {
      workloadThreshold,
      staffCount,
    });
    setState((prev) => ({
      ...prev,
      departments: prev.departments.map((d) =>
        d.id === deptId ? res.department : d
      ),
    }));
    notify('Department capacity limits updated.');
    return res.department;
  };

  const resetDemoData = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setState({
      currentUserId: state.currentUserId,
      users: SEED_USERS,
      reports: SEED_REPORTS,
      departments: SEED_DEPARTMENTS,
      policy: SEED_POLICY,
      darkMode: state.darkMode,
      notifications: DEFAULT_NOTIFICATIONS,
    });
    notify('Sample data restored to defaults.', 'info');
  };

  return (
    <CampusCareContext.Provider
      value={{
        currentUser,
        authLoading,
        users: state.users,
        reports: state.reports,
        departments: state.departments,
        policy: state.policy,
        darkMode: state.darkMode,
        notifications: state.notifications,
        activeView,
        selectedReportId,
        toasts,
        login,
        register,
        loginAsUser,
        logout,
        navigate,
        toggleDarkMode,
        updateProfile,
        changePassword,
        updateNotifications,
        updatePolicy,
        createReport,
        assignReport,
        bulkAssignReports,
        bulkCloseReports,
        updateReportStatus,
        addReportComment,
        addReportPhoto,
        removeReportPhoto,
        addDepartment,
        updateDepartmentLimits,
        resetDemoData,
        notify,
        dismissToast,
      }}
    >
      {children}
    </CampusCareContext.Provider>
  );
};

export function useCampusCare(): CampusCareContextValue {
  const ctx = useContext(CampusCareContext);
  if (!ctx) {
    throw new Error('useCampusCare must be used within CampusCareProvider');
  }
  return ctx;
}
