import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import { useCampusCare } from '../context/CampusCareContext';
import { MONTHLY_TREND_DATA, WEEKLY_TREND_DATA } from '../data/seedData';
import { exportReportsToCsv } from '../utils/formatters';

export const AnalyticsReports: React.FC = () => {
  const { reports, departments, users, darkMode, notify } = useCampusCare();
  const [granularity, setGranularity] = useState<'monthly' | 'weekly'>('monthly');

  const chartData =
    granularity === 'monthly' ? MONTHLY_TREND_DATA : WEEKLY_TREND_DATA;

  const totalCount = reports.length;
  const resolvedCount = reports.filter(
    (r) => r.status === 'Solved' || r.status === 'Closed'
  ).length;
  const resolutionRate =
    totalCount > 0 ? ((resolvedCount / totalCount) * 100).toFixed(1) : '0.0';
  const totalStaff = departments.reduce((s, d) => s + d.staffCount, 0);

  const avgResolveHours = useMemo(() => {
    if (departments.length === 0) return '0.0';
    const avg =
      departments.reduce((s, d) => s + d.avgResolveHours, 0) / departments.length;
    return avg.toFixed(1);
  }, [departments]);

  const categoryBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    reports.forEach((r) => {
      counts[r.category] = (counts[r.category] ?? 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, count]) => ({
        name,
        count,
        pct: totalCount > 0 ? Math.round((count / totalCount) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [reports, totalCount]);

  const handleExportCsv = () => {
    exportReportsToCsv(reports, departments, users, 'campuscare-analytics-export.csv');
    notify('Downloaded raw ticket dataset as CSV.');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#00152f] dark:text-white tracking-tight font-display">
            Analytics &amp; Reports
          </h1>
          <p className="text-sm sm:text-base text-[#43474e] dark:text-slate-400 mt-1">
            Monitor campus issue volume, category distribution, and department turnaround times.
          </p>
        </div>
        <div className="flex items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#eff4ff] dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Print Summary
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0051d5] hover:bg-[#0044b3] text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
            Total Issues Logged
          </p>
          <p className="text-3xl font-bold text-[#00152f] dark:text-white mt-2 tabular-nums font-display">
            {totalCount}
          </p>
          <p className="text-xs text-[#43474e] dark:text-slate-400 mt-1">
            Active workspace records
          </p>
        </div>
        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
            Avg. Resolution Time
          </p>
          <p className="text-3xl font-bold text-[#00152f] dark:text-white mt-2 tabular-nums font-display">
            {avgResolveHours} hrs
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
            Across all departments
          </p>
        </div>
        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
            Resolution Rate
          </p>
          <p className="text-3xl font-bold text-[#00152f] dark:text-white mt-2 tabular-nums font-display">
            {resolutionRate}%
          </p>
          <p className="text-xs text-[#43474e] dark:text-slate-400 mt-1 tabular-nums">
            {resolvedCount} of {totalCount} completed
          </p>
        </div>
        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
            Active Staff Roster
          </p>
          <p className="text-3xl font-bold text-[#00152f] dark:text-white mt-2 tabular-nums font-display">
            {totalStaff}
          </p>
          <p className="text-xs text-[#43474e] dark:text-slate-400 mt-1 tabular-nums">
            Across {departments.length} departments
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
                Issue Trends Over Time
              </h2>
              <p className="text-xs text-[#43474e] dark:text-slate-400 mt-0.5">
                Historical submitted vs. resolved campus maintenance volume.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#eff4ff] dark:bg-slate-800 border border-[#dce3f4] dark:border-slate-700 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setGranularity('monthly')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  granularity === 'monthly'
                    ? 'bg-white dark:bg-slate-900 text-[#00152f] dark:text-white shadow-xs font-semibold'
                    : 'text-[#43474e] dark:text-slate-400'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setGranularity('weekly')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  granularity === 'weekly'
                    ? 'bg-white dark:bg-slate-900 text-[#00152f] dark:text-white shadow-xs font-semibold'
                    : 'text-[#43474e] dark:text-slate-400'
                }`}
              >
                Weekly
              </button>
            </div>
          </div>

          <div className="h-68 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={darkMode ? '#1e293b' : '#e5eeff'}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: darkMode ? '#94a3b8' : '#43474e', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: darkMode ? '#94a3b8' : '#43474e', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
                    borderColor: darkMode ? '#334155' : '#d4daf0',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: darkMode ? '#f1f5f9' : '#0b1c30',
                  }}
                />
                <Bar dataKey="submitted" name="Submitted" fill="#0051d5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#0d9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-5 text-xs text-[#43474e] dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0051d5]" />
              Submitted
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0d9488]" />
              Resolved
            </span>
          </div>
        </section>

        {/* Category Breakdown (live computed from reports state) */}
        <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
              Category Breakdown
            </h2>
            <p className="text-xs text-[#43474e] dark:text-slate-400 mt-0.5">
              Live share of submitted reports by issue type.
            </p>
          </div>

          <div className="space-y-4 my-auto">
            {categoryBreakdown.map((item, idx) => {
              const barColors = [
                'bg-[#0051d5]',
                'bg-[#0d9488]',
                'bg-[#00152f] dark:bg-blue-400',
                'bg-amber-600',
                'bg-slate-500',
              ];
              return (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#0b1c30] dark:text-slate-200 truncate">
                      {item.name}
                    </span>
                    <span className="text-xs font-semibold text-[#43474e] dark:text-slate-400 tabular-nums shrink-0 ml-2">
                      {item.count} ({item.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#e5eeff] dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColors[idx % barColors.length]}`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-[#43474e] dark:text-slate-400 pt-3 border-t border-[#e5eeff] dark:border-slate-800">
            Updated automatically as new reports are submitted.
          </p>
        </section>
      </div>

      {/* Department Resolution & Exports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
              Average Resolution Time by Department
            </h2>
            <p className="text-xs text-[#43474e] dark:text-slate-400 mt-0.5">
              Mean turnaround from submission to solved status.
            </p>
          </div>
          <div className="divide-y divide-[#e5eeff] dark:divide-slate-800">
            {departments.map((dept) => {
              const activeTickets = reports.filter(
                (r) =>
                  r.assignedDepartmentId === dept.id &&
                  r.status !== 'Solved' &&
                  r.status !== 'Closed'
              ).length;
              return (
                <div
                  key={dept.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-medium text-[#0b1c30] dark:text-slate-100">
                      {dept.name}
                    </p>
                    <p className="text-xs text-[#43474e] dark:text-slate-400 tabular-nums">
                      {activeTickets} open ticket{activeTickets === 1 ? '' : 's'}
                    </p>
                  </div>
                  <span className="text-sm font-mono font-semibold text-[#00152f] dark:text-blue-300 tabular-nums">
                    {dept.avgResolveHours} hrs
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
                Export Options
              </h2>
              <p className="text-xs text-[#43474e] dark:text-slate-400 mt-0.5">
                Generate printable summaries or download spreadsheets for campus review.
              </p>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4 p-4 rounded-lg border border-[#e5eeff] dark:border-slate-800 bg-[#f8f9ff] dark:bg-slate-800/40">
                <div>
                  <p className="text-sm font-semibold text-[#0b1c30] dark:text-slate-100">
                    Executive Summary (Printable)
                  </p>
                  <p className="text-xs text-[#43474e] dark:text-slate-400">
                    Includes KPIs, trend chart, and department averages.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3 py-1.5 rounded-lg border border-[#c4c6cf] dark:border-slate-700 text-xs font-medium hover:bg-white dark:hover:bg-slate-800 shrink-0"
                >
                  Print
                </button>
              </div>
              <div className="flex items-center justify-between gap-4 p-4 rounded-lg border border-[#e5eeff] dark:border-slate-800 bg-[#f8f9ff] dark:bg-slate-800/40">
                <div>
                  <p className="text-sm font-semibold text-[#0b1c30] dark:text-slate-100">
                    Raw Ticket CSV Dataset
                  </p>
                  <p className="text-xs text-[#43474e] dark:text-slate-400">
                    Complete list of reports, status, locations, and staff assignments.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-3 py-1.5 rounded-lg bg-[#0051d5] text-white text-xs font-medium hover:bg-[#0044b3] shrink-0"
                >
                  Download
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
