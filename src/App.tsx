import React from 'react';
import { CampusCareProvider, useCampusCare } from './context/CampusCareContext';
import { LoginScreen } from './components/LoginScreen';
import { AppShell } from './components/AppShell';
import { StudentDashboard } from './components/StudentDashboard';
import { NewProblemForm } from './components/NewProblemForm';
import { MyReportsList } from './components/MyReportsList';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminReportsManagement } from './components/AdminReportsManagement';
import { DepartmentManagement } from './components/DepartmentManagement';
import { AnalyticsReports } from './components/AnalyticsReports';
import { StaffDashboard } from './components/StaffDashboard';
import { StaffTaskUpdate } from './components/StaffTaskUpdate';
import { ReportDetailsView } from './components/ReportDetailsView';
import { UserSettings } from './components/UserSettings';
import { HelpDeskView } from './components/HelpDeskView';
import { ToastStack } from './components/ToastStack';

const CampusCareApp: React.FC = () => {
  const { currentUser, authLoading, activeView } = useCampusCare();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8f9ff] dark:bg-slate-950 text-[#00152f] dark:text-slate-100">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#0051d5] border-t-transparent animate-spin" />
          <p className="text-sm font-medium text-[#43474e] dark:text-slate-400">
            Verifying session…
          </p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginScreen />
        <ToastStack />
      </>
    );
  }

  const renderView = () => {
    switch (activeView) {
      case 'new-report':
        return <NewProblemForm />;
      case 'my-reports':
        return currentUser.role === 'student' ? (
          <MyReportsList />
        ) : (
          <AdminReportsManagement />
        );
      case 'admin-reports':
        return currentUser.role === 'admin' ? (
          <AdminReportsManagement />
        ) : currentUser.role === 'student' ? (
          <MyReportsList />
        ) : (
          <StaffDashboard />
        );
      case 'departments':
        return currentUser.role === 'admin' ? (
          <DepartmentManagement />
        ) : (
          <HelpDeskView />
        );
      case 'analytics':
        return currentUser.role === 'admin' ? (
          <AnalyticsReports />
        ) : (
          <StudentDashboard />
        );
      case 'report-details':
        return <ReportDetailsView />;
      case 'staff-task-update':
        return currentUser.role === 'staff' || currentUser.role === 'admin' ? (
          <StaffTaskUpdate />
        ) : (
          <ReportDetailsView />
        );
      case 'settings':
        return <UserSettings />;
      case 'help':
        return <HelpDeskView />;
      case 'dashboard':
      default:
        if (currentUser.role === 'admin') return <AdminDashboard />;
        if (currentUser.role === 'staff') return <StaffDashboard />;
        return <StudentDashboard />;
    }
  };

  return (
    <>
      <AppShell>{renderView()}</AppShell>
      <ToastStack />
    </>
  );
};

export default function App() {
  return (
    <CampusCareProvider>
      <CampusCareApp />
    </CampusCareProvider>
  );
}
