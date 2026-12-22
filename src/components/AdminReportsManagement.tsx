import React, { useMemo, useState } from 'react';
import {
  Search,
  Download,
  Plus,
  UserPlus,
  Eye,
  Lock,
  CheckSquare,
} from 'lucide-react';
import { useCampusCare } from '../context/CampusCareContext';
import { CampusReport, ReportStatus } from '../types/campuscare';
import { StatusLabel } from './StatusIndicator';
import { AssignModal } from './AssignModal';
import { exportReportsToCsv, formatShortDate } from '../utils/formatters';

export const AdminReportsManagement: React.FC = () => {
  const {
    reports,
    departments,
    users,
    assignReport,
    bulkAssignReports,
    bulkCloseReports,
    navigate,
    notify,
  } = useCampusCare();

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'priority'>('newest');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [singleAssign, setSingleAssign] = useState<CampusReport | null>(null);
  const [bulkAssignOpen, setBulkAssignOpen] = useState(false);

  const priorityRank: Record<string, number> = { High: 3, Medium: 2, Low: 1 };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports
      .filter((r) => {
        if (deptFilter === 'unassigned' && r.assignedDepartmentId) return false;
        if (
          deptFilter !== 'all' &&
          deptFilter !== 'unassigned' &&
          r.assignedDepartmentId !== deptFilter
        )
          return false;
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        if (!q) return true;
        return (
          r.trackingNumber.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q) ||
          r.reporterName.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'oldest') {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        if (sortBy === 'priority') {
          return priorityRank[b.priority] - priorityRank[a.priority];
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [reports, search, deptFilter, statusFilter, sortBy]);

  const allSelected =
    filtered.length > 0 && filtered.every((r) => selectedIds.includes(r.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((r) => r.id));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExport = () => {
    exportReportsToCsv(filtered, departments, users, 'campuscare-filtered-reports.csv');
    notify(`Exported ${filtered.length} report(s) to CSV.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#00152f] dark:text-white tracking-tight font-display">
            Reports Management
          </h1>
          <p className="text-sm sm:text-base text-[#43474e] dark:text-slate-400 mt-1">
            Review, filter, assign, and close campus maintenance reports. Solved records remain preserved in history.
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
            Create Ticket
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#74777f] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tracking #, room, or student..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 text-sm text-[#0b1c30] dark:text-slate-100 placeholder:text-[#74777f] focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm text-[#0b1c30] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
            >
              <option value="all">All Departments</option>
              <option value="unassigned">Unassigned Only</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ReportStatus)}
              className="rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm text-[#0b1c30] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Solved">Solved</option>
              <option value="Closed">Closed</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'priority')}
              className="rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm text-[#0b1c30] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
            >
              <option value="newest">Sort: Newest</option>
              <option value="oldest">Sort: Oldest</option>
              <option value="priority">Sort: Highest Priority</option>
            </select>
          </div>
        </div>

        {/* Bulk Actions Toolbar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#00152f] dark:bg-slate-800 text-white px-4 py-2.5">
            <span className="inline-flex items-center gap-2 text-sm font-medium tabular-nums">
              <CheckSquare className="w-4 h-4 text-blue-300" />
              {selectedIds.length} report{selectedIds.length === 1 ? '' : 's'} selected
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBulkAssignOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#00152f] text-xs font-semibold hover:bg-[#eff4ff] transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Assign Department
              </button>
              <button
                type="button"
                onClick={() => {
                  bulkCloseReports(selectedIds);
                  setSelectedIds([]);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                Mark Closed
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Data Table */}
      <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-[#0b1c30] dark:text-slate-100">
              No reports match the current filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDeptFilter('all');
                setStatusFilter('all');
              }}
              className="text-xs font-semibold text-[#0051d5] dark:text-blue-400 hover:underline"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#eff4ff] dark:bg-slate-800/70 border-b border-[#e5eeff] dark:border-slate-800 text-xs font-semibold text-[#43474e] dark:text-slate-300">
                  <th className="w-11 px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all visible reports"
                      className="rounded border-[#74777f] text-[#0051d5] focus:ring-[#0051d5]"
                    />
                  </th>
                  <th className="px-4 py-3">Tracking &amp; Issue</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assigned Team</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5eeff] dark:divide-slate-800 text-sm">
                {filtered.map((report) => {
                  const dept = departments.find(
                    (d) => d.id === report.assignedDepartmentId
                  );
                  const staff = users.find((u) => u.id === report.assignedStaffId);
                  const checked = selectedIds.includes(report.id);

                  return (
                    <tr
                      key={report.id}
                      className={`hover:bg-[#f8f9ff] dark:hover:bg-slate-800/50 transition-colors ${
                        checked ? 'bg-[#eff4ff]/70 dark:bg-blue-950/20' : ''
                      }`}
                    >
                      <td className="px-4 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRow(report.id)}
                          aria-label={`Select ${report.trackingNumber}`}
                          className="rounded border-[#74777f] text-[#0051d5] focus:ring-[#0051d5]"
                        />
                      </td>
                      <td
                        className="px-4 py-3.5 max-w-xs cursor-pointer"
                        onClick={() => navigate('report-details', report.id)}
                      >
                        <p className="font-mono text-xs font-semibold text-[#00152f] dark:text-blue-300 tabular-nums">
                          {report.trackingNumber}
                        </p>
                        <p className="font-medium text-[#0b1c30] dark:text-slate-100 truncate mt-0.5">
                          {report.title}
                        </p>
                        <p className="text-xs text-[#43474e] dark:text-slate-400 truncate">
                          {report.category} · {report.priority} · {report.reporterName}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#43474e] dark:text-slate-300 whitespace-nowrap">
                        {report.location}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusLabel status={report.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                        {staff ? (
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-[#e5eeff] dark:bg-slate-700 text-[#00152f] dark:text-slate-100 text-[10px] font-bold flex items-center justify-center shrink-0">
                              {staff.initials}
                            </span>
                            <div>
                              <p className="font-medium text-[#0b1c30] dark:text-slate-200">
                                {staff.name}
                              </p>
                              <p className="text-[11px] text-[#43474e] dark:text-slate-400">
                                {dept?.shortName}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <span className="text-[#74777f] dark:text-slate-500">
                            {dept ? dept.shortName : 'Unassigned'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#43474e] dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {formatShortDate(report.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSingleAssign(report)}
                            title="Assign Department / Staff"
                            aria-label="Assign Department or Staff"
                            className="p-1.5 rounded-lg text-[#43474e] dark:text-slate-400 hover:bg-[#e5eeff] dark:hover:bg-slate-800 hover:text-[#0051d5] dark:hover:text-blue-400 transition-colors"
                          >
                            <UserPlus className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('report-details', report.id)}
                            title="View Details"
                            aria-label="View Report Details"
                            className="p-1.5 rounded-lg text-[#43474e] dark:text-slate-400 hover:bg-[#e5eeff] dark:hover:bg-slate-800 hover:text-[#00152f] dark:hover:text-white transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="px-5 py-3 border-t border-[#e5eeff] dark:border-slate-800 bg-[#f8f9ff] dark:bg-slate-900/80 text-xs text-[#43474e] dark:text-slate-400 tabular-nums">
          Showing {filtered.length} of {reports.length} campus reports
        </div>
      </div>

      <AssignModal
        open={Boolean(singleAssign)}
        title="Assign Report"
        subtitle={
          singleAssign
            ? `${singleAssign.trackingNumber} · ${singleAssign.title}`
            : undefined
        }
        initialDepartmentId={singleAssign?.assignedDepartmentId}
        initialStaffId={singleAssign?.assignedStaffId}
        onClose={() => setSingleAssign(null)}
        onConfirm={(deptId, staffId) => {
          if (singleAssign) assignReport(singleAssign.id, deptId, staffId);
        }}
      />

      <AssignModal
        open={bulkAssignOpen}
        title={`Assign ${selectedIds.length} Selected Report(s)`}
        subtitle="Route all selected tickets to a single responsible department."
        onClose={() => setBulkAssignOpen(false)}
        onConfirm={(deptId, staffId) => {
          bulkAssignReports(selectedIds, deptId, staffId);
          setSelectedIds([]);
        }}
      />
    </div>
  );
};
