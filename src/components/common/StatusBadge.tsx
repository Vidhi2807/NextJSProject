import React from "react";

const BOOKING_STYLES: Record<string, string> = {
  Pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  Approved: "bg-teal-50 text-teal-700 ring-teal-600/20",
  Issued: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Completed: "bg-slate-100 text-slate-700 ring-slate-500/20",
  Rejected: "bg-rose-50 text-rose-700 ring-rose-600/20",
  Cancelled: "bg-zinc-100 text-zinc-600 ring-zinc-400/20",
};

const RESOURCE_STYLES: Record<string, string> = {
  Available: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Limited: "bg-orange-50 text-orange-700 ring-orange-600/20",
  Unavailable: "bg-rose-50 text-rose-700 ring-rose-600/20",
  Maintenance: "bg-amber-50 text-amber-800 ring-amber-600/25",
};

const CONDITION_STYLES: Record<string, string> = {
  Excellent: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Good: "bg-teal-50 text-teal-700 ring-teal-600/20",
  Damaged: "bg-rose-50 text-rose-700 ring-rose-600/20",
  "Needs Maintenance": "bg-orange-50 text-orange-700 ring-orange-600/20",
};

export function BookingStatusBadge({ status }: { status: string }) {
  const cls = BOOKING_STYLES[status] || "bg-slate-100 text-slate-700 ring-slate-400/20";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${cls}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {status}
    </span>
  );
}

export function ResourceStatusBadge({ status }: { status: string }) {
  const cls = RESOURCE_STYLES[status] || "bg-slate-100 text-slate-700 ring-slate-400/20";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${cls}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {status}
    </span>
  );
}

export function ConditionBadge({ condition }: { condition: string }) {
  const cls = CONDITION_STYLES[condition] || "bg-slate-100 text-slate-700 ring-slate-400/20";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${cls}`}
    >
      {condition}
    </span>
  );
}
