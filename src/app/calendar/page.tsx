"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  MapPin,
  X,
  Boxes,
} from "lucide-react";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
} from "date-fns";
import { toast } from "sonner";
import { IBookingDTO, IResourceDTO } from "@/types";
import { BookingStatusBadge, ResourceStatusBadge } from "@/components/common/StatusBadge";
import { formatShortDate } from "@/lib/format";

type CalendarView = "month" | "week" | "day";

const EVENT_COLORS: Record<string, string> = {
  Pending: "bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200/80",
  Approved: "bg-teal-100 text-teal-900 border-teal-300 hover:bg-teal-200/80",
  Issued: "bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700",
  Completed: "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200",
  Rejected: "bg-rose-100 text-rose-800 border-rose-300 hover:bg-rose-200/80",
  Cancelled: "bg-zinc-100 text-zinc-600 border-zinc-300 hover:bg-zinc-200/80",
};

function bookingSpansDay(booking: IBookingDTO, day: Date): boolean {
  const dayStart = startOfDay(day).getTime();
  const bStart = startOfDay(new Date(booking.startDate)).getTime();
  const bEnd = startOfDay(new Date(booking.endDate)).getTime();
  return dayStart >= bStart && dayStart <= bEnd;
}

export default function AvailabilityCalendarPage() {
  const [view, setView] = useState<CalendarView>("month");
  const [cursorDate, setCursorDate] = useState<Date>(new Date());
  const [bookings, setBookings] = useState<IBookingDTO[]>([]);
  const [resources, setResources] = useState<IResourceDTO[]>([]);
  const [resourceFilter, setResourceFilter] = useState<string>("All");
  const [loading, setLoading] = useState(true);
  const [activeBooking, setActiveBooking] = useState<IBookingDTO | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [bRes, rRes] = await Promise.all([
        fetch("/api/bookings", { cache: "no-store" }),
        fetch("/api/resources", { cache: "no-store" }),
      ]);
      const [bJson, rJson] = await Promise.all([bRes.json(), rRes.json()]);
      if (bRes.ok && bJson.success) setBookings(bJson.data);
      if (rRes.ok && rJson.success) setResources(rJson.data);
    } catch {
      toast.error("Failed to load calendar data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredBookings = useMemo(() => {
    if (resourceFilter === "All") return bookings;
    return bookings.filter((b) => {
      const rId = typeof b.resource === "object" ? b.resource._id : b.resource;
      return rId === resourceFilter;
    });
  }, [bookings, resourceFilter]);

  const navigate = (dir: -1 | 1) => {
    if (view === "month") setCursorDate((d) => (dir === 1 ? addMonths(d, 1) : subMonths(d, 1)));
    else if (view === "week") setCursorDate((d) => (dir === 1 ? addDays(d, 7) : subDays(d, 7)));
    else setCursorDate((d) => (dir === 1 ? addDays(d, 1) : subDays(d, 1)));
  };

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursorDate), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursorDate), { weekStartsOn: 1 });
    const days: Date[] = [];
    let d = start;
    while (d <= end) {
      days.push(d);
      d = addDays(d, 1);
    }
    return days;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [cursorDate]);

  const headerLabel =
    view === "month"
      ? format(cursorDate, "MMMM yyyy")
      : view === "week"
      ? `${format(weekDays[0], "MMM d")} – ${format(weekDays[6], "MMM d, yyyy")}`
      : format(cursorDate, "EEEE, MMMM d, yyyy");

  const dayBookings = useMemo(
    () => filteredBookings.filter((b) => bookingSpansDay(b, cursorDate)),
    [filteredBookings, cursorDate]
  );

  return (
    <div className="space-y-6">
      {/* Calendar Toolbar */}
      <div className="hub-card p-4 sm:p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="p-2 text-slate-600 hover:bg-slate-50 rounded-l-xl"
              aria-label="Previous"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursorDate(new Date())}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 border-x border-slate-200"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => navigate(1)}
              className="p-2 text-slate-600 hover:bg-slate-50 rounded-r-xl"
              aria-label="Next"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <h2 className="text-base sm:text-lg font-bold text-slate-900">{headerLabel}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={resourceFilter}
            onChange={(e) => setResourceFilter(e.target.value)}
            className="hub-input sm:w-56 py-2"
            aria-label="Filter calendar by resource"
          >
            <option value="All">All Resources</option>
            {resources.map((r) => (
              <option key={r._id} value={r._id}>
                {r.name} ({r.availableQuantity}/{r.totalQuantity})
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            {(["day", "week", "month"] as CalendarView[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  view === v
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          <Link href="/bookings/new" className="hub-btn-primary py-2 text-xs">
            <Plus className="h-4 w-4" />
            Book Slot
          </Link>
        </div>
      </div>

      {/* Status Legend */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        {Object.entries(EVENT_COLORS).map(([status, cls]) => (
          <span
            key={status}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold ${cls}`}
          >
            {status}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-4">
        <div className="xl:col-span-3">
          {loading ? (
            <div className="hub-card h-[520px] animate-pulse bg-slate-100/60" />
          ) : view === "month" ? (
            <div className="hub-card overflow-hidden">
              <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold text-slate-500">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <div key={d} className="py-2.5">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
                {monthDays.map((day) => {
                  const events = filteredBookings.filter((b) => bookingSpansDay(b, day));
                  const inMonth = isSameMonth(day, cursorDate);
                  const isToday = isSameDay(day, new Date());

                  return (
                    <div
                      key={day.toISOString()}
                      onClick={() => {
                        setCursorDate(day);
                      }}
                      className={`min-h-[110px] p-2 transition cursor-pointer ${
                        inMonth ? "bg-white hover:bg-slate-50/70" : "bg-slate-50/60 text-slate-400"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            isToday
                              ? "bg-emerald-600 text-white"
                              : inMonth
                              ? "text-slate-700"
                              : "text-slate-400"
                          }`}
                        >
                          {format(day, "d")}
                        </span>
                        {events.length > 0 && (
                          <span className="text-[10px] font-semibold text-slate-400">
                            {events.length}
                          </span>
                        )}
                      </div>
                      <div className="space-y-1">
                        {events.slice(0, 3).map((ev) => {
                          const resObj = typeof ev.resource === "object" ? ev.resource : null;
                          return (
                            <button
                              key={ev._id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveBooking(ev);
                              }}
                              className={`w-full truncate rounded-md border px-1.5 py-0.5 text-left text-[10px] font-semibold transition ${
                                EVENT_COLORS[ev.status] || EVENT_COLORS.Pending
                              }`}
                            >
                              {resObj?.name || ev.bookingReference}
                            </button>
                          );
                        })}
                        {events.length > 3 && (
                          <p className="text-[10px] font-semibold text-emerald-700 pl-1">
                            +{events.length - 3} more
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : view === "week" ? (
            <div className="hub-card overflow-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                {weekDays.map((day) => {
                  const events = filteredBookings.filter((b) => bookingSpansDay(b, day));
                  const isToday = isSameDay(day, new Date());
                  return (
                    <div key={day.toISOString()} className="min-h-[360px] p-3 space-y-2.5">
                      <div className="pb-2 border-b border-slate-100 flex items-center justify-between">
                        <div>
                          <p className="text-[11px] font-semibold uppercase text-slate-400">
                            {format(day, "EEE")}
                          </p>
                          <p
                            className={`text-sm font-bold ${
                              isToday ? "text-emerald-600" : "text-slate-900"
                            }`}
                          >
                            {format(day, "MMM d")}
                          </p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          {events.length}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {events.length === 0 ? (
                          <p className="text-[11px] text-slate-400 pt-4 text-center">No bookings</p>
                        ) : (
                          events.map((ev) => {
                            const resObj = typeof ev.resource === "object" ? ev.resource : null;
                            return (
                              <button
                                key={ev._id}
                                type="button"
                                onClick={() => setActiveBooking(ev)}
                                className={`w-full rounded-xl border p-2 text-left text-xs transition ${
                                  EVENT_COLORS[ev.status] || EVENT_COLORS.Pending
                                }`}
                              >
                                <p className="font-bold truncate">{resObj?.name || "Resource"}</p>
                                <p className="text-[10px] opacity-80 truncate">{ev.requesterName}</p>
                                <p className="mt-1 font-mono text-[10px]">
                                  {ev.startTime}–{ev.endTime} · ×{ev.quantity}
                                </p>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="hub-card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  Schedule for {format(cursorDate, "MMMM d, yyyy")}
                </h3>
                <span className="text-xs font-semibold text-slate-500">
                  {dayBookings.length} reservation(s)
                </span>
              </div>
              {dayBookings.length === 0 ? (
                <div className="py-14 text-center text-sm text-slate-500">
                  No reservations scheduled on this date.
                </div>
              ) : (
                <div className="space-y-3">
                  {dayBookings.map((ev) => {
                    const resObj = typeof ev.resource === "object" ? ev.resource : null;
                    return (
                      <div
                        key={ev._id}
                        onClick={() => setActiveBooking(ev)}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 hover:border-emerald-300 hover:bg-emerald-50/20 cursor-pointer transition"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-emerald-700">
                              {ev.bookingReference}
                            </span>
                            <BookingStatusBadge status={ev.status} />
                          </div>
                          <h4 className="mt-1 font-bold text-slate-900">
                            {resObj?.name || "Resource"} (×{ev.quantity})
                          </h4>
                          <p className="text-xs text-slate-500">
                            {ev.requesterName} · {ev.department}
                          </p>
                        </div>
                        <div className="text-xs text-slate-600 sm:text-right">
                          <p className="flex items-center gap-1 sm:justify-end font-semibold">
                            <Clock className="h-3.5 w-3.5 text-emerald-600" />
                            {ev.startTime} – {ev.endTime}
                          </p>
                          <p className="flex items-center gap-1 sm:justify-end text-slate-400 mt-0.5">
                            <MapPin className="h-3.5 w-3.5" />
                            {resObj?.location || "Campus"}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Resource Availability Sidebar */}
        <div className="hub-card p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <Boxes className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">Resource Availability</h3>
          </div>
          <p className="text-xs text-slate-500">
            Current physical stock across CampusHub inventory:
          </p>
          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {resources.map((r) => (
              <div
                key={r._id}
                className="rounded-xl border border-slate-200/70 p-3 text-xs space-y-1.5 hover:border-emerald-200 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 truncate">{r.name}</span>
                  <ResourceStatusBadge status={r.status} />
                </div>
                <div className="flex items-center justify-between text-slate-500">
                  <span className="font-mono">{r.resourceCode}</span>
                  <span className="font-mono font-bold text-slate-800">
                    {r.availableQuantity}/{r.totalQuantity} avail
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Event Details Modal */}
      {activeBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setActiveBooking(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-emerald-700">
                  {activeBooking.bookingReference}
                </span>
                <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                  {typeof activeBooking.resource === "object"
                    ? activeBooking.resource.name
                    : "Booking"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveBooking(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span>Status</span>
                <BookingStatusBadge status={activeBooking.status} />
              </div>
              <div className="flex items-center justify-between">
                <span>Requester</span>
                <span className="font-semibold text-slate-900">{activeBooking.requesterName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Department</span>
                <span className="font-medium text-slate-800">{activeBooking.department}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Dates</span>
                <span className="font-semibold text-slate-900">
                  {formatShortDate(activeBooking.startDate)} →{" "}
                  {formatShortDate(activeBooking.endDate)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Time Window</span>
                <span className="font-mono">
                  {activeBooking.startTime} – {activeBooking.endTime}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Quantity</span>
                <span className="font-mono font-bold text-slate-900">
                  {activeBooking.quantity} unit(s)
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/70">
                <span className="font-semibold text-slate-800 block mb-1">Purpose</span>
                {activeBooking.purpose}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Link href="/bookings" className="hub-btn-primary text-xs py-2">
                Open in Bookings
              </Link>
              <button
                type="button"
                onClick={() => setActiveBooking(null)}
                className="hub-btn-secondary text-xs py-2"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
