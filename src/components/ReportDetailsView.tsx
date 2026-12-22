import React, { useState } from 'react';
import {
  ArrowLeft,
  Printer,
  Edit3,
  Mail,
  Phone,
  Image as ImageIcon,
  Send,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import { useCampusCare } from '../context/CampusCareContext';
import { CampusMapCard } from './CampusMapCard';
import { PriorityLabel, StatusLabel } from './StatusIndicator';
import { AssignModal } from './AssignModal';
import { formatDateTime, formatShortDate } from '../utils/formatters';

export const ReportDetailsView: React.FC = () => {
  const {
    currentUser,
    reports,
    selectedReportId,
    departments,
    users,
    assignReport,
    updateReportStatus,
    addReportComment,
    navigate,
  } = useCampusCare();

  const [commentText, setCommentText] = useState('');
  const [reassignOpen, setReassignOpen] = useState(false);

  const report = reports.find((r) => r.id === selectedReportId) ?? reports[0];

  if (!report) {
    return (
      <div className="p-10 text-center">
        <p className="text-sm text-[#43474e]">Report not found.</p>
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="mt-3 text-sm font-semibold text-[#0051d5] hover:underline"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const department = departments.find((d) => d.id === report.assignedDepartmentId);
  const staffMember = users.find((u) => u.id === report.assignedStaffId);

  const isAdmin = currentUser?.role === 'admin';
  const isStaff = currentUser?.role === 'staff';
  const canUpdateStatus =
    isAdmin || (isStaff && report.assignedStaffId === currentUser?.id);

  const backTarget =
    currentUser?.role === 'admin'
      ? 'admin-reports'
      : currentUser?.role === 'student'
        ? 'my-reports'
        : 'dashboard';

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addReportComment(report.id, commentText.trim());
    setCommentText('');
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => navigate(backTarget)}
            aria-label="Go back"
            className="mt-1 p-2 rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#eff4ff] dark:hover:bg-slate-800 transition-colors no-print"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="text-xs text-[#43474e] dark:text-slate-400">
              {department?.name ?? 'Unassigned'} · Submitted {formatShortDate(report.createdAt)}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#00152f] dark:text-white tracking-tight font-mono tabular-nums mt-0.5">
              {report.trackingNumber}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#eff4ff] dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Print Report
          </button>

          {canUpdateStatus && (
            <button
              type="button"
              onClick={() => navigate('staff-task-update', report.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00152f] dark:bg-[#0051d5] hover:bg-[#0f2a4a] dark:hover:bg-[#0044b3] text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-4 h-4" />
              Update Progress
            </button>
          )}

          {isAdmin && report.status === 'Solved' && (
            <button
              type="button"
              onClick={() =>
                updateReportStatus(
                  report.id,
                  'Closed',
                  'Checked by administrator and officially closed.',
                  100
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Lock className="w-4 h-4" />
              Close Report
            </button>
          )}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Summary Card */}
          <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-2">
                <h2 className="text-xl font-semibold text-[#0b1c30] dark:text-white font-display">
                  {report.title}
                </h2>
                <p className="text-sm text-[#43474e] dark:text-slate-300 leading-relaxed max-w-2xl">
                  {report.description}
                </p>
              </div>
              <div className="shrink-0">
                <StatusLabel status={report.status} />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-[#e5eeff] dark:border-slate-800 text-sm">
              <div>
                <span className="text-xs text-[#43474e] dark:text-slate-400 block">Location</span>
                <span className="font-semibold text-[#0b1c30] dark:text-slate-100">
                  {report.location}
                </span>
              </div>
              <div>
                <span className="text-xs text-[#43474e] dark:text-slate-400 block">Category</span>
                <span className="font-semibold text-[#0b1c30] dark:text-slate-100">
                  {report.category}
                </span>
              </div>
              <div>
                <span className="text-xs text-[#43474e] dark:text-slate-400 block">Priority</span>
                <div className="mt-0.5">
                  <PriorityLabel priority={report.priority} />
                </div>
              </div>
              <div>
                <span className="text-xs text-[#43474e] dark:text-slate-400 block">Reported By</span>
                <span className="font-semibold text-[#0b1c30] dark:text-slate-100">
                  {report.reporterName}
                </span>
              </div>
            </div>
          </section>

          {/* Photos & Location Map */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-[#0b1c30] dark:text-slate-100">
                  Attached Photos
                </h4>
                <span className="text-xs text-[#43474e] dark:text-slate-400 tabular-nums">
                  {report.photos.length} file{report.photos.length === 1 ? '' : 's'}
                </span>
              </div>

              {report.photos.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 h-48 overflow-y-auto">
                  {report.photos.map((photo) => (
                    <div
                      key={photo.id}
                      className="rounded-lg overflow-hidden border border-[#dce3f4] dark:border-slate-700 bg-[#eff4ff] dark:bg-slate-800 h-full"
                    >
                      <img
                        src={photo.dataUrl}
                        alt={photo.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-48 rounded-lg border border-dashed border-[#d4daf0] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-950 flex flex-col items-center justify-center text-center p-4 gap-2">
                  <ImageIcon className="w-6 h-6 text-[#94a3b8]" />
                  <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
                    No photos attached yet
                  </p>
                  <p className="text-[11px] text-[#74777f]">
                    Optional photos can be added during submission or staff updates.
                  </p>
                </div>
              )}
            </section>

            <CampusMapCard zone={report.buildingZone} location={report.location} />
          </div>

          {/* Activity & Comments Thread */}
          <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <h3 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
              Activity &amp; Update Thread
            </h3>

            {report.comments.length === 0 ? (
              <p className="text-xs text-[#43474e] dark:text-slate-400">
                No comments posted yet. Add a note below for updates or room access details.
              </p>
            ) : (
              <div className="divide-y divide-[#e5eeff] dark:divide-slate-800">
                {report.comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3.5 py-4 first:pt-0">
                    <span className="w-9 h-9 rounded-full bg-[#0f2a4a] dark:bg-[#0051d5] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {comment.authorInitials}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#0b1c30] dark:text-slate-100">
                          {comment.authorName}{' '}
                          <span className="text-xs font-normal text-[#43474e] dark:text-slate-400 capitalize">
                            ({comment.authorRole})
                          </span>
                        </p>
                        <span className="text-xs text-[#43474e] dark:text-slate-400 tabular-nums">
                          {formatDateTime(comment.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm text-[#43474e] dark:text-slate-300 mt-1 leading-relaxed">
                        {comment.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handlePostComment}
              className="pt-4 border-t border-[#e5eeff] dark:border-slate-800 space-y-3 no-print"
            >
              <label
                htmlFor="report-comment-input"
                className="block text-sm font-medium text-[#0b1c30] dark:text-slate-200"
              >
                Add an update or reply
              </label>
              <textarea
                id="report-comment-input"
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Type your message here..."
                className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 p-3 text-sm text-[#0b1c30] dark:text-slate-100 placeholder:text-[#74777f] focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00152f] dark:bg-[#0051d5] hover:bg-[#0f2a4a] dark:hover:bg-[#0044b3] text-white text-sm font-medium transition-colors"
                >
                  <Send className="w-4 h-4" />
                  Post Update
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Assigned Staff */}
          <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
              Assigned Team
            </h3>
            {staffMember ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-[#eff4ff] dark:bg-slate-800 border border-[#dce3f4] dark:border-slate-700">
                  <span className="w-11 h-11 rounded-full bg-[#0051d5] text-white text-sm font-bold flex items-center justify-center shrink-0">
                    {staffMember.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0b1c30] dark:text-white truncate">
                      {staffMember.name}
                    </p>
                    <p className="text-xs text-[#43474e] dark:text-slate-400 truncate">
                      {staffMember.title}
                    </p>
                    <p className="text-xs font-medium text-[#0051d5] dark:text-blue-400 truncate">
                      {department?.name}
                    </p>
                  </div>
                </div>
                <div className="space-y-1.5 text-xs text-[#43474e] dark:text-slate-300">
                  <p className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-[#74777f]" />
                    {staffMember.email}
                  </p>
                  {staffMember.extension && (
                    <p className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-[#74777f]" />
                      Ext. {staffMember.extension}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#43474e] dark:text-slate-400">
                This report is currently waiting for department assignment by an administrator.
              </p>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => setReassignOpen(true)}
                className="w-full py-2 px-4 rounded-lg border border-[#c4c6cf] dark:border-slate-700 text-sm font-medium hover:bg-[#eff4ff] dark:hover:bg-slate-800 transition-colors no-print"
              >
                {staffMember ? 'Reassign Staff Member' : 'Assign Department & Staff'}
              </button>
            )}

            {isStaff &&
              report.assignedStaffId === currentUser?.id &&
              report.status !== 'Solved' &&
              report.status !== 'Closed' && (
                <button
                  type="button"
                  onClick={() =>
                    updateReportStatus(
                      report.id,
                      'Solved',
                      'Work completed and verified by assigned technician.',
                      100
                    )
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors no-print"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Mark Report Solved
                </button>
              )}
          </section>

          {/* Status Timeline */}
          <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
              Status Timeline
            </h3>
            <div className="relative pl-5 space-y-5 before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-px before:bg-[#d4daf0] dark:before:bg-slate-700">
              {[...report.history].reverse().map((entry, idx) => (
                <div key={entry.id} className="relative">
                  <span
                    className={`absolute -left-5 top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-white dark:ring-slate-900 ${
                      idx === 0 ? 'bg-[#0051d5]' : 'bg-[#94a3b8]'
                    }`}
                  />
                  <p className="text-[11px] text-[#43474e] dark:text-slate-400 tabular-nums">
                    {formatDateTime(entry.timestamp)}
                  </p>
                  <p className="text-sm font-semibold text-[#0b1c30] dark:text-slate-100">
                    {entry.status}
                  </p>
                  <p className="text-xs text-[#43474e] dark:text-slate-400 mt-0.5 leading-relaxed">
                    {entry.note}
                  </p>
                  <p className="text-[11px] text-[#74777f] mt-0.5 capitalize">
                    By {entry.actorName} ({entry.actorRole})
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <AssignModal
        open={reassignOpen}
        title={staffMember ? 'Reassign Report' : 'Assign Report'}
        subtitle={`${report.trackingNumber} · ${report.title}`}
        initialDepartmentId={report.assignedDepartmentId}
        initialStaffId={report.assignedStaffId}
        onClose={() => setReassignOpen(false)}
        onConfirm={(deptId, staffId) => assignReport(report.id, deptId, staffId)}
      />
    </div>
  );
};
