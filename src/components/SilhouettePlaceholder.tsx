import React from 'react';
import { PhotoAngle } from '../types/tracker';
import { formatDateShort } from '../utils/units';

interface SilhouettePlaceholderProps {
  angle: PhotoAngle;
  date?: string;
  label?: string;
  compact?: boolean;
}

export const SilhouettePlaceholder: React.FC<SilhouettePlaceholderProps> = ({
  angle,
  date,
  label,
  compact = false,
}) => {
  return (
    <div className="w-full h-full bg-[#07122c]/70 flex flex-col items-center justify-center p-4 text-blue-200/60 select-none relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,197,255,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,197,255,0.2) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <svg
        viewBox="0 0 120 200"
        className={`${compact ? 'w-20 h-32' : 'w-28 h-48'} relative z-10 text-sky-300/45`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {angle === 'front' && (
          <>
            <circle cx="60" cy="24" r="13" />
            <path d="M40 46 C44 41, 76 41, 80 46 L86 95 L77 96 L74 62 L73 108 L78 182 L66 182 L61 124 L59 124 L54 182 L42 182 L47 108 L46 62 L43 96 L34 95 Z" />
          </>
        )}
        {angle === 'side' && (
          <>
            <circle cx="62" cy="24" r="12.5" />
            <path d="M52 44 C64 41, 74 47, 72 64 C71 78, 74 92, 68 110 L69 182 L54 182 L53 114 C48 96, 48 64, 52 44 Z" />
            <path d="M61 52 L64 98" />
          </>
        )}
        {angle === 'back' && (
          <>
            <circle cx="60" cy="24" r="13" />
            <path d="M39 46 C45 41, 75 41, 81 46 L86 95 L77 96 L74 62 L73 108 L78 182 L66 182 L61 124 L59 124 L54 182 L42 182 L47 108 L46 62 L43 96 L34 95 Z" />
            <path d="M60 44 L60 105" strokeDasharray="3 3" />
          </>
        )}
      </svg>

      <div className="relative z-10 mt-2 text-center">
        <p className="text-xs font-medium text-blue-100 capitalize">{angle} Pose</p>
        {(label || date) && (
          <p className="text-[11px] text-blue-200/60 font-mono-num mt-0.5">
            {label ? label : formatDateShort(date || '')}
          </p>
        )}
        {!compact && (
          <p className="text-[11px] text-blue-200/50 mt-1">Upload photo to replace guide</p>
        )}
      </div>
    </div>
  );
};
