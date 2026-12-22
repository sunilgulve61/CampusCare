import React, { useMemo, useState } from 'react';
import {
  Play,
  Check,
  MapPin,
  SlidersHorizontal,
  Info,
  Clock,
} from 'lucide-react';
import { useCampusCare } from '../context/CampusCareContext';
import { PriorityLabel, StatusLabel } from './StatusIndicator';
import { formatRelativeTime } from '../utils/formatters';

export const StaffDashboard: React.FC = () => {
  const { currentUser, reports, departments, updateReportStatus, navigate } =
    useCampusCare();
  const [scope, setScope] = useState<'active' | 'all'>('active');
  const [prioritySort, setPrioritySort] = useState(false);

  const staffDept = departments.find((d) => d.id === currentUser?.departmentId);

  const assignedReports = useMemo(() => {
    const priorityRank: Record<string, number> = { High: 3, Medium: 2, Low: 1 };
    return reports
      .filter(
        (r) =>
          r.assignedStaffId === currentUser?.id ||
          (!r.assignedStaffId &&
            currentUser?.departmentId &&
            r.assignedDepartmentId === currentUser.departmentId)
      )
      .filter((r) => {
        if (scope === 'active') {
          return r.status !== 'Solved' && r.status !== 'Closed';
        }
        return true;
      })
      .sort((a, b) => {
        if (prioritySort) {
          return priorityRank[b.priority] - priorityRank[a.priority];
        }
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [reports, currentUser?.id, currentUser?.departmentId, scope, prioritySort]);

  const allMyAssigned = reports.filter(
    (r) =>
      r.assignedStaffId === currentUser?.id ||
      (!r.assignedStaffId &&
        currentUser?.departmentId &&
        r.assignedDepartmentId === currentUser.departmentId)
  );
  const activeCount = allMyAssigned.filter(
    (r) => r.status !== 'Solved' && r.status !== 'Closed'
  ).length;
  const urgentCount = allMyAssigned.filter(
    (r) =>
      r.priority === 'High' && r.status !== 'Solved' && r.status !== 'Closed'
  ).length;
  const completedCount = allMyAssigned.filter(
    (r) => r.status === 'Solved' || r.status === 'Closed'
  ).length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#00152f] dark:text-white tracking-tight font-display">
            Staff Workspace
          </h1>
          <p className="text-sm sm:text-base text-[#43474e] dark:text-slate-400 mt-1">
            {currentUser?.name} · {staffDept?.name ?? currentUser?.departmentLabel}. You have{' '}
            <span className="font-semibold text-[#00152f] dark:text-white tabular-nums">
              {activeCount}
            </span>{' '}
            active assigned task{activeCount === 1 ? '' : 's'}.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 shrink-0">
          <div className="rounded-lg border border-[#e5eeff] dark:border-slate-800 bg-[#eff4ff] dark:bg-slate-800 px-4 py-3 text-center">
            <span className="block text-2xl font-bold text-[#00152f] dark:text-white tabular-nums font-display">
              {activeCount}
            </span>
            <span className="text-xs text-[#43474e] dark:text-slate-400 whitespace-nowrap">
              Active Assigned
            </span>
          </div>
          <div className="rounded-lg border border-[#e5eeff] dark:border-slate-800 bg-[#eff4ff] dark:bg-slate-800 px-4 py-3 text-center">
            <span className="block text-2xl font-bold text-red-700 dark:text-red-400 tabular-nums font-display">
              {urgentCount}
            </span>
            <span className="text-xs text-[#43474e] dark:text-slate-400 whitespace-nowrap">
              High Priority
            </span>
          </div>
          <div className="rounded-lg border border-[#e5eeff] dark:border-slate-800 bg-[#eff4ff] dark:bg-slate-800 px-4 py-3 text-center">
            <span className="block text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums font-display">
              {completedCount}
            </span>
            <span className="text-xs text-[#43474e] dark:text-slate-400 whitespace-nowrap">
              Completed
            </span>
          </div>
        </div>
      </section>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
                Assigned Problems Queue
              </h2>
              <p className="text-xs text-[#43474e] dark:text-slate-400 mt-0.5">
                Start work, add notes, or mark assigned tasks solved.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#eff4ff] dark:bg-slate-800 border border-[#dce3f4] dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setScope('active')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    scope === 'active'
                      ? 'bg-white dark:bg-slate-900 text-[#00152f] dark:text-white shadow-xs font-semibold'
                      : 'text-[#43474e] dark:text-slate-400'
                  }`}
                >
                  Active
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    scope === 'all'
                      ? 'bg-white dark:bg-slate-900 text-[#00152f] dark:text-white shadow-xs font-semibold'
                      : 'text-[#43474e] dark:text-slate-400'
                  }`}
                >
                  All History
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPrioritySort((p) => !p)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                  prioritySort
                    ? 'bg-[#00152f] dark:bg-[#0051d5] text-white border-[#00152f] dark:border-[#0051d5]'
                    : 'border-[#c4c6cf] dark:border-slate-700 text-[#0b1c30] dark:text-slate-200 hover:bg-[#eff4ff] dark:hover:bg-slate-800'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                By Priority
              </button>
            </div>
          </div>

          {assignedReports.length === 0 ? (
            <div className="p-10 text-center rounded-lg border border-dashed border-[#dce3f4] dark:border-slate-700 space-y-2">
              <p className="text-sm font-medium text-[#0b1c30] dark:text-slate-200">
                No {scope === 'active' ? 'active ' : ''}problems assigned to you right now.
              </p>
              <p className="text-xs text-[#43474e] dark:text-slate-400">
                When an administrator routes a report to you, it will appear here immediately.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {assignedReports.map((report) => (
                <div
                  key={report.id}
                  className="rounded-xl border border-[#dce3f4] dark:border-slate-800 bg-[#f8f9ff] dark:bg-slate-800/50 p-4 space-y-3.5 hover:border-[#0051d5] transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <PriorityLabel priority={report.priority} />
                      <span className="text-[#c4c6cf] dark:text-slate-600">·</span>
                      <span className="font-mono text-xs font-semibold text-[#00152f] dark:text-blue-300 tabular-nums">
                        {report.trackingNumber}
                      </span>
                      <span className="text-[#c4c6cf] dark:text-slate-600">·</span>
                      <StatusLabel status={report.status} />
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-[#43474e] dark:text-slate-400 tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      Updated {formatRelativeTime(report.updatedAt)}
                    </span>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => navigate('staff-task-update', report.id)}
                        className="text-left text-base font-semibold text-[#0b1c30] dark:text-white hover:text-[#0051d5] dark:hover:text-blue-400 transition-colors"
                      >
                        {report.title}
                      </button>
                      <p className="text-xs text-[#43474e] dark:text-slate-400 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {report.location} · {report.category} · Progress: {report.progress}%
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {report.status === 'Assigned' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateReportStatus(
                              report.id,
                              'In Progress',
                              'Technician started on-site inspection and work.',
                              40
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0051d5] hover:bg-[#0044b3] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                          <Play className="w-3.5 h-3.5" />
                          Start Work
                        </button>
                      )}
                      {report.status !== 'Solved' && report.status !== 'Closed' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateReportStatus(
                              report.id,
                              'Solved',
                              'Work completed and verified by assigned staff.',
                              100
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Mark Solved
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => navigate('staff-task-update', report.id)}
                        className="px-3 py-2 rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#eff4ff] dark:hover:bg-slate-800 text-xs font-medium text-[#0b1c30] dark:text-slate-200 transition-colors whitespace-nowrap"
                      >
                        Update Task
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right Column: Schedule & Shift Notes */}
        <div className="space-y-6">
          <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
                Today’s Schedule
              </h2>
              <span className="text-xs font-medium text-[#43474e] dark:text-slate-400">
                On Shift
              </span>
            </div>
            <div className="divide-y divide-[#e5eeff] dark:divide-slate-800">
              <div className="flex items-start gap-3 pb-3.5">
                <div className="w-16 rounded-lg bg-[#00152f] dark:bg-slate-800 text-white px-2 py-2 text-center shrink-0">
                  <span className="block text-xs font-mono font-semibold tabular-nums">08:00</span>
                  <span className="block text-[10px] text-slate-300">AM</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0b1c30] dark:text-slate-100">
                    Morning Equipment Check
                  </p>
                  <p className="text-xs text-[#43474e] dark:text-slate-400 mt-0.5">
                    Maintenance Bay 3
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 py-3.5">
                <div className="w-16 rounded-lg bg-[#0051d5] text-white px-2 py-2 text-center shrink-0">
                  <span className="block text-xs font-mono font-semibold tabular-nums">10:30</span>
                  <span className="block text-[10px] text-blue-100">AM</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0b1c30] dark:text-slate-100">
                    Field Inspection Rounds
                  </p>
                  <p className="text-xs text-[#43474e] dark:text-slate-400 mt-0.5">
                    Science Hall &amp; Central Quad
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 pt-3.5">
                <div className="w-16 rounded-lg bg-[#eff4ff] dark:bg-slate-800 text-[#00152f] dark:text-slate-200 px-2 py-2 text-center shrink-0">
                  <span className="block text-xs font-mono font-semibold tabular-nums">02:00</span>
                  <span className="block text-[10px] text-[#43474e] dark:text-slate-400">PM</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0b1c30] dark:text-slate-100">
                    Afternoon Ticket Handoff
                  </p>
                  <p className="text-xs text-[#43474e] dark:text-slate-400 mt-0.5">
                    Facilities Desk
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-[#eff4ff] dark:bg-slate-900 p-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#00152f] dark:text-white font-display">
              Shift Notes
            </h3>
            <p className="text-xs text-[#43474e] dark:text-slate-300 leading-relaxed">
              Coordinate classroom entries with the front desk before starting electrical or projector repairs during active lectures.
            </p>
            <p className="text-[11px] font-medium text-[#00152f] dark:text-blue-300 flex items-center gap-1.5 pt-1">
              <Info className="w-3.5 h-3.5" />
              Updated by Facilities Supervisor
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
