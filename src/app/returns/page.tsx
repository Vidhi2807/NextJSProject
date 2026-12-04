"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  PackageCheck,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ClipboardCheck,
  X,
  Loader2,
} from "lucide-react";
import { differenceInDays } from "date-fns";
import { toast } from "sonner";
import { IBookingDTO, IReturnDTO, RETURN_CONDITIONS, ReturnCondition } from "@/types";
import { BookingStatusBadge, ConditionBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/common/EmptyState";
import { formatDateTime, formatShortDate } from "@/lib/format";

export default function ReturnsPage() {
  const [bookings, setBookings] = useState<IBookingDTO[]>([]);
  const [returnsList, setReturnsList] = useState<IReturnDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"issued" | "issueQueue" | "history">("issued");

  // Issue Modal state
  const [issueTarget, setIssueTarget] = useState<IBookingDTO | null>(null);
  const [issueQty, setIssueQty] = useState(1);
  const [expectedReturnDate, setExpectedReturnDate] = useState("");
  const [issuing, setIssuing] = useState(false);

  // Return Modal state
  const [returnTarget, setReturnTarget] = useState<IBookingDTO | null>(null);
  const [returnedQty, setReturnedQty] = useState(1);
  const [condition, setCondition] = useState<ReturnCondition>("Good");
  const [inspectionNotes, setInspectionNotes] = useState("");
  const [inspectedBy, setInspectedBy] = useState("Vidhi Mandaliya");
  const [submittingReturn, setSubmittingReturn] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [bRes, rRes] = await Promise.all([
        fetch("/api/bookings", { cache: "no-store" }),
        fetch("/api/returns", { cache: "no-store" }),
      ]);
      const [bJson, rJson] = await Promise.all([bRes.json(), rRes.json()]);
      if (bRes.ok && bJson.success) setBookings(bJson.data);
      if (rRes.ok && rJson.success) setReturnsList(rJson.data);
    } catch {
      toast.error("Failed to load issue and return records");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const issuedBookings = bookings.filter((b) => b.status === "Issued");
  const approvedBookings = bookings.filter((b) => b.status === "Approved");
  const now = new Date();
  const overdueBookings = issuedBookings.filter(
    (b) => new Date(b.expectedReturnDate || b.endDate) < now
  );

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueTarget) return;
    try {
      setIssuing(true);
      const res = await fetch(`/api/bookings/${issueTarget._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "issue",
          issuedQuantity: Number(issueQty),
          expectedReturnDate,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to issue equipment");
      }
      toast.success(json.message || "Equipment issued");
      setIssueTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Issue failed");
    } finally {
      setIssuing(false);
    }
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;
    try {
      setSubmittingReturn(true);
      const res = await fetch("/api/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: returnTarget._id,
          returnedQuantity: Number(returnedQty),
          condition,
          inspectionNotes: inspectionNotes.trim(),
          inspectedBy: inspectedBy.trim() || "CampusHub Coordinator",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to record return");
      }
      toast.success(json.message || "Return recorded");
      setReturnTarget(null);
      setInspectionNotes("");
      setCondition("Good");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Return submission failed");
    } finally {
      setSubmittingReturn(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="hub-card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Currently Issued</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{issuedBookings.length}</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <PackageCheck className="h-5 w-5" />
          </div>
        </div>

        <div
          className={`hub-card p-5 flex items-center justify-between ${
            overdueBookings.length > 0 ? "border-orange-200 bg-orange-50/40" : ""
          }`}
        >
          <div>
            <p className="text-xs font-semibold text-slate-500">Overdue Returns</p>
            <p className="mt-1 text-2xl font-extrabold text-orange-700">{overdueBookings.length}</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>

        <div className="hub-card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Ready to Issue</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{approvedBookings.length}</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        <div className="hub-card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Inspections Logged</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{returnsList.length}</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <ClipboardCheck className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("issued")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === "issued"
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          Currently Issued &amp; Overdue ({issuedBookings.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("issueQueue")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === "issueQueue"
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          Ready to Issue ({approvedBookings.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === "history"
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          Inspection History ({returnsList.length})
        </button>
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="hub-card p-8 animate-pulse h-64" />
      ) : activeTab === "issued" ? (
        issuedBookings.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No equipment currently checked out"
            description="All issued campus resources have been inspected and returned."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {issuedBookings.map((b) => {
              const resObj = typeof b.resource === "object" ? b.resource : null;
              const due = new Date(b.expectedReturnDate || b.endDate);
              const isOverdue = due < now;
              const daysLate = isOverdue ? Math.max(1, differenceInDays(now, due)) : 0;
              const remaining = Math.max(0, b.issuedQuantity - b.returnedQuantity);

              return (
                <div
                  key={b._id}
                  className={`hub-card p-5 space-y-4 ${
                    isOverdue ? "border-orange-300 bg-orange-50/30" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-emerald-700">
                          {b.bookingReference}
                        </span>
                        <BookingStatusBadge status={b.status} />
                        {isOverdue && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-800">
                            <AlertTriangle className="h-3 w-3" />
                            Overdue by {daysLate}d
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-base font-bold text-slate-900">
                        {resObj?.name || "Resource"}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Custodian: <strong className="text-slate-700">{b.requesterName}</strong> (
                        {b.department})
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/80 border border-slate-200/70 p-3 text-xs">
                    <div>
                      <span className="text-slate-500">Issued</span>
                      <p className="font-mono font-bold text-slate-900">{b.issuedQuantity}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Returned</span>
                      <p className="font-mono font-bold text-emerald-700">{b.returnedQuantity}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Due Date</span>
                      <p
                        className={`font-semibold ${
                          isOverdue ? "text-orange-700" : "text-slate-900"
                        }`}
                      >
                        {formatShortDate(due)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-500">
                      <strong className="text-slate-800">{remaining}</strong> unit(s) pending check-in
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setReturnTarget(b);
                        setReturnedQty(remaining);
                      }}
                      className="hub-btn-primary py-2 text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Record Return
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : activeTab === "issueQueue" ? (
        approvedBookings.length === 0 ? (
          <EmptyState
            icon={PackageCheck}
            title="No approved bookings waiting for pickup"
            description="Approved reservations appear here when ready to be handed over."
          />
        ) : (
          <div className="hub-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Reference</th>
                    <th className="px-4 py-3.5">Resource</th>
                    <th className="px-4 py-3.5">Requester</th>
                    <th className="px-4 py-3.5">Dates</th>
                    <th className="px-4 py-3.5">Qty</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {approvedBookings.map((b) => {
                    const resObj = typeof b.resource === "object" ? b.resource : null;
                    return (
                      <tr key={b._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-emerald-700">
                          {b.bookingReference}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-900">
                          {resObj?.name || "Resource"}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {b.requesterName} · <span className="text-xs">{b.department}</span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500">
                          {formatShortDate(b.startDate)} → {formatShortDate(b.endDate)}
                        </td>
                        <td className="px-4 py-3.5 font-mono font-bold text-slate-800">
                          {b.quantity}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setIssueTarget(b);
                              setIssueQty(b.quantity);
                              setExpectedReturnDate(new Date(b.endDate).toISOString().slice(0, 10));
                            }}
                            className="hub-btn-primary py-1.5 px-3 text-xs"
                          >
                            <PackageCheck className="h-3.5 w-3.5" />
                            Issue Units
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : returnsList.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No return inspections recorded"
          description="Check-in records and equipment condition assessments will appear here."
        />
      ) : (
        <div className="hub-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Booking Ref</th>
                  <th className="px-4 py-3.5">Resource</th>
                  <th className="px-4 py-3.5">Qty Returned</th>
                  <th className="px-4 py-3.5">Condition</th>
                  <th className="px-4 py-3.5">Inspection Notes</th>
                  <th className="px-5 py-3.5 text-right">Returned At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {returnsList.map((ret) => {
                  const bObj = typeof ret.booking === "object" ? ret.booking : null;
                  const rObj = typeof ret.resource === "object" ? ret.resource : null;
                  return (
                    <tr key={ret._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-emerald-700">
                        {bObj?.bookingReference || "—"}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {rObj?.name || "Resource"}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-800">
                        {ret.returnedQuantity}
                      </td>
                      <td className="px-4 py-3.5">
                        <ConditionBadge condition={ret.condition} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs">
                        {ret.inspectionNotes || "No issues reported"}
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(ret.returnDate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Issue Modal */}
      {issueTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setIssueTarget(null)}
          />
          <form
            onSubmit={handleIssueSubmit}
            className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Issue Equipment</h3>
              <button
                type="button"
                onClick={() => setIssueTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Booking <span className="font-mono font-bold">{issueTarget.bookingReference}</span> ·{" "}
              {issueTarget.requesterName}
            </p>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Units to Issue (Max {issueTarget.quantity})
              </label>
              <input
                type="number"
                min={1}
                max={issueTarget.quantity}
                required
                value={issueQty}
                onChange={(e) => setIssueQty(Math.max(1, Number(e.target.value) || 1))}
                className="hub-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Expected Return Date
              </label>
              <input
                type="date"
                required
                value={expectedReturnDate}
                onChange={(e) => setExpectedReturnDate(e.target.value)}
                className="hub-input"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setIssueTarget(null)} className="hub-btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={issuing} className="hub-btn-primary">
                {issuing && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm Issue
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Return & Inspection Modal */}
      {returnTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setReturnTarget(null)}
          />
          <form
            onSubmit={handleReturnSubmit}
            className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Record Resource Return</h3>
                <p className="font-mono text-xs text-emerald-700">{returnTarget.bookingReference}</p>
              </div>
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Returned Qty (Max {returnTarget.issuedQuantity - returnTarget.returnedQuantity})
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, returnTarget.issuedQuantity - returnTarget.returnedQuantity)}
                  required
                  value={returnedQty}
                  onChange={(e) => setReturnedQty(Math.max(1, Number(e.target.value) || 1))}
                  className="hub-input"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Condition *
                </label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as ReturnCondition)}
                  className="hub-input"
                >
                  {RETURN_CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Inspected By
              </label>
              <input
                type="text"
                value={inspectedBy}
                onChange={(e) => setInspectedBy(e.target.value)}
                className="hub-input"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Inspection Notes
              </label>
              <textarea
                rows={3}
                value={inspectionNotes}
                onChange={(e) => setInspectionNotes(e.target.value)}
                placeholder="Note physical wear, missing cables, calibration status..."
                className="hub-input"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="hub-btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={submittingReturn} className="hub-btn-primary">
                {submittingReturn && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Return &amp; Restock
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
