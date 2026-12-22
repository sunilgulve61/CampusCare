import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  UploadCloud,
  X,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { useCampusCare } from '../context/CampusCareContext';
import {
  CampusPhoto,
  ReportCategory,
  ReportPriority,
} from '../types/campuscare';
import { readFileAsDataUrl } from '../utils/formatters';

const CATEGORIES: ReportCategory[] = [
  'Electrical',
  'Plumbing',
  'HVAC',
  'Carpentry',
  'IT & Network',
  'Sanitation',
  'Security & Safety',
  'Furniture',
];

const ZONES = [
  'Science Quad',
  'Central Library',
  'Student Union',
  'Engineering Wing',
  'Residential Quad',
  'Main Quad',
];

export const NewProblemForm: React.FC = () => {
  const { createReport, navigate } = useCampusCare();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [category, setCategory] = useState<ReportCategory | ''>('');
  const [priority, setPriority] = useState<ReportPriority>('Medium');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [buildingZone, setBuildingZone] = useState(ZONES[0]);
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<CampusPhoto[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const [submittedTracking, setSubmittedTracking] = useState<{
    id: string;
    trackingNumber: string;
  } | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError('');
    const next: CampusPhoto[] = [];
    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith('image/')) {
        setError('Please upload image files only (PNG, JPG, WebP).');
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError('Images must be smaller than 5 MB for local storage preview.');
        continue;
      }
      const dataUrl = await readFileAsDataUrl(file);
      next.push({
        id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        dataUrl,
        uploadedAt: new Date().toISOString(),
        stage: 'report',
      });
    }
    setPhotos((prev) => [...prev, ...next].slice(0, 4));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!category) {
      setError('Please choose an issue category.');
      return;
    }
    if (!title.trim() || !location.trim() || !description.trim()) {
      setError('Please complete all required fields.');
      return;
    }
    const created = createReport({
      category,
      priority,
      title,
      location,
      buildingZone,
      description,
      photos,
    });
    setSubmittedTracking({
      id: created.id,
      trackingNumber: created.trackingNumber,
    });
  };

  if (submittedTracking) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-[#00152f] dark:text-white font-display">
              Problem Report Submitted
            </h1>
            <p className="text-sm text-[#43474e] dark:text-slate-400">
              Your issue has been logged with status <strong className="text-[#00152f] dark:text-white">Pending</strong> and is waiting for admin review.
            </p>
          </div>

          <div className="rounded-lg bg-[#eff4ff] dark:bg-slate-800 border border-[#dce3f4] dark:border-slate-700 py-4 px-6 inline-block">
            <p className="text-xs text-[#43474e] dark:text-slate-400">Your Tracking Number</p>
            <p className="text-2xl font-mono font-bold text-[#00152f] dark:text-blue-300 mt-1 tabular-nums">
              {submittedTracking.trackingNumber}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('report-details', submittedTracking.id)}
              className="px-5 py-2.5 rounded-lg bg-[#0051d5] hover:bg-[#0044b3] text-white text-sm font-semibold transition-colors"
            >
              Track This Report
            </button>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="px-5 py-2.5 rounded-lg border border-[#c4c6cf] dark:border-slate-700 text-sm font-medium text-[#0b1c30] dark:text-slate-200 hover:bg-[#eff4ff] dark:hover:bg-slate-800 transition-colors"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0051d5] dark:text-blue-400 hover:underline mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#00152f] dark:text-white tracking-tight font-display">
          Report a Maintenance Problem
        </h1>
        <p className="text-sm sm:text-base text-[#43474e] dark:text-slate-400 mt-1">
          Share clear details so the right campus department can fix it quickly.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6"
      >
        {error && (
          <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label
              htmlFor="issue-category"
              className="block text-sm font-medium text-[#0b1c30] dark:text-slate-200"
            >
              Problem Category *
            </label>
            <select
              id="issue-category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value as ReportCategory)}
              className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#0b1c30] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
            >
              <option value="">Select a category...</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="issue-priority"
              className="block text-sm font-medium text-[#0b1c30] dark:text-slate-200"
            >
              Urgency Level *
            </label>
            <select
              id="issue-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as ReportPriority)}
              className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#0b1c30] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
            >
              <option value="Low">Low — Minor inconvenience</option>
              <option value="Medium">Medium — Needs attention soon</option>
              <option value="High">High — Safety hazard or class disrupted</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="issue-title"
            className="block text-sm font-medium text-[#0b1c30] dark:text-slate-200"
          >
            Short Title *
          </label>
          <input
            id="issue-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Broken ceiling fan in Room 204"
            className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#0b1c30] dark:text-slate-100 placeholder:text-[#74777f] focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label
              htmlFor="issue-location"
              className="block text-sm font-medium text-[#0b1c30] dark:text-slate-200"
            >
              Building &amp; Room Location *
            </label>
            <input
              id="issue-location"
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Science Hall, Room 304"
              className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#0b1c30] dark:text-slate-100 placeholder:text-[#74777f] focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="issue-zone"
              className="block text-sm font-medium text-[#0b1c30] dark:text-slate-200"
            >
              Campus Zone *
            </label>
            <select
              id="issue-zone"
              value={buildingZone}
              onChange={(e) => setBuildingZone(e.target.value)}
              className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#0b1c30] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
            >
              {ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="issue-desc"
            className="block text-sm font-medium text-[#0b1c30] dark:text-slate-200"
          >
            Detailed Description *
          </label>
          <textarea
            id="issue-desc"
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what is broken, when it started, and any timing details for entering the room..."
            className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#0b1c30] dark:text-slate-100 placeholder:text-[#74777f] focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
          />
        </div>

        {/* Optional Photo Upload */}
        <div className="space-y-2">
          <span className="block text-sm font-medium text-[#0b1c30] dark:text-slate-200">
            Optional Photo Attachment
          </span>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              void handleFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-[#0051d5] bg-[#e5eeff] dark:bg-blue-950/30'
                : 'border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800/40 hover:bg-[#eff4ff] dark:hover:bg-slate-800'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => void handleFiles(e.target.files)}
            />
            <UploadCloud className="w-8 h-8 text-[#74777f] mx-auto mb-2" />
            <p className="text-sm text-[#0b1c30] dark:text-slate-200">
              Drag and drop photos here, or{' '}
              <span className="text-[#0051d5] dark:text-blue-400 font-semibold">
                browse files
              </span>
            </p>
            <p className="text-xs text-[#43474e] dark:text-slate-400 mt-1">
              Supports PNG, JPG, WebP up to 5 MB (max 4 photos)
            </p>
          </div>

          {photos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative group rounded-lg overflow-hidden border border-[#d4daf0] dark:border-slate-700 aspect-4/3 bg-[#eff4ff] dark:bg-slate-800"
                >
                  <img
                    src={photo.dataUrl}
                    alt={photo.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
                    }}
                    aria-label={`Remove ${photo.name}`}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-[#e5eeff] dark:border-slate-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="px-4 py-2.5 rounded-lg border border-[#c4c6cf] dark:border-slate-700 text-sm font-medium text-[#43474e] dark:text-slate-300 hover:bg-[#eff4ff] dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#00152f] dark:bg-[#0051d5] hover:bg-[#0f2a4a] dark:hover:bg-[#0044b3] text-white text-sm font-semibold transition-colors"
          >
            <Send className="w-4 h-4" />
            Submit Problem Report
          </button>
        </div>
      </form>
    </div>
  );
};
