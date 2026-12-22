import React from 'react';
import {
  PlusCircle,
  ArrowRight,
  ClipboardList,
  Clock,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import { useCampusCare } from '../context/CampusCareContext';
import { StatusLabel } from './StatusIndicator';
import { formatShortDate } from '../utils/formatters';

export const StudentDashboard: React.FC = () => {
  const { currentUser, reports, departments, navigate } = useCampusCare();

  const myReports = reports.filter((r) => r.reporterId === currentUser?.id);
  const totalCount = myReports.length;
  const pendingCount = myReports.filter(
    (r) => r.status === 'Pending' || r.status === 'Assigned'
  ).length;
  const inProgressCount = myReports.filter((r) => r.status === 'In Progress').length;
  const solvedCount = myReports.filter(
    (r) => r.status === 'Solved' || r.status === 'Closed'
  ).length;
  const resolutionRate = totalCount > 0 ? Math.round((solvedCount / totalCount) * 100) : 0;

  const recentReports = myReports.slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Header Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#e5eeff] dark:border-slate-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#00152f] dark:text-white tracking-tight font-display">
            Welcome back, {currentUser?.name.split(' ')[0]}
          </h1>
          <p className="text-sm sm:text-base text-[#43474e] dark:text-slate-400 mt-1">
            Submit campus maintenance problems and follow every status update in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('new-report')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#00152f] dark:bg-[#0051d5] hover:bg-[#0f2a4a] dark:hover:bg-[#0044b3] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          Report New Problem
        </button>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
              Total Submitted
            </p>
            <p className="text-3xl font-bold text-[#00152f] dark:text-white mt-2 tabular-nums font-display">
              {totalCount}
            </p>
            <p className="text-xs text-[#43474e] dark:text-slate-400 mt-1">
              All personal reports
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#eff4ff] dark:bg-slate-800 text-[#0051d5] dark:text-blue-400 flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
              Pending &amp; Assigned
            </p>
            <p className="text-3xl font-bold text-[#00152f] dark:text-white mt-2 tabular-nums font-display">
              {pendingCount}
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
              Awaiting work start
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
              In Progress
            </p>
            <p className="text-3xl font-bold text-[#00152f] dark:text-white mt-2 tabular-nums font-display">
              {inProgressCount}
            </p>
            <p className="text-xs text-[#0051d5] dark:text-blue-400 mt-1">
              Actively being repaired
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#e5eeff] dark:bg-blue-950/40 text-[#0051d5] dark:text-blue-400 flex items-center justify-center shrink-0">
            <RefreshCw className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
              Solved &amp; Closed
            </p>
            <p className="text-3xl font-bold text-[#00152f] dark:text-white mt-2 tabular-nums font-display">
              {solvedCount}
            </p>
            <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
              {resolutionRate}% resolution rate
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* Recent Issue Tracking Table */}
      <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-6 py-4 border-b border-[#e5eeff] dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
              Recent Issue Tracking
            </h2>
            <p className="text-xs text-[#43474e] dark:text-slate-400 mt-0.5">
              Live updates on campus problems you have reported.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('my-reports')}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#0051d5] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
          >
            View All
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {recentReports.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-[#0b1c30] dark:text-slate-200">
              You have not submitted any problems yet.
            </p>
            <p className="text-xs text-[#43474e] dark:text-slate-400">
              Spot a broken fan, water leak, or lab issue? File your first report to get a tracking number.
            </p>
            <button
              type="button"
              onClick={() => navigate('new-report')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0051d5] text-white text-sm font-medium hover:bg-[#0044b3] transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              Report First Problem
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#eff4ff] dark:bg-slate-800/70 border-b border-[#e5eeff] dark:border-slate-800 text-xs font-semibold text-[#43474e] dark:text-slate-300">
                  <th className="px-6 py-3">Tracking ID</th>
                  <th className="px-6 py-3">Problem</th>
                  <th className="px-6 py-3">Department</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Submitted</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5eeff] dark:divide-slate-800 text-sm">
                {recentReports.map((report) => {
                  const dept = departments.find((d) => d.id === report.assignedDepartmentId);
                  return (
                    <tr
                      key={report.id}
                      onClick={() => navigate('report-details', report.id)}
                      className="hover:bg-[#f8f9ff] dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-3.5 font-mono text-xs font-semibold text-[#00152f] dark:text-blue-300 tabular-nums whitespace-nowrap">
                        {report.trackingNumber}
                      </td>
                      <td className="px-6 py-3.5 max-w-xs">
                        <p className="font-medium text-[#0b1c30] dark:text-slate-100 truncate">
                          {report.title}
                        </p>
                        <p className="text-xs text-[#43474e] dark:text-slate-400 truncate mt-0.5">
                          {report.location} · {report.category}
                        </p>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-[#43474e] dark:text-slate-300 whitespace-nowrap">
                        {dept ? dept.shortName : 'Unassigned'}
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusLabel status={report.status} />
                      </td>
                      <td className="px-6 py-3.5 text-xs text-[#43474e] dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {formatShortDate(report.createdAt)}
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate('report-details', report.id);
                          }}
                          className="text-xs font-semibold text-[#0051d5] dark:text-blue-400 hover:underline"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
