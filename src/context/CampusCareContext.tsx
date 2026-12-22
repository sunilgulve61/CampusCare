import React, { createContext, useContext, useEffect, useState } from 'react';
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
  users: UserAccount[];
  reports: CampusReport[];
  departments: Department[];
  policy: WorkloadPolicy;
  darkMode: boolean;
  notifications: NotificationPrefs;
  activeView: AppView;
  selectedReportId: string | null;
  toasts: ToastMessage[];

  login: (email: string, role?: UserRole) => UserAccount;
  loginAsUser: (userId: string) => void;
  logout: () => void;
  navigate: (view: AppView, reportId?: string) => void;
  toggleDarkMode: () => void;
  updateProfile: (updates: Partial<Pick<UserAccount, 'name' | 'phone' | 'departmentLabel'>>) => void;
  updateNotifications: (updates: Partial<NotificationPrefs>) => void;
  updatePolicy: (policy: WorkloadPolicy) => void;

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

  addDepartment: (dept: Omit<Department, 'id' | 'avgResolveHours'>) => void;
  updateDepartmentLimits: (deptId: string, workloadThreshold: number, staffCount: number) => void;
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
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(
    SEED_REPORTS[0].id
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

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

  const currentUser =
    state.users.find((u) => u.id === state.currentUserId) ?? null;

  const login = (email: string, role?: UserRole): UserAccount => {
    const normalized = email.trim().toLowerCase();
    let matched = state.users.find((u) => u.email.toLowerCase() === normalized);
    if (!matched && role) {
      matched = state.users.find((u) => u.role === role);
    }
    if (!matched) {
      matched = state.users[0];
    }
    setState((prev) => ({ ...prev, currentUserId: matched!.id }));
    setActiveView('dashboard');
    notify(`Signed in as ${matched.name} (${matched.role})`, 'info');
    return matched;
  };

  const loginAsUser = (userId: string) => {
    const user = state.users.find((u) => u.id === userId);
    if (!user) return;
    setState((prev) => ({ ...prev, currentUserId: user.id }));
    setActiveView('dashboard');
    notify(`Switched to ${user.name} (${user.role})`, 'info');
  };

  const logout = () => {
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

  const updateProfile = (
    updates: Partial<Pick<UserAccount, 'name' | 'phone' | 'departmentLabel'>>
  ) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              ...updates,
              initials: (updates.name ?? u.name)
                .split(/\s+/)
                .filter(Boolean)
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase(),
            }
          : u
      ),
    }));
    notify('Profile details updated.');
  };

  const updateNotifications = (updates: Partial<NotificationPrefs>) => {
    setState((prev) => ({
      ...prev,
      notifications: { ...prev.notifications, ...updates },
    }));
    notify('Notification preferences saved.');
  };

  const updatePolicy = (policy: WorkloadPolicy) => {
    setState((prev) => ({ ...prev, policy }));
    notify('Global workload policy updated.');
  };

  const createReport = (input: CreateReportInput): CampusReport => {
    const actor = currentUser ?? state.users[0];
    const now = new Date().toISOString();
    const numericId = 8950 + state.reports.length + Math.floor(Math.random() * 40);
    const trackingNumber = `#CC-2026-${numericId}`;
    const newReport: CampusReport = {
      id: `rpt-${Date.now()}`,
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
    setState((prev) => ({
      ...prev,
      reports: [newReport, ...prev.reports],
    }));
    notify(`Report ${trackingNumber} submitted successfully.`);
    return newReport;
  };

  const assignReport = (
    reportId: string,
    departmentId: string,
    staffId?: string
  ) => {
    const dept = state.departments.find((d) => d.id === departmentId);
    const staff = staffId
      ? state.users.find((u) => u.id === staffId)
      : state.users.find((u) => u.role === 'staff' && u.departmentId === departmentId);
    const actor = currentUser ?? state.users.find((u) => u.role === 'admin')!;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => {
        if (r.id !== reportId) return r;
        const nextStatus: ReportStatus =
          r.status === 'Pending' ? 'Assigned' : r.status;
        const targetLabel = dept
          ? `${dept.name}${staff ? ` (${staff.name})` : ''}`
          : staff?.name ?? 'Department';
        return {
          ...r,
          assignedDepartmentId: departmentId,
          assignedStaffId: staff?.id,
          status: nextStatus,
          progress: r.progress === 0 ? 15 : r.progress,
          updatedAt: now,
          history: [
            ...r.history,
            {
              id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              status: nextStatus,
              timestamp: now,
              actorName: actor.name,
              actorRole: actor.role,
              note: `Assigned to ${targetLabel}.`,
            },
          ],
        };
      }),
    }));
    notify(`Assigned to ${dept?.name ?? 'department'}${staff ? ` · ${staff.name}` : ''}.`);
  };

  const bulkAssignReports = (
    reportIds: string[],
    departmentId: string,
    staffId?: string
  ) => {
    const dept = state.departments.find((d) => d.id === departmentId);
    const staff = staffId
      ? state.users.find((u) => u.id === staffId)
      : state.users.find((u) => u.role === 'staff' && u.departmentId === departmentId);
    const actor = currentUser ?? state.users.find((u) => u.role === 'admin')!;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => {
        if (!reportIds.includes(r.id)) return r;
        const nextStatus: ReportStatus =
          r.status === 'Pending' ? 'Assigned' : r.status;
        return {
          ...r,
          assignedDepartmentId: departmentId,
          assignedStaffId: staff?.id,
          status: nextStatus,
          progress: r.progress === 0 ? 15 : r.progress,
          updatedAt: now,
          history: [
            ...r.history,
            {
              id: `h-${Date.now()}-${r.id}`,
              status: nextStatus,
              timestamp: now,
              actorName: actor.name,
              actorRole: actor.role,
              note: `Bulk assigned to ${dept?.name ?? 'department'}${staff ? ` (${staff.name})` : ''}.`,
            },
          ],
        };
      }),
    }));
    notify(`Assigned ${reportIds.length} report(s) to ${dept?.name ?? 'department'}.`);
  };

  const bulkCloseReports = (reportIds: string[]) => {
    const actor = currentUser ?? state.users.find((u) => u.role === 'admin')!;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => {
        if (!reportIds.includes(r.id) || r.status === 'Closed') return r;
        return {
          ...r,
          status: 'Closed',
          progress: 100,
          updatedAt: now,
          history: [
            ...r.history,
            {
              id: `h-${Date.now()}-${r.id}`,
              status: 'Closed',
              timestamp: now,
              actorName: actor.name,
              actorRole: actor.role,
              note: 'Verified and officially closed (history preserved).',
            },
          ],
        };
      }),
    }));
    notify(`Closed ${reportIds.length} report(s). Records remain archived in history.`);
  };

  const updateReportStatus = (
    reportId: string,
    status: ReportStatus,
    note: string,
    progress?: number
  ) => {
    const actor = currentUser ?? state.users[0];
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => {
        if (r.id !== reportId) return r;
        const computedProgress =
          progress !== undefined
            ? progress
            : status === 'Pending'
              ? 0
              : status === 'Assigned'
                ? Math.max(15, r.progress)
                : status === 'In Progress'
                  ? Math.max(40, r.progress === 100 ? 60 : r.progress)
                  : 100;
        return {
          ...r,
          status,
          progress: computedProgress,
          updatedAt: now,
          history: [
            ...r.history,
            {
              id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              status,
              timestamp: now,
              actorName: actor.name,
              actorRole: actor.role,
              note: note.trim() || `Status updated to ${status}.`,
            },
          ],
        };
      }),
    }));
    notify(`Report status updated to ${status}.`);
  };

  const addReportComment = (
    reportId: string,
    message: string,
    attachmentName?: string
  ) => {
    const actor = currentUser ?? state.users[0];
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => {
        if (r.id !== reportId) return r;
        return {
          ...r,
          updatedAt: now,
          comments: [
            ...r.comments,
            {
              id: `c-${Date.now()}`,
              authorName: actor.name,
              authorInitials: actor.initials,
              authorRole: actor.role,
              timestamp: now,
              message: message.trim(),
              attachmentName,
            },
          ],
        };
      }),
    }));
    notify('Update posted to report thread.');
  };

  const addReportPhoto = (reportId: string, photo: CampusPhoto) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? { ...r, photos: [...r.photos, photo], updatedAt: now }
          : r
      ),
    }));
    notify('Photo attached to report.');
  };

  const removeReportPhoto = (reportId: string, photoId: string) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? { ...r, photos: r.photos.filter((p) => p.id !== photoId) }
          : r
      ),
    }));
  };

  const addDepartment = (dept: Omit<Department, 'id' | 'avgResolveHours'>) => {
    const newDept: Department = {
      ...dept,
      id: `dept-${Date.now()}`,
      avgResolveHours: 12.0,
    };
    setState((prev) => ({
      ...prev,
      departments: [...prev.departments, newDept],
    }));
    notify(`Department "${dept.name}" created.`);
  };

  const updateDepartmentLimits = (
    deptId: string,
    workloadThreshold: number,
    staffCount: number
  ) => {
    setState((prev) => ({
      ...prev,
      departments: prev.departments.map((d) =>
        d.id === deptId ? { ...d, workloadThreshold, staffCount } : d
      ),
    }));
    notify('Department capacity limits updated.');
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
        loginAsUser,
        logout,
        navigate,
        toggleDarkMode,
        updateProfile,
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
