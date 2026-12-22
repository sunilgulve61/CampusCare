import React, { useState } from 'react';
import {
  ClipboardList,
  Clock,
  RefreshCw,
  CheckCircle2,
  Download,
  Plus,
  AlertTriangle,
  UserPlus,
  ArrowRight,
} from 'lucide-react';
import { useCampusCare } from '../context/CampusCareContext';
import { CampusReport } from '../types/campuscare';
import { AssignModal } from './AssignModal';
import { PriorityLabel } from './StatusIndicator';
import { exportReportsToCsv, formatRelativeTime } from '../utils/formatters';

export const AdminDashboard: React.FC = () => {
  const { reports, departments, users, assignReport, navigate, notify } =
    useCampusCare();
  const [assignTarget, setAssignTarget] = useState<CampusReport | null>(null);
  const [deptFilter, setDeptFilter] = useState<'all' | 'active' | 'high'>('all');

  const totalReports = reports.length;
  const unassignedReports = reports.filter((r) => r.status === 'Pending');
  const inProgressCount = reports.filter(
    (r) => r.status === 'Assigned' || r.status === 'In Progress'
  ).length;
  const solvedCount = reports.filter(
    (r) => r.status === 'Solved' || r.status === 'Closed'
  ).length;
  const resolutionRate =
    totalReports > 0 ? ((solvedCount / totalReports) * 100).toFixed(1) : '0.0';

  const highPriorityAlerts = reports
    .filter(
      (r) => r.priority === 'High' && r.status !== 'Solved' && r.status !== 'Closed'
    )
    .slice(0, 4);

  const visibleDepartments = departments.filter((d) => {
    const active = reports.filter(
      (r) =>
        r.assignedDepartmentId === d.id &&
        r.status !== 'Solved' &&
        r.status !== 'Closed'
    ).length;
    if (deptFilter === 'active') return active > 0;
    if (deptFilter === 'high') return active >= 2;
    return true;
  });

  const handleExport = () => {
    exportReportsToCsv(reports, departments, users, 'campuscare-overview.csv');
    notify('Exported all campus reports as CSV.');
  };

  return (
    <div className="space-y-8">
      {/* Page Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#e5eeff] dark:border-slate-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#00152f] dark:text-white tracking-tight font-display">
            Admin Dashboard
          </h1>
          <p className="text-sm sm:text-base text-[#43474e] dark:text-slate-400 mt-1">
            Oversight of all campus problem reports, pending assignments, and department workload.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#eff4ff] dark:hover:bg-slate-800 text-sm font-medium text-[#0b1c30] dark:text-slate-200 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => navigate('new-report')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00152f] dark:bg-[#0051d5] hover:bg-[#0f2a4a] dark:hover:bg-[#0044b3] text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Ticket
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
              Total Reports
            </p>
            <p className="text-3xl font-bold text-[#00152f] dark:text-white mt-2 tabular-nums font-display">
              {totalReports}
            </p>
            <p className="text-xs text-[#43474e] dark:text-slate-400 mt-1">
              Full campus archive
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#eff4ff] dark:bg-slate-800 text-[#00152f] dark:text-slate-200 flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
              Unassigned / Pending
            </p>
            <p className="text-3xl font-bold text-red-700 dark:text-red-400 mt-2 tabular-nums font-display">
              {unassignedReports.length}
            </p>
            <p className="text-xs text-red-700 dark:text-red-400 mt-1">
              {unassignedReports.length > 0 ? 'Waiting for routing' : 'Queue cleared'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
              Assigned &amp; In Progress
            </p>
            <p className="text-3xl font-bold text-[#00152f] dark:text-white mt-2 tabular-nums font-display">
              {inProgressCount}
            </p>
            <p className="text-xs text-[#0051d5] dark:text-blue-400 mt-1">
              Active field work
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#e5eeff] dark:bg-blue-950/40 text-[#0051d5] dark:text-blue-400 flex items-center justify-center shrink-0">
            <RefreshCw className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
              Resolution Rate
            </p>
            <p className="text-3xl font-bold text-[#00152f] dark:text-white mt-2 tabular-nums font-display">
              {resolutionRate}%
            </p>
            <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
              {solvedCount} solved or closed
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* Queue & High Priority Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-[#e5eeff] dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
                Quick Assignment Queue
              </h2>
              <p className="text-xs text-[#43474e] dark:text-slate-400 mt-0.5">
                Pending reports waiting to be sent to a department or staff member.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('admin-reports')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0051d5] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              View All ({totalReports})
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {unassignedReports.length === 0 ? (
            <div className="p-10 text-center space-y-2 my-auto">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <p className="text-sm font-medium text-[#0b1c30] dark:text-slate-100">
                All pending reports have been assigned.
              </p>
              <p className="text-xs text-[#43474e] dark:text-slate-400">
                New submissions from students will appear here for triage.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#eff4ff] dark:bg-slate-800/70 border-b border-[#e5eeff] dark:border-slate-800 text-xs font-semibold text-[#43474e] dark:text-slate-300">
                    <th className="px-5 py-3">Issue ID</th>
                    <th className="px-5 py-3">Problem &amp; Location</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Submitted</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5eeff] dark:divide-slate-800 text-sm">
                  {unassignedReports.map((report) => (
                    <tr
                      key={report.id}
                      onClick={() => navigate('report-details', report.id)}
                      className="hover:bg-[#f8f9ff] dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#00152f] dark:text-blue-300 tabular-nums whitespace-nowrap">
                        {report.trackingNumber}
                      </td>
                      <td className="px-5 py-3.5 max-w-xs">
                        <p className="font-medium text-[#0b1c30] dark:text-slate-100 truncate">
                          {report.title}
                        </p>
                        <p className="text-xs text-[#43474e] dark:text-slate-400 truncate mt-0.5">
                          {report.location} · by {report.reporterName}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#43474e] dark:text-slate-300 whitespace-nowrap">
                        {report.category}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#43474e] dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {formatRelativeTime(report.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setAssignTarget(report);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0051d5] hover:bg-[#0044b3] text-white text-xs font-medium transition-colors"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Assign
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* High Priority Alerts */}
        <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
              High-Priority Alerts
            </h2>
            <span className="text-xs font-semibold text-red-700 dark:text-red-400 tabular-nums">
              {highPriorityAlerts.length} urgent
            </span>
          </div>

          {highPriorityAlerts.length === 0 ? (
            <p className="text-xs text-[#43474e] dark:text-slate-400 py-6 text-center">
              No unresolved high-priority alerts right now.
            </p>
          ) : (
            <div className="space-y-3">
              {highPriorityAlerts.map((alert) => (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => navigate('report-details', alert.id)}
                  className="w-full text-left rounded-lg border border-[#e5eeff] dark:border-slate-800 bg-[#f8f9ff] dark:bg-slate-800/50 hover:border-[#0051d5] p-3.5 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <PriorityLabel priority={alert.priority} />
                    <span className="text-[11px] text-[#43474e] dark:text-slate-400 tabular-nums">
                      {formatRelativeTime(alert.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#0b1c30] dark:text-slate-100 leading-snug">
                    {alert.title}
                  </p>
                  <p className="text-xs text-[#43474e] dark:text-slate-400 truncate">
                    {alert.location} · {alert.status}
                  </p>
                </button>
              ))}
            </div>
          )}

          {highPriorityAlerts.length > 0 && (
            <p className="text-xs text-[#43474e] dark:text-slate-400 flex items-center gap-1.5 pt-2 mt-auto border-t border-[#e5eeff] dark:border-slate-800">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              Select any alert to inspect or reassign immediately.
            </p>
          )}
        </section>
      </div>

      {/* Department Workload Breakdown */}
      <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
              Department Workload Breakdown
            </h2>
            <p className="text-xs text-[#43474e] dark:text-slate-400 mt-0.5">
              Live active ticket counts and capacity across campus teams.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#eff4ff] dark:bg-slate-800 border border-[#dce3f4] dark:border-slate-700 self-start sm:self-auto">
            {(
              [
                ['all', 'All'],
                ['active', 'With Active'],
                ['high', 'Busier'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDeptFilter(key)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  deptFilter === key
                    ? 'bg-white dark:bg-slate-900 text-[#00152f] dark:text-white shadow-xs font-semibold'
                    : 'text-[#43474e] dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {visibleDepartments.map((dept) => {
            const activeTickets = reports.filter(
              (r) =>
                r.assignedDepartmentId === dept.id &&
                r.status !== 'Solved' &&
                r.status !== 'Closed'
            ).length;
            const loadPct = Math.min(
              100,
              Math.round((activeTickets / Math.max(1, dept.workloadThreshold / 3)) * 100)
            );
            const barColor =
              loadPct >= 80
                ? 'bg-red-600'
                : loadPct >= 50
                  ? 'bg-[#0051d5]'
                  : 'bg-emerald-600';

            return (
              <div
                key={dept.id}
                className="rounded-xl border border-[#e5eeff] dark:border-slate-800 bg-[#f8f9ff] dark:bg-slate-800/50 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#0b1c30] dark:text-slate-100">
                      {dept.name}
                    </h3>
                    <p className="text-xs text-[#43474e] dark:text-slate-400 mt-0.5 tabular-nums">
                      {activeTickets} active ticket{activeTickets === 1 ? '' : 's'}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#00152f] dark:text-slate-200 tabular-nums">
                    {loadPct}% Load
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#dce9ff] dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${barColor}`}
                    style={{ width: `${Math.max(loadPct, activeTickets > 0 ? 12 : 0)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-[#43474e] dark:text-slate-400 tabular-nums">
                  <span>Staff: {dept.staffCount}</span>
                  <span>Avg resolve: {dept.avgResolveHours} hrs</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <AssignModal
        open={Boolean(assignTarget)}
        title="Assign Report to Department"
        subtitle={
          assignTarget
            ? `${assignTarget.trackingNumber} · ${assignTarget.title}`
            : undefined
        }
        initialDepartmentId={assignTarget?.assignedDepartmentId}
        initialStaffId={assignTarget?.assignedStaffId}
        onClose={() => setAssignTarget(null)}
        onConfirm={(deptId, staffId) => {
          if (assignTarget) assignReport(assignTarget.id, deptId, staffId);
        }}
      />
    </div>
  );
};
