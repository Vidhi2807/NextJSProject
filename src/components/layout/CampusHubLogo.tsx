import React from "react";

interface CampusHubLogoProps {
  compact?: boolean;
}

export default function CampusHubLogo({ compact = false }: CampusHubLogoProps) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/25">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12 2.5L20.5 7.25V16.75L12 21.5L3.5 16.75V7.25L12 2.5Z"
            stroke="white"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M12 12L20.5 7.25M12 12V21.5M12 12L3.5 7.25"
            stroke="white"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2.2" fill="white" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-lg font-extrabold tracking-tight text-white">
            Campus<span className="text-emerald-400">Hub</span>
          </span>
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            Resource &amp; Lab OS
          </span>
        </div>
      )}
    </div>
  );
}
