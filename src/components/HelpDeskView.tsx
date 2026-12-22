import React from 'react';
import { Phone, Mail, Clock, ShieldCheck } from 'lucide-react';
import { useCampusCare } from '../context/CampusCareContext';

const STATUS_GUIDE = [
  { status: 'Pending', meaning: 'The report has been submitted and is waiting for admin review.' },
  { status: 'Assigned', meaning: 'Admin has sent the report to a responsible department or staff member.' },
  { status: 'In Progress', meaning: 'The assigned team is actively inspecting or repairing the problem.' },
  { status: 'Solved', meaning: 'The repair work has been completed by staff.' },
  { status: 'Closed', meaning: 'The report has been checked and officially completed. History stays saved.' },
];

export const HelpDeskView: React.FC = () => {
  const { departments } = useCampusCare();

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#00152f] dark:text-white tracking-tight font-display">
          Help &amp; Campus Contacts
        </h1>
        <p className="text-sm sm:text-base text-[#43474e] dark:text-slate-400 mt-1">
          Quick reference for how CampusCare statuses work and who to reach for urgent hazards.
        </p>
      </div>

      <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#0051d5]" />
          Problem Status Meanings
        </h2>
        <div className="divide-y divide-[#e5eeff] dark:divide-slate-800">
          {STATUS_GUIDE.map((item) => (
            <div
              key={item.status}
              className="py-3 grid grid-cols-1 sm:grid-cols-4 gap-1 sm:gap-4 text-sm"
            >
              <span className="font-semibold text-[#00152f] dark:text-blue-300">
                {item.status}
              </span>
              <span className="sm:col-span-3 text-[#43474e] dark:text-slate-300">
                {item.meaning}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#00152f] dark:text-white font-display flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#0051d5]" />
          Department Directory
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {departments.map((dept) => (
            <div
              key={dept.id}
              className="rounded-lg border border-[#e5eeff] dark:border-slate-800 bg-[#f8f9ff] dark:bg-slate-800/50 p-4 space-y-1.5"
            >
              <p className="text-sm font-semibold text-[#0b1c30] dark:text-white">
                {dept.name}
              </p>
              <p className="text-xs text-[#43474e] dark:text-slate-400">
                Lead: {dept.leadName}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#0051d5] dark:text-blue-400 pt-1">
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3 h-3" />
                  Ext. {dept.extension}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3 h-3" />
                  {dept.dispatchEmail}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
