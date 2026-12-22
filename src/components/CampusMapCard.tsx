import React from 'react';
import { MapPin } from 'lucide-react';

interface CampusMapCardProps {
  zone: string;
  location: string;
}

const ZONE_COORDS: Record<string, { x: number; y: number }> = {
  'Science Quad': { x: 112, y: 74 },
  'Central Library': { x: 214, y: 92 },
  'Student Union': { x: 298, y: 122 },
  'Engineering Wing': { x: 152, y: 138 },
  'Residential Quad': { x: 306, y: 58 },
  'Main Quad': { x: 196, y: 52 },
};

export const CampusMapCard: React.FC<CampusMapCardProps> = ({ zone, location }) => {
  const pin = ZONE_COORDS[zone] ?? { x: 196, y: 92 };

  return (
    <div className="rounded-xl border border-[#d4daf0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-[#0b1c30] dark:text-slate-100">
          Campus Location Map
        </h4>
        <span className="text-xs text-[#43474e] dark:text-slate-400">{zone}</span>
      </div>

      <div className="relative rounded-lg overflow-hidden border border-[#dce3f4] dark:border-slate-800 bg-[#eff4ff] dark:bg-slate-950 h-48">
        <svg
          viewBox="0 0 400 180"
          className="w-full h-full"
          role="img"
          aria-label={`Architectural campus map highlighting ${location}`}
        >
          {/* Walkways & Grid */}
          <rect width="400" height="180" fill="currentColor" className="text-[#eff4ff] dark:text-slate-950" />
          <path
            d="M0 95 H400 M180 0 V180 M70 40 L340 145 M70 150 L330 35"
            stroke="currentColor"
            strokeWidth="6"
            className="text-white dark:text-slate-800"
            fill="none"
          />
          <path
            d="M0 95 H400 M180 0 V180"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="4 4"
            className="text-[#c4c6cf] dark:text-slate-700"
            fill="none"
          />

          {/* Campus lawn quads */}
          <rect x="148" y="34" width="90" height="36" rx="6" className="fill-[#ddebf7] dark:fill-slate-800/70" />
          <rect x="262" y="102" width="84" height="44" rx="6" className="fill-[#ddebf7] dark:fill-slate-800/70" />

          {/* Buildings */}
          <g className="text-[#0f2a4a] dark:text-slate-400">
            {/* Science Hall */}
            <rect
              x="66"
              y="48"
              width="76"
              height="40"
              rx="4"
              className={
                zone === 'Science Quad'
                  ? 'fill-[#316bf3]/20 stroke-[#0051d5] stroke-2'
                  : 'fill-white dark:fill-slate-900 stroke-[#b8c4e0] dark:stroke-slate-700'
              }
            />
            <text x="104" y="72" textAnchor="middle" fontSize="9" fontWeight="600" fill="currentColor">
              Science Hall
            </text>

            {/* Engineering Wing */}
            <rect
              x="98"
              y="114"
              width="86"
              height="40"
              rx="4"
              className={
                zone === 'Engineering Wing'
                  ? 'fill-[#316bf3]/20 stroke-[#0051d5] stroke-2'
                  : 'fill-white dark:fill-slate-900 stroke-[#b8c4e0] dark:stroke-slate-700'
              }
            />
            <text x="141" y="138" textAnchor="middle" fontSize="9" fontWeight="600" fill="currentColor">
              Engineering
            </text>

            {/* Central Library */}
            <rect
              x="188"
              y="72"
              width="66"
              height="42"
              rx="4"
              className={
                zone === 'Central Library'
                  ? 'fill-[#316bf3]/20 stroke-[#0051d5] stroke-2'
                  : 'fill-white dark:fill-slate-900 stroke-[#b8c4e0] dark:stroke-slate-700'
              }
            />
            <text x="221" y="96" textAnchor="middle" fontSize="9" fontWeight="600" fill="currentColor">
              Library
            </text>

            {/* Student Union */}
            <rect
              x="270"
              y="108"
              width="76"
              height="36"
              rx="4"
              className={
                zone === 'Student Union'
                  ? 'fill-[#316bf3]/20 stroke-[#0051d5] stroke-2'
                  : 'fill-white dark:fill-slate-900 stroke-[#b8c4e0] dark:stroke-slate-700'
              }
            />
            <text x="308" y="129" textAnchor="middle" fontSize="9" fontWeight="600" fill="currentColor">
              Student Union
            </text>

            {/* Dormitory Block B */}
            <rect
              x="272"
              y="36"
              width="82"
              height="36"
              rx="4"
              className={
                zone === 'Residential Quad'
                  ? 'fill-[#316bf3]/20 stroke-[#0051d5] stroke-2'
                  : 'fill-white dark:fill-slate-900 stroke-[#b8c4e0] dark:stroke-slate-700'
              }
            />
            <text x="313" y="57" textAnchor="middle" fontSize="9" fontWeight="600" fill="currentColor">
              Dormitory B
            </text>

            {/* Main Quad */}
            <rect
              x="160"
              y="22"
              width="74"
              height="28"
              rx="4"
              className={
                zone === 'Main Quad'
                  ? 'fill-[#316bf3]/20 stroke-[#0051d5] stroke-2'
                  : 'fill-white dark:fill-slate-900 stroke-[#b8c4e0] dark:stroke-slate-700'
              }
            />
            <text x="197" y="39" textAnchor="middle" fontSize="9" fontWeight="600" fill="currentColor">
              Main Quad
            </text>
          </g>

          {/* Pin marker */}
          <g transform={`translate(${pin.x}, ${pin.y})`}>
            <circle r="11" fill="#0051d5" fillOpacity="0.18" />
            <circle r="6" fill="#0051d5" stroke="#ffffff" strokeWidth="2" />
          </g>
        </svg>

        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-[#d4daf0] dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-medium text-[#0b1c30] dark:text-slate-100">
          <span className="inline-flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-[#0051d5] dark:text-blue-400 shrink-0" />
            <span className="truncate">{location}</span>
          </span>
        </div>
      </div>
    </div>
  );
};
