import React, { useState } from 'react';
import { ShieldCheck, Mail, KeyRound, LogIn, Lock, CheckCircle2, ArrowRight } from 'lucide-react';
import { useCampusCare } from '../context/CampusCareContext';
import { UserRole } from '../types/campuscare';

const ROLE_DEFAULTS: Record<UserRole, { email: string; label: string; hint: string }> = {
  student: {
    email: 'student@campus.edu',
    label: 'Student',
    hint: 'Alex Morgan · Report issues & track status',
  },
  staff: {
    email: 'mreynolds@campus.edu',
    label: 'Staff',
    hint: 'Marcus Reynolds · Update assigned work',
  },
  admin: {
    email: 'admin@campus.edu',
    label: 'Admin',
    hint: 'Claire Bennett · Assign departments & monitor',
  },
};

export const LoginScreen: React.FC = () => {
  const { login, loginAsUser, users } = useCampusCare();
  const [role, setRole] = useState<UserRole>('student');
  const [email, setEmail] = useState(ROLE_DEFAULTS.student.email);
  const [password, setPassword] = useState('campus2026');
  const [remember, setRemember] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);

  const handleSelectRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setEmail(ROLE_DEFAULTS[nextRole].email);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login(email, role);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#f8f9ff] dark:bg-slate-950 text-[#0b1c30] dark:text-slate-100">
      {/* Top Bar Contract: clean single row */}
      <header className="bg-white dark:bg-slate-900 border-b border-[#e5eeff] dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => e.preventDefault()}
            className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#00152f] dark:text-white whitespace-nowrap shrink-0 font-display"
          >
            <span className="w-8 h-8 rounded-lg bg-[#00152f] dark:bg-[#0051d5] text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
            CampusCare
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#43474e] dark:text-slate-300">
            <a
              href="#workflow"
              onClick={(e) => {
                e.preventDefault();
                setHelpOpen(false);
              }}
              className="hover:text-[#00152f] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Student Portal
            </a>
            <a
              href="#staff"
              onClick={(e) => {
                e.preventDefault();
                handleSelectRole('staff');
              }}
              className="hover:text-[#00152f] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Staff Desk
            </a>
            <a
              href="#admin"
              onClick={(e) => {
                e.preventDefault();
                handleSelectRole('admin');
              }}
              className="hover:text-[#00152f] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Administration
            </a>
            <button
              type="button"
              onClick={() => setHelpOpen((prev) => !prev)}
              className="hover:text-[#00152f] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Help Desk
            </button>
          </nav>

          <button
            type="button"
            onClick={() => loginAsUser('usr-student-1')}
            className="px-4 py-2 rounded-lg bg-[#00152f] dark:bg-[#0051d5] text-white text-sm font-medium hover:bg-[#0f2a4a] dark:hover:bg-[#0044b3] transition-colors whitespace-nowrap shrink-0"
          >
            Enter Demo
          </button>
        </div>
      </header>

      {/* Main Split Institutional Canvas */}
      <main className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left: Clear institutional context */}
          <div className="lg:col-span-6 space-y-6">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#00152f] dark:text-white leading-tight font-display">
              Report campus issues clearly and follow every fix to completion.
            </h1>
            <p className="text-base text-[#43474e] dark:text-slate-300 leading-relaxed max-w-xl">
              CampusCare keeps broken fans, water leaks, lab equipment issues, and washroom
              maintenance requests in one place—connecting students, administrators, and
              maintenance staff with a clear tracking number and status timeline.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0051d5] dark:text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#00152f] dark:text-slate-100">
                    One tracking number per issue
                  </p>
                  <p className="text-sm text-[#43474e] dark:text-slate-400">
                    Submit a report with location details and an optional photo to get an instant ID.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0051d5] dark:text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#00152f] dark:text-slate-100">
                    Clear department ownership
                  </p>
                  <p className="text-sm text-[#43474e] dark:text-slate-400">
                    Admins route issues to Electrical, Plumbing, HVAC, IT, Facilities, or Security.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0051d5] dark:text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#00152f] dark:text-slate-100">
                    Complete audit history preserved
                  </p>
                  <p className="text-sm text-[#43474e] dark:text-slate-400">
                    Track Pending, Assigned, In Progress, Solved, and Closed milestones permanently.
                  </p>
                </div>
              </div>
            </div>

            {helpOpen && (
              <div className="rounded-xl border border-[#d4daf0] dark:border-slate-700 bg-[#eff4ff] dark:bg-slate-900 p-4 text-sm text-[#0b1c30] dark:text-slate-200 space-y-1">
                <p className="font-semibold">Campus Help Desk</p>
                <p className="text-[#43474e] dark:text-slate-400">
                  Facilities Duty Officer: Ext. 4400 · Campus Safety HQ: Ext. 9111 · Email: helpdesk@campus.edu
                </p>
              </div>
            )}
          </div>

          {/* Right: Sign In Card */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto lg:ml-auto lg:mr-0">
            <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6 sm:p-8">
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#e5eeff] dark:bg-slate-800 text-[#00152f] dark:text-blue-400 mb-3">
                  <Lock className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-bold text-[#00152f] dark:text-white font-display">
                  Institutional Sign In
                </h2>
                <p className="text-sm text-[#43474e] dark:text-slate-400 mt-1">
                  Access CampusCare as a student, staff technician, or administrator.
                </p>
              </div>

              {/* Role Selector Tabs */}
              <div className="mb-5">
                <span className="block text-xs font-semibold text-[#43474e] dark:text-slate-400 mb-2">
                  Select Role
                </span>
                <div className="grid grid-cols-3 gap-1 bg-[#eff4ff] dark:bg-slate-800 p-1 rounded-lg border border-[#dce3f4] dark:border-slate-700">
                  {(['student', 'staff', 'admin'] as UserRole[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleSelectRole(r)}
                      className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                        role === r
                          ? 'bg-white dark:bg-slate-900 text-[#00152f] dark:text-white shadow-xs font-semibold'
                          : 'text-[#43474e] dark:text-slate-400 hover:text-[#00152f] dark:hover:text-white'
                      }`}
                    >
                      {ROLE_DEFAULTS[r].label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[#43474e] dark:text-slate-400 mt-2">
                  {ROLE_DEFAULTS[role].hint}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-sm font-medium text-[#0b1c30] dark:text-slate-200 mb-1.5"
                  >
                    Institutional Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#74777f] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="username@campus.edu"
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 text-sm text-[#0b1c30] dark:text-slate-100 placeholder:text-[#74777f] focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-sm font-medium text-[#0b1c30] dark:text-slate-200"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setHelpOpen(true)}
                      className="text-xs font-medium text-[#0051d5] dark:text-blue-400 hover:underline"
                    >
                      Need help?
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#74777f] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#c4c6cf] dark:border-slate-700 bg-[#f8f9ff] dark:bg-slate-800 text-sm text-[#0b1c30] dark:text-slate-100 placeholder:text-[#74777f] focus:outline-none focus:ring-2 focus:ring-[#0051d5]"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer text-xs text-[#43474e] dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="rounded border-[#c4c6cf] text-[#0051d5] focus:ring-[#0051d5]"
                  />
                  Remember this device
                </label>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#00152f] dark:bg-[#0051d5] hover:bg-[#0f2a4a] dark:hover:bg-[#0044b3] text-white text-sm font-semibold transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  Sign In to CampusCare
                </button>
              </form>

              {/* Quick Demo Account Switcher */}
              <div className="mt-6 pt-5 border-t border-[#e5eeff] dark:border-slate-800">
                <p className="text-xs font-medium text-[#43474e] dark:text-slate-400 mb-2.5">
                  Quick preview accounts
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {users
                    .filter((u) =>
                      ['usr-student-1', 'usr-admin-1', 'usr-staff-1'].includes(u.id)
                    )
                    .map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => loginAsUser(u.id)}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#e5eeff] dark:border-slate-800 hover:bg-[#eff4ff] dark:hover:bg-slate-800 transition-colors text-left"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-7 h-7 rounded-full bg-[#e5eeff] dark:bg-slate-700 text-[#00152f] dark:text-slate-100 text-xs font-bold flex items-center justify-center shrink-0">
                            {u.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#0b1c30] dark:text-slate-100 truncate">
                              {u.name}
                            </p>
                            <p className="text-[11px] text-[#43474e] dark:text-slate-400 capitalize truncate">
                              {u.role} · {u.email}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#74777f] shrink-0" />
                      </button>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-[#eff4ff] dark:bg-slate-900 border-t border-[#dce3f4] dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#43474e] dark:text-slate-400">
          <p>© 2026 CampusCare Platform. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>Support: helpdesk@campus.edu</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
