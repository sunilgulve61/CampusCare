import React, { useMemo, useState } from 'react';
import { Search, Eye, PlusCircle } from 'lucide-react';
import { useCampusCare } from '../context/CampusCareContext';
import { ReportStatus } from '../types/campuscare';
import { StatusLabel } from './StatusIndicator';
import { formatShortDate } from '../utils/formatters';

const STATUS_TABS: Array<'All' | ReportStatus> = [
  'All',
  'Pending',
  'Assigned',
  'In Progress',
  'Solved',
  'Closed',
];

export const MyReportsList: React.FC = () => {
  const { currentUser, reports, navigate } = useCampusCare();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ReportStatus>('All');

  const myReports = useMemo(
    () => reports.filter((r) => r.reporterId === currentUser?.id),
    [reports, currentUser?.id]
  );

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      All: myReports.length,
      Pending: 0,
      Assigned: 0,
      'In Progress': 0,
      Solved: 0,
      Closed: 0,
    };
    myReports.forEach((r) => {
      map[r.status] = (map[r.status] ?? 0) + 1;
    });
    return map;
  }, [myReports]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myReports.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.trackingNumber.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [myReports, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#00152f] dark:text-white tracking-tight font-display">
            My Reported Issues
          </h1>
          <p className="text-sm sm:text-base text-[#43474e] dark:text-slate-400 mt-1">
            Track the status and resolution history of every report you have submitted.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('new-report')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0051d5] hover:bg-[#0044b3] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          New Report
        </button>
      </div>

      {/* Status summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {(['Pending', 'Assigned', 'In Progress', 'Solved', 'Closed'] as ReportStatus[]).map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(statusFilter === st ? 'All' : st)}
              className={`rounded-xl border p-4 text-left transition-colors ${
                statusFilter === st
                  ? 'border-[#0051d5] bg-[#eff4ff] dark:bg-blue-950/30'
                  : 'border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-[#f8f9ff] dark:hover:bg-slate-800/60'
              }`}
            >
              <span className="text-xs text-[#43474e] dark:text-slate-400">{st}</span>
              <p className="text-2xl font-bold text-[#00152f] dark:text-white mt-1 tabular-nums font-display">
                {counts[st]}
              </p>
            </button>
          )
        )}
      </div>

      {/* Search + Segmented Status Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-[#74777f] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tracking #, title, or room..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#0b1c30] dark:text-slate-100 placeholder:text-[#74777f] focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#eff4ff] dark:bg-slate-900 border border-[#dce3f4] dark:border-slate-800 overflow-x-auto">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === tab
                  ? 'bg-white dark:bg-slate-800 text-[#00152f] dark:text-white shadow-xs font-semibold'
                  : 'text-[#43474e] dark:text-slate-400 hover:text-[#00152f] dark:hover:text-white'
              }`}
            >
              {tab} ({counts[tab]})
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-[#0b1c30] dark:text-slate-200">
              No matching reports found.
            </p>
            <p className="text-xs text-[#43474e] dark:text-slate-400">
              Try clearing your search or selecting a different status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#eff4ff] dark:bg-slate-800/70 border-b border-[#e5eeff] dark:border-slate-800 text-xs font-semibold text-[#43474e] dark:text-slate-300">
                  <th className="px-5 py-3">Tracking No.</th>
                  <th className="px-5 py-3">Title &amp; Category</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Submitted</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5eeff] dark:divide-slate-800 text-sm">
                {filtered.map((report) => (
                  <tr
                    key={report.id}
                    onClick={() => navigate('report-details', report.id)}
                    className="hover:bg-[#f8f9ff] dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#00152f] dark:text-blue-300 tabular-nums whitespace-nowrap">
                      {report.trackingNumber}
                    </td>
                    <td className="px-5 py-3.5 max-w-sm">
                      <p className="font-medium text-[#0b1c30] dark:text-slate-100 truncate">
                        {report.title}
                      </p>
                      <p className="text-xs text-[#43474e] dark:text-slate-400 truncate mt-0.5">
                        {report.category} · {report.priority} priority
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#43474e] dark:text-slate-300 whitespace-nowrap">
                      {report.location}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#43474e] dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {formatShortDate(report.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusLabel status={report.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate('report-details', report.id);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#0051d5] dark:text-blue-400 hover:bg-[#eff4ff] dark:hover:bg-slate-800 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="px-5 py-3 border-t border-[#e5eeff] dark:border-slate-800 bg-[#f8f9ff] dark:bg-slate-900/80 text-xs text-[#43474e] dark:text-slate-400 tabular-nums">
          Showing {filtered.length} of {myReports.length} personal reports
        </div>
      </div>
    </div>
  );
};
