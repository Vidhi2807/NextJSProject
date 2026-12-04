"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Search,
  Download,
  History,
  Boxes,
  CalendarCheck2,
  RotateCcw,
  Wrench,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { ACTIVITY_ACTIONS, IActivityDTO } from "@/types";
import { EmptyState } from "@/components/common/EmptyState";
import { downloadCsv, formatDateTime } from "@/lib/format";

const ACTION_META: Record<string, { label: string; color: string }> = {
  RESOURCE_CREATED: { label: "Resource Created", color: "bg-emerald-50 text-emerald-700" },
  RESOURCE_UPDATED: { label: "Resource Updated", color: "bg-sky-50 text-sky-700" },
  RESOURCE_DELETED: { label: "Resource Deleted", color: "bg-rose-50 text-rose-700" },
  BOOKING_CREATED: { label: "Booking Created", color: "bg-amber-50 text-amber-700" },
  BOOKING_APPROVED: { label: "Booking Approved", color: "bg-teal-50 text-teal-700" },
  BOOKING_REJECTED: { label: "Booking Rejected", color: "bg-rose-50 text-rose-700" },
  BOOKING_CANCELLED: { label: "Booking Cancelled", color: "bg-zinc-100 text-zinc-700" },
  RESOURCE_ISSUED: { label: "Resource Issued", color: "bg-emerald-100 text-emerald-800" },
  RESOURCE_RETURNED: { label: "Resource Returned", color: "bg-slate-100 text-slate-800" },
  CONDITION_UPDATED: { label: "Condition Flagged", color: "bg-orange-50 text-orange-700" },
};

function getActionIcon(action: string) {
  if (action.startsWith("RESOURCE_C") || action.startsWith("RESOURCE_U") || action.startsWith("RESOURCE_D"))
    return Boxes;
  if (action === "BOOKING_APPROVED") return CheckCircle2;
  if (action === "BOOKING_REJECTED" || action === "BOOKING_CANCELLED") return XCircle;
  if (action === "RESOURCE_RETURNED") return RotateCcw;
  if (action === "CONDITION_UPDATED") return Wrench;
  return CalendarCheck2;
}

export default function ActivityHistoryPage() {
  const [logs, setLogs] = useState<IActivityDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("All");
  const [search, setSearch] = useState("");

  const fetchActivity = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (actionFilter !== "All") params.set("action", actionFilter);
      if (search.trim()) params.set("search", search.trim());
      params.set("limit", "150");

      const res = await fetch(`/api/activity?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to load activity ledger");
      }
      setLogs(json.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load activity history");
    } finally {
      setLoading(false);
    }
  }, [actionFilter, search]);

  useEffect(() => {
    const t = setTimeout(fetchActivity, 180);
    return () => clearTimeout(t);
  }, [fetchActivity]);

  const handleExportCsv = () => {
    downloadCsv(
      `campushub-activity-audit-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Timestamp", "Action", "Entity Type", "Reference", "Resource", "Actor", "Details"],
      logs.map((log) => [
        formatDateTime(log.createdAt),
        ACTION_META[log.action]?.label || log.action,
        log.entityType,
        log.referenceCode || "",
        log.resourceName || "",
        log.actor,
        log.details,
      ])
    );
    toast.success("Activity audit CSV downloaded");
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="hub-card p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference code, resource, actor, details..."
              className="hub-input pl-10"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="hub-input sm:w-56"
            aria-label="Filter by activity type"
          >
            <option value="All">All Event Types</option>
            {ACTIVITY_ACTIONS.map((a) => (
              <option key={a} value={a}>
                {ACTION_META[a]?.label || a}
              </option>
            ))}
          </select>
        </div>

        <button type="button" onClick={handleExportCsv} className="hub-btn-primary">
          <Download className="h-4 w-4" />
          Export Audit CSV
        </button>
      </div>

      {/* Timeline */}
      {loading ? (
        <div className="hub-card p-6 animate-pulse space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <EmptyState
          icon={History}
          title="No activity records match"
          description="Create a resource or booking event to start tracking the chronological audit ledger."
        />
      ) : (
        <div className="hub-card p-6">
          <div className="relative space-y-6 before:absolute before:left-5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
            {logs.map((log) => {
              const Icon = getActionIcon(log.action);
              const meta = ACTION_META[log.action] || {
                label: log.action,
                color: "bg-slate-100 text-slate-700",
              };

              return (
                <div key={log._id} className="relative flex items-start gap-4 pl-1">
                  <div
                    className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white shadow-sm ${meta.color}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>

                  <div className="flex-1 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.color}`}>
                          {meta.label}
                        </span>
                        {log.referenceCode && (
                          <span className="font-mono text-xs font-semibold text-emerald-700">
                            {log.referenceCode}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400">{formatDateTime(log.createdAt)}</span>
                    </div>

                    <p className="mt-2 text-sm text-slate-800">{log.details}</p>

                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span>
                        Actor: <strong className="text-slate-700">{log.actor}</strong>
                      </span>
                      {log.resourceName && (
                        <span>
                          Resource: <strong className="text-slate-700">{log.resourceName}</strong>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
