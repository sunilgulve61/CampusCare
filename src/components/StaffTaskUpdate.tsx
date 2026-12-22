import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  UploadCloud,
  X,
  MapPin,
  Printer,
  History,
} from 'lucide-react';
import { useCampusCare } from '../context/CampusCareContext';
import { ReportStatus } from '../types/campuscare';
import { PriorityLabel, StatusLabel } from './StatusIndicator';
import { formatDateTime, formatShortDate, readFileAsDataUrl } from '../utils/formatters';

export const StaffTaskUpdate: React.FC = () => {
  const {
    reports,
    selectedReportId,
    users,
    departments,
    updateReportStatus,
    addReportComment,
    addReportPhoto,
    removeReportPhoto,
    navigate,
    notify,
  } = useCampusCare();

  const report = reports.find((r) => r.id === selectedReportId) ?? reports[0];
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [nextStatus, setNextStatus] = useState<ReportStatus>(
    report?.status === 'Solved' ? 'Solved' : 'In Progress'
  );
  const [progress, setProgress] = useState<number>(report?.progress ?? 50);
  const [workNote, setWorkNote] = useState('');
  const [notifyCoordinator, setNotifyCoordinator] = useState(true);

  useEffect(() => {
    if (report) {
      setNextStatus(report.status === 'Solved' ? 'Solved' : 'In Progress');
      setProgress(report.progress);
    }
  }, [report?.id]);

  if (!report) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm text-[#43474e]">No task selected.</p>
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="mt-3 text-sm font-semibold text-[#0051d5] hover:underline"
        >
          Return to Workspace
        </button>
      </div>
    );
  }

  const assignedStaff = users.find((u) => u.id === report.assignedStaffId);
  const assignedDept = departments.find((d) => d.id === report.assignedDepartmentId);

  const handlePhotoUpload = async (fileList: FileList | null) => {
    if (!fileList) return;
    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith('image/')) continue;
      if (file.size > 5 * 1024 * 1024) {
        notify('Please choose an image smaller than 5 MB.', 'warning');
        continue;
      }
      const dataUrl = await readFileAsDataUrl(file);
      addReportPhoto(report.id, {
        id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: file.name,
        dataUrl,
        uploadedAt: new Date().toISOString(),
        stage: 'completion',
      });
    }
  };

  const handleAppendNote = () => {
    if (!workNote.trim()) return;
    addReportComment(report.id, workNote.trim());
    setWorkNote('');
  };

  const handleSaveAll = () => {
    const finalProgress = nextStatus === 'Solved' ? 100 : progress;
    const summaryNote =
      workNote.trim() ||
      `Progress updated to ${finalProgress}%${notifyCoordinator ? ' (department coordinator notified)' : ''}.`;
    updateReportStatus(report.id, nextStatus, summaryNote, finalProgress);
    setWorkNote('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0051d5] dark:text-blue-400 hover:underline no-print"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Assigned Queue
        </button>

        <div className="flex items-center gap-3 text-xs">
          <span className="font-mono font-semibold text-[#00152f] dark:text-blue-300 tabular-nums">
            {report.trackingNumber}
          </span>
          <span className="text-[#c4c6cf]">·</span>
          <StatusLabel status={report.status} />
        </div>
      </div>

      {/* Overview Header Card */}
      <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#43474e] dark:text-slate-400">
            {assignedDept?.name ?? 'Maintenance'} · {report.category}
          </p>
          <h1 className="text-2xl font-bold text-[#00152f] dark:text-white font-display">
            {report.title}
          </h1>
          <p className="text-sm text-[#43474e] dark:text-slate-400 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 shrink-0" />
            {report.location}
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#c4c6cf] dark:border-slate-700 text-sm font-medium hover:bg-[#eff4ff] dark:hover:bg-slate-800 transition-colors shrink-0 no-print"
        >
          <Printer className="w-4 h-4" />
          Print Work Order
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Status & Progress */}
          <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
              Update Status &amp; Progress
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setNextStatus('In Progress');
                  if (progress === 100) setProgress(65);
                }}
                className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-semibold transition-colors ${
                  nextStatus === 'In Progress'
                    ? 'border-[#0051d5] bg-[#eff4ff] dark:bg-blue-950/40 text-[#0044b3] dark:text-blue-300'
                    : 'border-[#d4daf0] dark:border-slate-700 text-[#43474e] dark:text-slate-400 hover:bg-[#f8f9ff] dark:hover:bg-slate-800'
                }`}
              >
                <RefreshCw className="w-4 h-4" />
                In Progress
              </button>
              <button
                type="button"
                onClick={() => {
                  setNextStatus('Solved');
                  setProgress(100);
                }}
                className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-semibold transition-colors ${
                  nextStatus === 'Solved'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                    : 'border-[#d4daf0] dark:border-slate-700 text-[#43474e] dark:text-slate-400 hover:bg-[#f8f9ff] dark:hover:bg-slate-800'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                Solved
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="progress-slider" className="font-medium text-[#0b1c30] dark:text-slate-200">
                  Progress Percentage
                </label>
                <span className="font-mono font-bold text-[#0051d5] dark:text-blue-400 tabular-nums">
                  {nextStatus === 'Solved' ? 100 : progress}%
                </span>
              </div>
              <input
                id="progress-slider"
                type="range"
                min={0}
                max={100}
                value={nextStatus === 'Solved' ? 100 : progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                className="w-full accent-[#0051d5]"
              />
              <div className="flex justify-between text-xs text-[#43474e] dark:text-slate-400">
                <span>0% Assigned</span>
                <span>50% Diagnosing</span>
                <span>100% Complete</span>
              </div>
            </div>
          </section>

          {/* Work Notes */}
          <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
              Work Notes
            </h2>
            <textarea
              rows={4}
              value={workNote}
              onChange={(e) => setWorkNote(e.target.value)}
              placeholder="Describe diagnostic findings, replacement parts used, or repair verification..."
              className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 p-3.5 text-sm text-[#0b1c30] dark:text-slate-100 placeholder:text-[#74777f] focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-[#43474e] dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyCoordinator}
                  onChange={(e) => setNotifyCoordinator(e.target.checked)}
                  className="rounded border-[#c4c6cf] text-[#0051d5]"
                />
                Notify department coordinator
              </label>
              <button
                type="button"
                onClick={handleAppendNote}
                className="px-4 py-2 rounded-lg border border-[#c4c6cf] dark:border-slate-700 text-xs font-semibold hover:bg-[#eff4ff] dark:hover:bg-slate-800 transition-colors"
              >
                Post Comment Only
              </button>
            </div>
          </section>

          {/* Completion Photos */}
          <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
              Completion Photos
            </h2>
            <div
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className="rounded-xl border-2 border-dashed border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800/40 hover:bg-[#eff4ff] dark:hover:bg-slate-800 p-7 text-center cursor-pointer transition-colors"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => void handlePhotoUpload(e.target.files)}
              />
              <UploadCloud className="w-7 h-7 text-[#74777f] mx-auto mb-2" />
              <p className="text-sm text-[#0b1c30] dark:text-slate-200">
                Upload repair proof photo, or{' '}
                <span className="text-[#0051d5] dark:text-blue-400 font-semibold">browse</span>
              </p>
              <p className="text-xs text-[#43474e] dark:text-slate-400 mt-1">
                PNG, JPG, WebP up to 5 MB
              </p>
            </div>

            {report.photos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {report.photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="relative group rounded-lg overflow-hidden border border-[#d4daf0] dark:border-slate-700 aspect-video bg-[#eff4ff] dark:bg-slate-800"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeReportPhoto(report.id, photo.id)}
                      aria-label={`Remove ${photo.name}`}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
              Task Details
            </h3>
            <dl className="divide-y divide-[#e5eeff] dark:divide-slate-800 text-sm">
              <div className="py-2.5 flex justify-between gap-2">
                <dt className="text-[#43474e] dark:text-slate-400">Assigned Staff</dt>
                <dd className="font-semibold text-right">{assignedStaff?.name ?? 'Department Queue'}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-2 items-center">
                <dt className="text-[#43474e] dark:text-slate-400">Priority</dt>
                <dd><PriorityLabel priority={report.priority} /></dd>
              </div>
              <div className="py-2.5 flex justify-between gap-2">
                <dt className="text-[#43474e] dark:text-slate-400">Reported On</dt>
                <dd className="tabular-nums">{formatShortDate(report.createdAt)}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-2">
                <dt className="text-[#43474e] dark:text-slate-400">Reporter</dt>
                <dd className="text-right">{report.reporterName}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={handleSaveAll}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0051d5] hover:bg-[#0044b3] text-white text-sm font-semibold transition-colors"
            >
              Save All Changes
            </button>
            <button
              type="button"
              onClick={() => navigate('report-details', report.id)}
              className="w-full py-2 px-4 rounded-lg border border-[#c4c6cf] dark:border-slate-700 text-xs font-medium hover:bg-[#eff4ff] dark:hover:bg-slate-800 transition-colors"
            >
              View Full Report Details
            </button>
          </section>

          <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="text-base font-semibold text-[#00152f] dark:text-white font-display flex items-center gap-2">
              <History className="w-4 h-4 text-[#0051d5]" />
              Audit Timeline
            </h3>
            <div className="relative pl-5 space-y-4 before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-px before:bg-[#d4daf0] dark:before:bg-slate-700">
              {[...report.history].reverse().map((entry, index) => (
                <div key={entry.id} className="relative">
                  <span
                    className={`absolute -left-5 top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-white dark:ring-slate-900 ${
                      index === 0 ? 'bg-[#0051d5]' : 'bg-[#94a3b8]'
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
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
