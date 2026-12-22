import React, { useEffect, useState } from 'react';
import { X, UserCheck } from 'lucide-react';
import { useCampusCare } from '../context/CampusCareContext';

interface AssignModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  initialDepartmentId?: string;
  initialStaffId?: string;
  onClose: () => void;
  onConfirm: (departmentId: string, staffId?: string) => void;
}

export const AssignModal: React.FC<AssignModalProps> = ({
  open,
  title,
  subtitle,
  initialDepartmentId,
  initialStaffId,
  onClose,
  onConfirm,
}) => {
  const { departments, users, reports } = useCampusCare();
  const [departmentId, setDepartmentId] = useState(
    initialDepartmentId ?? departments[0]?.id ?? ''
  );
  const [staffId, setStaffId] = useState(initialStaffId ?? '');

  useEffect(() => {
    if (open) {
      const nextDept = initialDepartmentId ?? departments[0]?.id ?? '';
      setDepartmentId(nextDept);
      const deptStaff = users.filter(
        (u) => u.role === 'staff' && u.departmentId === nextDept
      );
      if (initialStaffId && deptStaff.some((s) => s.id === initialStaffId)) {
        setStaffId(initialStaffId);
      } else {
        setStaffId(deptStaff[0]?.id ?? '');
      }
    }
  }, [open, initialDepartmentId, initialStaffId, departments, users]);

  if (!open) return null;

  const staffOptions = users.filter(
    (u) => u.role === 'staff' && u.departmentId === departmentId
  );

  const handleDeptChange = (nextId: string) => {
    setDepartmentId(nextId);
    const matching = users.find((u) => u.role === 'staff' && u.departmentId === nextId);
    setStaffId(matching?.id ?? '');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!departmentId) return;
    onConfirm(departmentId, staffId || undefined);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#d4daf0] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl">
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#e5eeff] dark:border-slate-800">
          <div>
            <h3
              id="assign-modal-title"
              className="text-base font-semibold text-[#00152f] dark:text-slate-100"
            >
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-[#43474e] dark:text-slate-400 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-[#43474e] dark:text-slate-400 hover:bg-[#eff4ff] dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="assign-dept"
              className="block text-sm font-medium text-[#0b1c30] dark:text-slate-200"
            >
              Responsible Department
            </label>
            <select
              id="assign-dept"
              value={departmentId}
              onChange={(e) => handleDeptChange(e.target.value)}
              className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm text-[#0b1c30] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
            >
              {departments.map((dept) => {
                const activeCount = reports.filter(
                  (r) =>
                    r.assignedDepartmentId === dept.id &&
                    r.status !== 'Solved' &&
                    r.status !== 'Closed'
                ).length;
                return (
                  <option key={dept.id} value={dept.id}>
                    {dept.name} ({activeCount} active)
                  </option>
                );
              })}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="assign-staff"
              className="block text-sm font-medium text-[#0b1c30] dark:text-slate-200"
            >
              Staff Member
            </label>
            <select
              id="assign-staff"
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
              className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm text-[#0b1c30] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
            >
              {staffOptions.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} — {member.title}
                </option>
              ))}
              {staffOptions.length === 0 && (
                <option value="">Assign to department queue</option>
              )}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#c4c6cf] dark:border-slate-700 text-sm font-medium text-[#43474e] dark:text-slate-300 hover:bg-[#eff4ff] dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0051d5] hover:bg-[#0044b3] text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              <UserCheck className="w-4 h-4" />
              Confirm Assignment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
