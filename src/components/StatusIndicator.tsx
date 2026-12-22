import React from 'react';
import {
  CheckCircle2,
  Clock,
  Lock,
  RefreshCw,
  UserCheck,
  AlertTriangle,
  Flag,
} from 'lucide-react';
import { ReportPriority, ReportStatus } from '../types/campuscare';

export const StatusLabel: React.FC<{ status: ReportStatus }> = ({ status }) => {
  switch (status) {
    case 'Pending':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          Pending
        </span>
      );
    case 'Assigned':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0044b3] dark:text-blue-300 whitespace-nowrap">
          <UserCheck className="w-3.5 h-3.5 text-[#0051d5] dark:text-blue-400 shrink-0" />
          Assigned
        </span>
      );
    case 'In Progress':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-800 dark:text-indigo-300 whitespace-nowrap">
          <RefreshCw className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          In Progress
        </span>
      );
    case 'Solved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          Solved
        </span>
      );
    case 'Closed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap">
          <Lock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
          Closed
        </span>
      );
  }
};

export const PriorityLabel: React.FC<{ priority: ReportPriority }> = ({ priority }) => {
  if (priority === 'High') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 dark:text-red-400 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        High Priority
      </span>
    );
  }
  if (priority === 'Medium') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300 whitespace-nowrap">
        <Flag className="w-3.5 h-3.5 shrink-0" />
        Medium
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
      <Flag className="w-3.5 h-3.5 shrink-0" />
      Low
    </span>
  );
};
