import React, { useState } from 'react';
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  Building2,
  BarChart3,
  Settings,
  HelpCircle,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Users,
  Moon,
  Sun,
} from 'lucide-react';
import { useCampusCare } from '../context/CampusCareContext';
import { AppView } from '../types/campuscare';

interface NavItem {
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    currentUser,
    activeView,
    navigate,
    logout,
    users,
    loginAsUser,
    darkMode,
    toggleDarkMode,
  } = useCampusCare();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!currentUser) return null;

  const navItems: NavItem[] =
    currentUser.role === 'student'
      ? [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'my-reports', label: 'My Reports', icon: FileText },
          { id: 'new-report', label: 'Report Issue', icon: PlusCircle },
          { id: 'settings', label: 'Settings', icon: Settings },
        ]
      : currentUser.role === 'staff'
        ? [
            { id: 'dashboard', label: 'Assigned Work', icon: LayoutDashboard },
            { id: 'settings', label: 'Settings', icon: Settings },
          ]
        : [
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'admin-reports', label: 'All Reports', icon: FileText },
            { id: 'departments', label: 'Departments', icon: Building2 },
            { id: 'analytics', label: 'Analytics', icon: BarChart3 },
            { id: 'settings', label: 'Settings', icon: Settings },
          ];

  const handleNav = (id: AppView) => {
    navigate(id);
    setMobileOpen(false);
  };

  const viewTitleMap: Record<AppView, string> = {
    dashboard:
      currentUser.role === 'admin'
        ? 'Admin Dashboard'
        : currentUser.role === 'staff'
          ? 'Staff Workspace'
          : 'Student Dashboard',
    'new-report': 'Report a Problem',
    'my-reports': 'My Reports',
    'admin-reports': 'Reports Management',
    departments: 'Department Management',
    analytics: 'Analytics & Reports',
    'report-details': 'Report Details',
    'staff-task-update': 'Update Assigned Task',
    settings: 'Account Preferences',
    help: 'Help & Campus Contacts',
  };

  const roleLabel =
    currentUser.role === 'admin'
      ? 'Admin Portal'
      : currentUser.role === 'staff'
        ? 'Staff Portal'
        : 'Student Portal';

  const quickSwitchTargets = [
    users.find((u) => u.id === 'usr-student-1'),
    users.find((u) => u.id === 'usr-admin-1'),
    users.find((u) => u.id === 'usr-staff-1'),
  ].filter(Boolean);

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full p-4">
      <div className="space-y-5">
        <div className="flex items-center justify-between px-2 pt-1">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#00152f] dark:text-white font-display whitespace-nowrap"
          >
            <span className="w-8 h-8 rounded-lg bg-[#00152f] dark:bg-[#0051d5] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
            CampusCare
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-[#43474e] dark:text-slate-400 hover:bg-[#e5eeff] dark:hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User profile block */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-[#dce3f4] dark:border-slate-700/80">
          <div className="w-10 h-10 rounded-full bg-[#0f2a4a] dark:bg-[#0051d5] text-white flex items-center justify-center text-sm font-bold shrink-0">
            {currentUser.initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#00152f] dark:text-slate-100 truncate">
              {currentUser.name}
            </p>
            <p className="text-xs text-[#43474e] dark:text-slate-400 truncate">
              {currentUser.email}
            </p>
          </div>
        </div>

        {/* Navigation links */}
        <nav className="flex flex-col gap-1" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeView === item.id ||
              (activeView === 'report-details' &&
                (item.id === 'my-reports' ||
                  item.id === 'admin-reports' ||
                  (currentUser.role === 'staff' && item.id === 'dashboard'))) ||
              (activeView === 'staff-task-update' && item.id === 'dashboard');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0051d5] text-white font-semibold'
                    : 'text-[#43474e] dark:text-slate-300 hover:bg-[#e5eeff] dark:hover:bg-slate-800 hover:text-[#00152f] dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Role preview switcher so testers can run the full PRD journey effortlessly */}
        <div className="pt-4 border-t border-[#dce3f4] dark:border-slate-800">
          <p className="px-2 text-xs font-medium text-[#43474e] dark:text-slate-400 mb-2 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            Switch Demo Role
          </p>
          <div className="flex flex-col gap-1">
            {quickSwitchTargets.map((target) => {
              if (!target) return null;
              const isCurrent = target.id === currentUser.id;
              return (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => {
                    loginAsUser(target.id);
                    setMobileOpen(false);
                  }}
                  className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs transition-colors ${
                    isCurrent
                      ? 'bg-[#dce9ff] dark:bg-slate-800 text-[#00152f] dark:text-white font-semibold'
                      : 'text-[#43474e] dark:text-slate-400 hover:bg-[#e5eeff] dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="capitalize truncate">
                    {target.role} · {target.name.split(' ')[0]}
                  </span>
                  {isCurrent && <span className="text-[11px]">Active</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom utility links */}
      <div className="flex flex-col gap-1 pt-4 border-t border-[#dce3f4] dark:border-slate-800">
        <button
          type="button"
          onClick={() => handleNav('help')}
          className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeView === 'help'
              ? 'bg-[#dce9ff] dark:bg-slate-800 text-[#00152f] dark:text-white font-semibold'
              : 'text-[#43474e] dark:text-slate-300 hover:bg-[#e5eeff] dark:hover:bg-slate-800'
          }`}
        >
          <HelpCircle className="w-4 h-4 shrink-0" />
          <span>Help Desk</span>
        </button>
        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f8f9ff] dark:bg-slate-950 text-[#0b1c30] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 h-screen sticky top-0 bg-[#eff4ff] dark:bg-slate-900 border-r border-[#dce3f4] dark:border-slate-800 no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/45"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#eff4ff] dark:bg-slate-900 h-full border-r border-[#dce3f4] dark:border-slate-800 z-50">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean sticky workspace top bar */}
        <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-[#e5eeff] dark:border-slate-800 no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="md:hidden p-2 rounded-lg text-[#00152f] dark:text-slate-100 hover:bg-[#eff4ff] dark:hover:bg-slate-800"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="text-[#43474e] dark:text-slate-400 hidden sm:inline whitespace-nowrap">
                  {roleLabel}
                </span>
                <span className="text-[#c4c6cf] dark:text-slate-600 hidden sm:inline">/</span>
                <span className="font-semibold text-[#00152f] dark:text-white truncate">
                  {viewTitleMap[activeView]}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="p-2 rounded-lg text-[#43474e] dark:text-slate-300 hover:bg-[#eff4ff] dark:hover:bg-slate-800 transition-colors"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {(currentUser.role === 'student' || currentUser.role === 'admin') &&
                activeView !== 'new-report' && (
                  <button
                    type="button"
                    onClick={() => navigate('new-report')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0051d5] hover:bg-[#0044b3] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span className="hidden sm:inline">Report Issue</span>
                    <span className="sm:hidden">Report</span>
                  </button>
                )}
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {children}
        </main>

        <footer className="border-t border-[#e5eeff] dark:border-slate-800 bg-[#eff4ff]/60 dark:bg-slate-900/60 mt-auto no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#43474e] dark:text-slate-400">
            <p>© 2026 CampusCare Platform. All rights reserved.</p>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => navigate('help')}
                className="hover:text-[#00152f] dark:hover:text-white transition-colors"
              >
                Support Contact
              </button>
              <button
                type="button"
                onClick={() => navigate('settings')}
                className="hover:text-[#00152f] dark:hover:text-white transition-colors"
              >
                Preferences
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
