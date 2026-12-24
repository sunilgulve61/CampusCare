import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ApiError } from '../api/client';
import { useCampusCare } from '../context/CampusCareContext';

export const UserSettings: React.FC = () => {
  const {
    currentUser,
    darkMode,
    toggleDarkMode,
    notifications,
    updateProfile,
    changePassword,
    updateNotifications,
    resetDemoData,
  } = useCampusCare();

  const [name, setName] = useState(currentUser?.name ?? '');
  const [departmentLabel, setDepartmentLabel] = useState(
    currentUser?.departmentLabel ?? ''
  );
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  if (!currentUser) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    if (!name.trim()) {
      setProfileError('Full name is required.');
      return;
    }
    setProfileSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        departmentLabel: departmentLabel.trim(),
        phone: phone.trim(),
      });
    } catch (err) {
      setProfileError(
        err instanceof ApiError ? err.message : 'Failed to update profile.'
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (!currentPassword || !newPassword) {
      setPwError('Please fill out all password fields.');
      return;
    }
    if (newPassword.length < 8) {
      setPwError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }
    setPwSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(
        err instanceof ApiError ? err.message : 'Failed to update password.'
      );
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#00152f] dark:text-white tracking-tight font-display">
          Account Preferences
        </h1>
        <p className="text-sm sm:text-base text-[#43474e] dark:text-slate-400 mt-1">
          Manage your profile details, appearance theme, and notification preferences.
        </p>
      </div>

      {/* Profile Details */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#e5eeff] dark:border-slate-800">
          <h2 className="text-lg font-semibold text-[#00152f] dark:text-white font-display">
            Profile Details
          </h2>
          <span className="text-xs font-semibold text-[#0051d5] dark:text-blue-400 capitalize">
            {currentUser.role} Account
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="flex flex-col items-center gap-2">
            <div className="w-20 h-20 rounded-full bg-[#00152f] dark:bg-[#0051d5] text-white text-2xl font-bold flex items-center justify-center">
              {currentUser.initials}
            </div>
            <p className="text-xs text-[#43474e] dark:text-slate-400 text-center">
              {currentUser.title}
            </p>
          </div>

          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="prof-name" className="block text-xs font-medium text-[#43474e] dark:text-slate-400">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm text-[#0b1c30] dark:text-slate-100"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="prof-email" className="block text-xs font-medium text-[#43474e] dark:text-slate-400">
                Campus Email
              </label>
              <input
                id="prof-email"
                type="email"
                value={currentUser.email}
                disabled
                className="w-full rounded-lg border border-[#dce3f4] dark:border-slate-700 bg-[#eff4ff] dark:bg-slate-800/50 px-3 py-2 text-sm text-[#43474e] dark:text-slate-400 cursor-not-allowed"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="prof-dept" className="block text-xs font-medium text-[#43474e] dark:text-slate-400">
                Department / Office
              </label>
              <input
                id="prof-dept"
                type="text"
                value={departmentLabel}
                onChange={(e) => setDepartmentLabel(e.target.value)}
                className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm text-[#0b1c30] dark:text-slate-100"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="prof-phone" className="block text-xs font-medium text-[#43474e] dark:text-slate-400">
                Phone Number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm text-[#0b1c30] dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-2">
          <div className="text-xs text-red-700 dark:text-red-400">{profileError}</div>
          <button
            type="submit"
            disabled={profileSaving}
            className="px-4 py-2 rounded-lg bg-[#00152f] dark:bg-[#0051d5] hover:bg-[#0f2a4a] dark:hover:bg-[#0044b3] disabled:opacity-60 text-white text-sm font-medium transition-colors"
          >
            {profileSaving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Appearance */}
      <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display">
            Dark Mode Theme
          </h2>
          <p className="text-sm text-[#43474e] dark:text-slate-400 mt-0.5">
            Switch between high-contrast light and dark interface modes.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={darkMode}
          aria-label="Toggle dark mode"
          onClick={toggleDarkMode}
          className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors shrink-0 ${
            darkMode ? 'bg-[#0051d5]' : 'bg-[#c4c6cf]'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
              darkMode ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </section>

      {/* Notifications */}
      <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display pb-3 border-b border-[#e5eeff] dark:border-slate-800">
          Notification Preferences
        </h2>

        <label className="flex items-center justify-between gap-4 cursor-pointer py-1">
          <div>
            <p className="text-sm font-medium text-[#0b1c30] dark:text-slate-100">
              Email Status Updates
            </p>
            <p className="text-xs text-[#43474e] dark:text-slate-400">
              Receive updates when reports change status or receive staff notes.
            </p>
          </div>
          <input
            type="checkbox"
            checked={notifications.emailUpdates}
            onChange={(e) => updateNotifications({ emailUpdates: e.target.checked })}
            className="w-4 h-4 rounded border-[#c4c6cf] text-[#0051d5]"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer py-3 border-t border-[#e5eeff] dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-[#0b1c30] dark:text-slate-100">
              Critical Issue Alerts
            </p>
            <p className="text-xs text-[#43474e] dark:text-slate-400">
              Highlight high-priority safety or water-leakage reports immediately.
            </p>
          </div>
          <input
            type="checkbox"
            checked={notifications.criticalAlerts}
            onChange={(e) => updateNotifications({ criticalAlerts: e.target.checked })}
            className="w-4 h-4 rounded border-[#c4c6cf] text-[#0051d5]"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer pt-3 border-t border-[#e5eeff] dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-[#0b1c30] dark:text-slate-100">
              Weekly Summary Digest
            </p>
            <p className="text-xs text-[#43474e] dark:text-slate-400">
              Summary of weekly report volume and resolution performance.
            </p>
          </div>
          <input
            type="checkbox"
            checked={notifications.weeklyDigest}
            onChange={(e) => updateNotifications({ weeklyDigest: e.target.checked })}
            className="w-4 h-4 rounded border-[#c4c6cf] text-[#0051d5]"
          />
        </label>
      </section>

      {/* Password */}
      <form
        onSubmit={handlePasswordUpdate}
        className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display pb-3 border-b border-[#e5eeff] dark:border-slate-800">
          Security &amp; Password
        </h2>
        {pwError && (
          <p className="text-xs text-red-700 dark:text-red-400">{pwError}</p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="pw-current" className="block text-xs font-medium text-[#43474e] dark:text-slate-400">
              Current Password
            </label>
            <input
              id="pw-current"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="pw-new" className="block text-xs font-medium text-[#43474e] dark:text-slate-400">
              New Password
            </label>
            <input
              id="pw-new"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="pw-confirm" className="block text-xs font-medium text-[#43474e] dark:text-slate-400">
              Confirm Password
            </label>
            <input
              id="pw-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#43474e] dark:text-slate-400 hover:text-[#00152f] dark:hover:text-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Sample Data
          </button>
          <button
            type="submit"
            disabled={pwSaving}
            className="px-4 py-2 rounded-lg bg-[#00152f] dark:bg-[#0051d5] hover:bg-[#0f2a4a] dark:hover:bg-[#0044b3] disabled:opacity-60 text-white text-sm font-medium transition-colors"
          >
            {pwSaving ? 'Updating…' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
};
