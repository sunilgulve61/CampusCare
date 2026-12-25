import React, { useState } from 'react';
import {
  Plus,
  Building2,
  Users,
  Phone,
  Mail,
  X,
} from 'lucide-react';
import { ApiError, departmentsApi } from '../api/client';
import { useCampusCare } from '../context/CampusCareContext';
import { Department, ReportCategory, UserAccount } from '../types/campuscare';

export const DepartmentManagement: React.FC = () => {
  const {
    departments,
    reports,
    policy,
    updatePolicy,
    addDepartment,
    updateDepartmentLimits,
    notify,
  } = useCampusCare();

  const [filterMode, setFilterMode] = useState<'all' | 'high'>('all');
  const [ceiling, setCeiling] = useState(policy.defaultTicketCeiling);
  const [escalationRule, setEscalationRule] = useState(policy.autoEscalationRule);

  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLead, setNewLead] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newExt, setNewExt] = useState('');
  const [newStaffCount, setNewStaffCount] = useState(6);

  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [editThreshold, setEditThreshold] = useState(10);
  const [editStaffCount, setEditStaffCount] = useState(6);

  const [rosterDept, setRosterDept] = useState<Department | null>(null);
  const [rosterMembers, setRosterMembers] = useState<UserAccount[]>([]);
  const [rosterLoading, setRosterLoading] = useState(false);

  const openRoster = async (dept: Department) => {
    setRosterDept(dept);
    setRosterMembers([]);
    setRosterLoading(true);
    try {
      const res = await departmentsApi.roster(dept.id);
      setRosterMembers(res.items);
    } catch (err) {
      notify(
        err instanceof ApiError ? err.message : 'Failed to load department roster.',
        'warning'
      );
    } finally {
      setRosterLoading(false);
    }
  };

  const totalPersonnel = departments.reduce((sum, d) => sum + d.staffCount, 0);
  const openEscalations = reports.filter(
    (r) => r.priority === 'High' && r.status !== 'Solved' && r.status !== 'Closed'
  ).length;

  const visibleDepartments = departments.filter((dept) => {
    if (filterMode === 'all') return true;
    const active = reports.filter(
      (r) =>
        r.assignedDepartmentId === dept.id &&
        r.status !== 'Solved' &&
        r.status !== 'Closed'
    ).length;
    return active >= 2;
  });

  const handleAddDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newLead.trim()) return;
    try {
      await addDepartment({
        name: newName.trim(),
        shortName: newName.trim().split(' ')[0],
        leadName: newLead.trim(),
        extension: newExt.trim() || '4420',
        dispatchEmail:
          newEmail.trim() || `${newName.trim().toLowerCase().replace(/\s+/g, '-')}@campus.edu`,
        staffCount: Math.max(1, newStaffCount),
        workloadThreshold: ceiling,
        categories: ['Carpentry'] as ReportCategory[],
      });
      setNewName('');
      setNewLead('');
      setNewEmail('');
      setNewExt('');
      setNewStaffCount(6);
      setAddOpen(false);
    } catch (err) {
      notify(
        err instanceof ApiError ? err.message : 'Failed to create department.',
        'warning'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#00152f] dark:text-white tracking-tight font-display">
            Department Management
          </h1>
          <p className="text-sm sm:text-base text-[#43474e] dark:text-slate-400 mt-1">
            Manage responsible campus departments, staff rosters, and workload thresholds.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#00152f] dark:bg-[#0051d5] hover:bg-[#0f2a4a] dark:hover:bg-[#0044b3] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Department
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
            Active Departments
          </p>
          <p className="text-3xl font-bold text-[#00152f] dark:text-white mt-2 tabular-nums font-display">
            {departments.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
            Total Personnel
          </p>
          <p className="text-3xl font-bold text-[#00152f] dark:text-white mt-2 tabular-nums font-display">
            {totalPersonnel}
          </p>
        </div>
        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
            Default Ticket Limit
          </p>
          <p className="text-3xl font-bold text-[#00152f] dark:text-white mt-2 tabular-nums font-display">
            {policy.defaultTicketCeiling}
          </p>
        </div>
        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
            Open High Priority
          </p>
          <p className="text-3xl font-bold text-red-700 dark:text-red-400 mt-2 tabular-nums font-display">
            {openEscalations}
          </p>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
              Campus Teams
            </h2>
            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value as 'all' | 'high')}
              className="rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-[#0b1c30] dark:text-slate-200"
            >
              <option value="all">All Departments</option>
              <option value="high">Higher Workload Only</option>
            </select>
          </div>

          <div className="space-y-4">
            {visibleDepartments.map((dept) => {
              const activeTickets = reports.filter(
                (r) =>
                  r.assignedDepartmentId === dept.id &&
                  r.status !== 'Solved' &&
                  r.status !== 'Closed'
              ).length;
              const isHighLoad = activeTickets >= 2;

              return (
                <div
                  key={dept.id}
                  className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#e5eeff] dark:border-slate-800">
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-lg bg-[#0f2a4a] dark:bg-slate-800 text-white dark:text-blue-300 flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-[#0b1c30] dark:text-white">
                          {dept.name}
                        </h3>
                        <p className="text-xs text-[#43474e] dark:text-slate-400">
                          Lead: {dept.leadName} · Ext. #{dept.extension}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        isHighLoad
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {isHighLoad ? 'Elevated Load' : 'Optimal Load'} · {activeTickets} active
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-xs text-[#43474e] dark:text-slate-400 block">
                        Staff Roster
                      </span>
                      <span className="font-semibold text-[#0b1c30] dark:text-slate-100 tabular-nums">
                        {dept.staffCount} technicians
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-[#43474e] dark:text-slate-400 block">
                        Workload Limit
                      </span>
                      <span className="font-semibold text-[#0b1c30] dark:text-slate-100 tabular-nums">
                        {dept.workloadThreshold} tickets / tech
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-[#43474e] dark:text-slate-400 block">
                        Dispatch Email
                      </span>
                      <span className="font-medium text-[#0051d5] dark:text-blue-400 break-all">
                        {dept.dispatchEmail}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-4 pt-3 border-t border-[#e5eeff] dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => openRoster(dept)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0051d5] dark:text-blue-400 hover:underline"
                    >
                      <Users className="w-3.5 h-3.5" />
                      View Roster
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDept(dept);
                        setEditThreshold(dept.workloadThreshold);
                        setEditStaffCount(dept.staffCount);
                      }}
                      className="text-xs font-semibold text-[#00152f] dark:text-slate-200 hover:underline"
                    >
                      Edit Limits
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Sidebar Panels */}
        <div className="space-y-5">
          <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
              Global Workload Policy
            </h3>
            <p className="text-xs text-[#43474e] dark:text-slate-400 leading-relaxed">
              Configure default assignment thresholds and escalation guidance across all departments.
            </p>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="ceiling-slider" className="font-medium text-[#0b1c30] dark:text-slate-200">
                  Ticket Ceiling per Tech
                </label>
                <span className="font-mono font-bold text-[#0051d5] dark:text-blue-400 tabular-nums">
                  {ceiling}
                </span>
              </div>
              <input
                id="ceiling-slider"
                type="range"
                min={5}
                max={30}
                value={ceiling}
                onChange={(e) => setCeiling(Number(e.target.value))}
                className="w-full accent-[#0051d5]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="escalation-rule" className="block text-sm font-medium text-[#0b1c30] dark:text-slate-200">
                Auto-Escalation Rule
              </label>
              <select
                id="escalation-rule"
                value={escalationRule}
                onChange={(e) => setEscalationRule(e.target.value)}
                className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm text-[#0b1c30] dark:text-slate-100"
              >
                <option>Route to secondary squad after 48h</option>
                <option>Notify supervisor immediately</option>
                <option>Hold in department queue</option>
              </select>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await updatePolicy({
                    defaultTicketCeiling: ceiling,
                    autoEscalationRule: escalationRule,
                  });
                } catch (err) {
                  notify(
                    err instanceof ApiError ? err.message : 'Failed to save policy.',
                    'warning'
                  );
                }
              }}
              className="w-full py-2.5 rounded-lg bg-[#0051d5] hover:bg-[#0044b3] text-white text-sm font-semibold transition-colors"
            >
              Save Global Rules
            </button>
          </div>

          <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
                Emergency Contacts
              </h3>
              <Phone className="w-4 h-4 text-[#43474e] dark:text-slate-400" />
            </div>
            <div className="divide-y divide-[#e5eeff] dark:divide-slate-800 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <span className="font-medium text-[#0b1c30] dark:text-slate-200">Campus Safety HQ</span>
                <span className="font-mono text-xs text-[#0051d5] dark:text-blue-400 tabular-nums">Ext. 9111</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="font-medium text-[#0b1c30] dark:text-slate-200">Hazardous Materials</span>
                <span className="font-mono text-xs text-[#0051d5] dark:text-blue-400 tabular-nums">Ext. 4499</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="font-medium text-[#0b1c30] dark:text-slate-200">Facilities Duty Officer</span>
                <span className="font-mono text-xs text-[#0051d5] dark:text-blue-400 tabular-nums">Ext. 4400</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Department Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl border border-[#d4daf0] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5eeff] dark:border-slate-800">
              <h3 className="text-base font-semibold text-[#00152f] dark:text-white">
                Add New Department
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="p-1 rounded-lg hover:bg-[#eff4ff] dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddDept} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium">Department Name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Grounds & Landscaping"
                  className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-medium">Department Lead *</label>
                <input
                  type="text"
                  required
                  value={newLead}
                  onChange={(e) => setNewLead(e.target.value)}
                  placeholder="e.g., Jordan Patel"
                  className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium">Extension</label>
                  <input
                    type="text"
                    value={newExt}
                    onChange={(e) => setNewExt(e.target.value)}
                    placeholder="4420"
                    className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium">Staff Count</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={newStaffCount}
                    onChange={(e) => setNewStaffCount(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-medium">Dispatch Email</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="grounds@campus.edu"
                  className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#c4c6cf] dark:border-slate-700 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0051d5] text-white text-sm font-medium hover:bg-[#0044b3]"
                >
                  Create Department
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Limits Modal */}
      {editingDept && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-xl border border-[#d4daf0] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5eeff] dark:border-slate-800">
              <h3 className="text-base font-semibold">Edit Limits · {editingDept.shortName}</h3>
              <button type="button" onClick={() => setEditingDept(null)} className="p-1 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium">Tickets per Technician</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={editThreshold}
                  onChange={(e) => setEditThreshold(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-medium">Assigned Staff Count</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={editStaffCount}
                  onChange={(e) => setEditStaffCount(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingDept(null)}
                  className="px-4 py-2 rounded-lg border border-[#c4c6cf] dark:border-slate-700 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await updateDepartmentLimits(editingDept.id, editThreshold, editStaffCount);
                      setEditingDept(null);
                    } catch (err) {
                      notify(
                        err instanceof ApiError ? err.message : 'Failed to update department limits.',
                        'warning'
                      );
                    }
                  }}
                  className="px-4 py-2 rounded-lg bg-[#0051d5] text-white text-sm font-medium hover:bg-[#0044b3]"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Roster Modal */}
      {rosterDept && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl border border-[#d4daf0] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5eeff] dark:border-slate-800">
              <h3 className="text-base font-semibold">{rosterDept.name} Roster</h3>
              <button type="button" onClick={() => setRosterDept(null)} className="p-1 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              {rosterLoading && (
                <p className="text-sm text-[#43474e] dark:text-slate-400 text-center py-4">
                  Loading roster…
                </p>
              )}
              {!rosterLoading &&
                rosterMembers.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#f8f9ff] dark:bg-slate-800 border border-[#e5eeff] dark:border-slate-700"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-[#00152f] dark:bg-[#0051d5] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {member.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{member.name}</p>
                        <p className="text-xs text-[#43474e] dark:text-slate-400 truncate">
                          {member.title}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-[#43474e] dark:text-slate-400 shrink-0">
                      <Mail className="w-3.5 h-3.5" />
                      Ext. {member.extension}
                    </span>
                  </div>
                ))}
              {!rosterLoading && rosterMembers.length === 0 && (
                <p className="text-sm text-[#43474e] dark:text-slate-400 text-center py-4">
                  Department lead: {rosterDept.leadName} ({rosterDept.dispatchEmail})
                </p>
              )}
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setRosterDept(null)}
                  className="px-4 py-2 rounded-lg border border-[#c4c6cf] dark:border-slate-700 text-sm font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
