"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarCheck2,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Send,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { IResourceDTO } from "@/types";
import { formatShortDate } from "@/lib/format";

interface AvailabilityCheckData {
  resourceId: string;
  resourceName: string;
  resourceStatus: string;
  totalQuantity: number;
  physicalAvailable: number;
  committedUnits: number;
  pendingUnits: number;
  availableForWindow: number;
  canBook: boolean;
  reason?: string;
  conflictingBookings: Array<{
    _id: string;
    bookingReference: string;
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    quantity: number;
    status: string;
    requesterName: string;
  }>;
}

function NewBookingFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedId = searchParams.get("resourceId") || "";

  const [resources, setResources] = useState<IResourceDTO[]>([]);
  const [loadingResources, setLoadingResources] = useState(true);

  const todayStr = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);

  const [resourceId, setResourceId] = useState(preselectedId);
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(tomorrowStr);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [quantity, setQuantity] = useState(1);

  const [requesterName, setRequesterName] = useState("");
  const [requesterEmail, setRequesterEmail] = useState("");
  const [requesterPhone, setRequesterPhone] = useState("");
  const [department, setDepartment] = useState("Computer Science");
  const [purpose, setPurpose] = useState("");

  const [availability, setAvailability] = useState<AvailabilityCheckData | null>(null);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [availError, setAvailError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/resources", { cache: "no-store" });
        const json = await res.json();
        if (res.ok && json.success) {
          setResources(json.data);
          if (!preselectedId && json.data.length > 0) {
            setResourceId(json.data[0]._id);
          }
        }
      } catch {
        toast.error("Failed to load resources");
      } finally {
        setLoadingResources(false);
      }
    }
    load();
  }, [preselectedId]);

  useEffect(() => {
    if (!resourceId || !startDate || !endDate) return;
    let cancelled = false;

    async function check() {
      try {
        setCheckingAvail(true);
        setAvailError(null);
        const params = new URLSearchParams({
          resourceId,
          startDate,
          endDate,
          startTime,
          endTime,
          quantity: String(quantity),
        });
        const res = await fetch(`/api/availability?${params.toString()}`, { cache: "no-store" });
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok || !json.success) {
          setAvailability(null);
          setAvailError(json.error || "Invalid date range");
        } else {
          setAvailability(json.data);
        }
      } catch {
        if (!cancelled) setAvailError("Could not check availability");
      } finally {
        if (!cancelled) setCheckingAvail(false);
      }
    }

    const t = setTimeout(check, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [resourceId, startDate, endDate, startTime, endTime, quantity]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (availability && !availability.canBook) {
      toast.error(availability.reason || "Requested quantity unavailable for selected dates.");
      return;
    }
    if (availError) {
      toast.error(availError);
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resource: resourceId,
          requesterName: requesterName.trim(),
          requesterEmail: requesterEmail.trim(),
          requesterPhone: requesterPhone.trim(),
          department: department.trim(),
          purpose: purpose.trim(),
          startDate,
          endDate,
          startTime,
          endTime,
          quantity: Number(quantity),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to submit booking");
      }

      toast.success(json.message || "Booking request submitted!");
      router.push("/bookings");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Booking submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedResource = resources.find((r) => r._id === resourceId);

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <Link
        href="/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Bookings
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleSubmit} className="hub-card p-6 sm:p-8 space-y-6 lg:col-span-2">
          <div className="pb-4 border-b border-slate-200">
            <h2 className="text-xl font-bold text-slate-900">Request Equipment or Space</h2>
            <p className="mt-1 text-sm text-slate-500">
              Availability is verified against existing approved and issued reservations in real time.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Select Resource *
              </label>
              <select
                required
                disabled={loadingResources}
                value={resourceId}
                onChange={(e) => setResourceId(e.target.value)}
                className="hub-input"
              >
                {loadingResources ? (
                  <option>Loading resources...</option>
                ) : (
                  resources.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.name} ({r.resourceCode}) — {r.availableQuantity}/{r.totalQuantity} ready
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Start Date *
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="hub-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Return Date *
                </label>
                <input
                  type="date"
                  required
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="hub-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Start Time
                </label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="hub-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Return Time
                </label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="hub-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Quantity *
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedResource?.totalQuantity || 100}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="hub-input"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Requester Name *
                </label>
                <input
                  type="text"
                  required
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  placeholder="Full name"
                  className="hub-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Department / Club
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g., Computer Engineering"
                  className="hub-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={requesterEmail}
                  onChange={(e) => setRequesterEmail(e.target.value)}
                  placeholder="name@campushub.edu"
                  className="hub-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Contact Phone *
                </label>
                <input
                  type="tel"
                  required
                  value={requesterPhone}
                  onChange={(e) => setRequesterPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="hub-input"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Booking Purpose *
              </label>
              <textarea
                rows={3}
                required
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Describe the academic project, lab session, or campus event..."
                className="hub-input"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <Link href="/bookings" className="hub-btn-secondary">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting || checkingAvail || Boolean(availError) || (availability ? !availability.canBook : false)}
              className="hub-btn-primary"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Submit Booking Request
            </button>
          </div>
        </form>

        {/* Live Availability Panel */}
        <div className="space-y-5">
          <div className="hub-card p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <CalendarCheck2 className="h-4 w-4 text-emerald-600" />
              Live Window Availability
            </div>

            {selectedResource && (
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 border border-slate-200/70">
                <img
                  src={selectedResource.image}
                  alt={selectedResource.name}
                  className="h-12 w-16 rounded-lg object-cover bg-slate-900 shrink-0"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{selectedResource.name}</p>
                  <p className="text-xs text-slate-500">{selectedResource.location}</p>
                </div>
              </div>
            )}

            {checkingAvail ? (
              <div className="flex items-center gap-2 text-xs text-slate-500 py-4">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                Checking date &amp; time conflicts...
              </div>
            ) : availError ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{availError}</span>
              </div>
            ) : availability ? (
              <div className="space-y-3">
                <div
                  className={`rounded-xl border p-3.5 text-xs flex items-start gap-2.5 ${
                    availability.canBook
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-rose-200 bg-rose-50 text-rose-800"
                  }`}
                >
                  {availability.canBook ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                  )}
                  <div>
                    <p className="font-bold">
                      {availability.canBook
                        ? `${availability.availableForWindow} unit(s) available for this window`
                        : "Conflict / Insufficient Stock"}
                    </p>
                    {availability.reason && <p className="mt-1">{availability.reason}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/70">
                    <span className="text-slate-500">Total Capacity</span>
                    <p className="mt-0.5 font-mono text-base font-bold text-slate-900">
                      {availability.totalQuantity}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/70">
                    <span className="text-slate-500">Reserved in Window</span>
                    <p className="mt-0.5 font-mono text-base font-bold text-orange-600">
                      {availability.committedUnits}
                    </p>
                  </div>
                </div>

                {availability.pendingUnits > 0 && (
                  <p className="text-[11px] text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
                    Note: {availability.pendingUnits} unit(s) also have Pending requests overlapping this window.
                  </p>
                )}

                {availability.conflictingBookings.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Overlapping Reservations
                    </p>
                    {availability.conflictingBookings.map((c) => (
                      <div
                        key={c._id}
                        className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600 border border-slate-200/70"
                      >
                        <div className="flex justify-between font-semibold text-slate-800">
                          <span className="font-mono text-emerald-700">{c.bookingReference}</span>
                          <span>×{c.quantity} ({c.status})</span>
                        </div>
                        <p className="mt-0.5">
                          {formatShortDate(c.startDate)} → {formatShortDate(c.endDate)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function NewBookingPage() {
  return (
    <Suspense fallback={<div className="hub-card p-8 animate-pulse h-96" />}>
      <NewBookingFormInner />
    </Suspense>
  );
}
