"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Plus,
  Check,
  X,
  PackageCheck,
  Ban,
  Eye,
  Download,
  CalendarCheck2,
  Mail,
  Phone,
  Building2,
} from "lucide-react";
import { toast } from "sonner";
import { BOOKING_STATUSES, IBookingDTO } from "@/types";
import { BookingStatusBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/common/EmptyState";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { downloadCsv, formatShortDate } from "@/lib/format";

function BookingsPageInner() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") || "All";

  const [bookings, setBookings] = useState<IBookingDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [search, setSearch] = useState("");

  const [selectedBooking, setSelectedBooking] = useState<IBookingDTO | null>(null);
  const [issueTarget, setIssueTarget] = useState<IBookingDTO | null>(null);
  const [issueQty, setIssueQty] = useState(1);
  const [expectedReturn, setExpectedReturn] = useState("");

  const [confirmAction, setConfirmAction] = useState<{
    booking: IBookingDTO;
    action: "reject" | "cancel";
  } | null>(null);
  const [actionNotes, setActionNotes] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== "All") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/bookings?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to fetch bookings");
      }
      setBookings(json.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load bookings");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(fetchBookings, 180);
    return () => clearTimeout(t);
  }, [fetchBookings]);

  const performBookingAction = async (
    bookingId: string,
    payload: {
      action: "approve" | "reject" | "issue" | "cancel";
      managerNotes?: string;
      issuedQuantity?: number;
      expectedReturnDate?: string;
    }
  ) => {
    try {
      setProcessingId(bookingId);
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Action failed");
      }
      toast.success(json.message || "Booking updated");
      setConfirmAction(null);
      setActionNotes("");
      setIssueTarget(null);
      setSelectedBooking(null);
      await fetchBookings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update booking");
    } finally {
      setProcessingId(null);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `campushub-bookings-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Reference",
        "Resource",
        "Resource Code",
        "Requester",
        "Email",
        "Department",
        "Start Date",
        "Return Date",
        "Quantity",
        "Issued",
        "Returned",
        "Status",
      ],
      bookings.map((b) => {
        const resObj = typeof b.resource === "object" ? b.resource : null;
        return [
          b.bookingReference,
          resObj?.name || "",
          resObj?.resourceCode || "",
          b.requesterName,
          b.requesterEmail,
          b.department,
          formatShortDate(b.startDate),
          formatShortDate(b.endDate),
          b.quantity,
          b.issuedQuantity,
          b.returnedQuantity,
          b.status,
        ];
      })
    );
    toast.success("Exported bookings CSV");
  };

  return (
    <div className="space-y-6">
      {/* Status Tabs + Search */}
      <div className="hub-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference, requester, email, department..."
              className="hub-input pl-10"
            />
          </div>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={handleExportCsv} className="hub-btn-secondary">
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <Link href="/bookings/new" className="hub-btn-primary">
              <Plus className="h-4 w-4" />
              New Booking
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {["All", ...BOOKING_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="hub-card p-8 animate-pulse space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-12 bg-slate-100 rounded-xl" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck2}
          title="No bookings found"
          description="No reservations match your active status filter or search query."
          actionLabel="Create Booking Request"
          actionHref="/bookings/new"
        />
      ) : (
        <div className="hub-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Reference</th>
                  <th className="px-4 py-3.5">Resource</th>
                  <th className="px-4 py-3.5">Requester</th>
                  <th className="px-4 py-3.5">Window</th>
                  <th className="px-4 py-3.5">Qty</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => {
                  const resObj = typeof b.resource === "object" ? b.resource : null;
                  const busy = processingId === b._id;
                  return (
                    <tr key={b._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-emerald-700 whitespace-nowrap">
                        {b.bookingReference}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">{resObj?.name || "Resource"}</div>
                        <div className="text-xs text-slate-500">{resObj?.location || ""}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-800">{b.requesterName}</div>
                        <div className="text-xs text-slate-500">{b.department}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        <div>
                          {formatShortDate(b.startDate)} → {formatShortDate(b.endDate)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {b.startTime} – {b.endTime}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-800">
                        {b.quantity}
                      </td>
                      <td className="px-4 py-3.5">
                        <BookingStatusBadge status={b.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {b.status === "Pending" && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => performBookingAction(b._id, { action: "approve" })}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirmAction({ booking: b, action: "reject" })}
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <X className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </>
                          )}
                          {b.status === "Approved" && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setIssueTarget(b);
                                  setIssueQty(b.quantity);
                                  setExpectedReturn(new Date(b.endDate).toISOString().slice(0, 10));
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                              >
                                <PackageCheck className="h-3.5 w-3.5" />
                                Issue
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirmAction({ booking: b, action: "cancel" })}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-rose-600"
                                title="Cancel booking"
                              >
                                <Ban className="h-4 w-4" />
                              </button>
                            </>
                          )}
                          {b.status === "Issued" && (
                            <Link
                              href="/returns"
                              className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                            >
                              Return Desk
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(b)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            title="View booking details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Booking Detail Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setSelectedBooking(null)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-emerald-700">
                  {selectedBooking.bookingReference}
                </span>
                <h3 className="mt-1 text-lg font-bold text-slate-900">
                  {typeof selectedBooking.resource === "object"
                    ? selectedBooking.resource.name
                    : "Booking Details"}
                </h3>
              </div>
              <BookingStatusBadge status={selectedBooking.status} />
            </div>

            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
                <div>
                  <span className="text-slate-500">Start Date</span>
                  <p className="font-semibold text-slate-900">
                    {formatShortDate(selectedBooking.startDate)} · {selectedBooking.startTime}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Return Date</span>
                  <p className="font-semibold text-slate-900">
                    {formatShortDate(selectedBooking.endDate)} · {selectedBooking.endTime}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Requested Units</span>
                  <p className="font-mono font-bold text-slate-900">{selectedBooking.quantity}</p>
                </div>
                <div>
                  <span className="text-slate-500">Issued / Returned</span>
                  <p className="font-mono font-bold text-slate-900">
                    {selectedBooking.issuedQuantity} / {selectedBooking.returnedQuantity}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600">
                <p className="font-semibold text-slate-900 text-sm">{selectedBooking.requesterName}</p>
                <p className="flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 text-slate-400" />
                  {selectedBooking.department}
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {selectedBooking.requesterEmail}
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {selectedBooking.requesterPhone}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-3.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Purpose
                </span>
                <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                  {selectedBooking.purpose}
                </p>
              </div>

              {selectedBooking.managerNotes && (
                <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 text-xs text-amber-900">
                  <span className="font-semibold">Coordinator Notes:</span>{" "}
                  {selectedBooking.managerNotes}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              {selectedBooking.status === "Pending" && (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ booking: selectedBooking, action: "cancel" })}
                    className="hub-btn-secondary text-xs"
                  >
                    Cancel Request
                  </button>
                  <button
                    type="button"
                    onClick={() => performBookingAction(selectedBooking._id, { action: "approve" })}
                    className="hub-btn-primary text-xs"
                  >
                    Approve Booking
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="hub-btn-secondary text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Issue Equipment Modal */}
      {issueTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setIssueTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              Issue Equipment ({issueTarget.bookingReference})
            </h3>
            <p className="text-xs text-slate-500">
              Hand over{" "}
              <strong className="text-slate-800">
                {typeof issueTarget.resource === "object" ? issueTarget.resource.name : "Resource"}
              </strong>{" "}
              to {issueTarget.requesterName}. Available physical stock will be deducted automatically.
            </p>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Quantity to Issue (Requested: {issueTarget.quantity})
                </label>
                <input
                  type="number"
                  min={1}
                  max={issueTarget.quantity}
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
                  value={expectedReturn}
                  onChange={(e) => setExpectedReturn(e.target.value)}
                  className="hub-input"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setIssueTarget(null)} className="hub-btn-secondary">
                Cancel
              </button>
              <button
                type="button"
                disabled={processingId === issueTarget._id}
                onClick={() =>
                  performBookingAction(issueTarget._id, {
                    action: "issue",
                    issuedQuantity: issueQty,
                    expectedReturnDate: expectedReturn,
                  })
                }
                className="hub-btn-primary"
              >
                Confirm Issue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject / Cancel Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.action === "reject" ? "Reject Booking Request?" : "Cancel Booking?"
        }
        description={
          confirmAction
            ? `Are you sure you want to ${confirmAction.action} booking ${confirmAction.booking.bookingReference} for ${confirmAction.booking.requesterName}?`
            : ""
        }
        confirmLabel={confirmAction?.action === "reject" ? "Reject Booking" : "Cancel Booking"}
        variant={confirmAction?.action === "reject" ? "danger" : "warning"}
        loading={processingId === confirmAction?.booking._id}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() =>
          confirmAction &&
          performBookingAction(confirmAction.booking._id, {
            action: confirmAction.action,
            managerNotes: actionNotes || undefined,
          })
        }
      />
    </div>
  );
}

export default function BookingsPage() {
  return (
    <Suspense fallback={<div className="hub-card p-8 animate-pulse h-96" />}>
      <BookingsPageInner />
    </Suspense>
  );
}
