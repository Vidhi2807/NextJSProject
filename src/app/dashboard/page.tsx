"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Boxes,
  CheckCircle2,
  CalendarCheck2,
  Clock,
  PackageCheck,
  AlertTriangle,
  ArrowUpRight,
  Check,
  X,
  TrendingUp,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { toast } from "sonner";
import { IAnalyticsDTO, IBookingDTO, IResourceDTO } from "@/types";
import { BookingStatusBadge, ResourceStatusBadge } from "@/components/common/StatusBadge";
import { DashboardSkeleton } from "@/components/common/EmptyState";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { formatShortDate } from "@/lib/format";

const CHART_COLORS = [
  "#059669",
  "#0EA5E9",
  "#F97316",
  "#8B5CF6",
  "#14B8A6",
  "#F59E0B",
  "#6366F1",
  "#64748B",
];

export default function DashboardPage() {
  const [data, setData] = useState<IAnalyticsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<IBookingDTO | null>(null);

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/analytics", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to load dashboard data");
      }
      setData(json.data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load dashboard";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleBookingDecision = async (bookingId: string, action: "approve" | "reject") => {
    try {
      setActingId(bookingId);
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          managerNotes:
            action === "approve"
              ? "Approved via CampusHub Dashboard"
              : "Declined from Dashboard review queue",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || `Could not ${action} booking`);
      }
      toast.success(json.message || `Booking ${action}d`);
      setRejectTarget(null);
      await fetchAnalytics();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    } finally {
      setActingId(null);
    }
  };

  if (loading) return <DashboardSkeleton />;

  if (error || !data) {
    return (
      <div className="hub-card p-8 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-orange-500" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">Unable to Load Dashboard</h2>
        <p className="mt-1 text-sm text-slate-600">{error || "Database connection unavailable."}</p>
        <p className="mt-2 text-xs text-slate-500">
          Ensure <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">MONGODB_URI</code> is
          configured in <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">.env.local</code>.
        </p>
        <button type="button" onClick={fetchAnalytics} className="hub-btn-primary mt-5">
          <RefreshCw className="h-4 w-4" />
          Retry Connection
        </button>
      </div>
    );
  }

  const { summary } = data;

  const kpis = [
    {
      label: "Total Resources",
      value: summary.totalResources,
      sub: `${summary.totalUnits} total inventory units`,
      icon: Boxes,
      tone: "bg-slate-900 text-white",
      href: "/resources",
    },
    {
      label: "Available Resources",
      value: summary.availableResources,
      sub: `${summary.availableUnits} units ready on shelf`,
      icon: CheckCircle2,
      tone: "bg-emerald-50 text-emerald-700",
      href: "/resources?availability=Available",
    },
    {
      label: "Total Bookings",
      value: summary.totalBookings,
      sub: `${summary.utilizationRate}% fleet utilization`,
      icon: CalendarCheck2,
      tone: "bg-teal-50 text-teal-700",
      href: "/bookings",
    },
    {
      label: "Pending Requests",
      value: summary.pendingRequests,
      sub: summary.pendingRequests > 0 ? "Awaiting coordinator review" : "Review queue clear",
      icon: Clock,
      tone:
        summary.pendingRequests > 0
          ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
          : "bg-slate-100 text-slate-600",
      href: "/bookings?status=Pending",
    },
    {
      label: "Currently Issued",
      value: summary.currentlyIssuedBookings,
      sub: `${summary.currentlyIssuedUnits} unit(s) checked out`,
      icon: PackageCheck,
      tone: "bg-sky-50 text-sky-700",
      href: "/returns",
    },
    {
      label: "Overdue Returns",
      value: summary.overdueReturns,
      sub: summary.overdueReturns > 0 ? "Immediate follow-up needed" : "All loans on schedule",
      icon: AlertTriangle,
      tone:
        summary.overdueReturns > 0
          ? "bg-orange-50 text-orange-700 ring-1 ring-orange-200"
          : "bg-emerald-50 text-emerald-700",
      href: "/returns",
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} href={kpi.href} className="hub-card-hover p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-extrabold tracking-tight text-slate-900">
                  {kpi.value}
                </div>
                <p className="mt-1 text-[11px] font-medium text-slate-500">{kpi.sub}</p>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="hub-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Monthly Booking Analytics</h2>
              <p className="text-xs text-slate-500">
                Reservation volume, active check-outs, and completed returns over 6 months
              </p>
            </div>
            <Link
              href="/analytics"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Full Report <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlyBookings} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "#64748B", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#64748B", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E2E8F0",
                    boxShadow: "0 10px 25px -5px rgba(15,23,42,0.08)",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="bookings" name="Total Bookings" fill="#0F172A" radius={[6, 6, 0, 0]} />
                <Bar dataKey="issued" name="Issued" fill="#F97316" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="hub-card p-6 flex flex-col">
          <div className="mb-3">
            <h2 className="text-base font-bold text-slate-900">Category Distribution</h2>
            <p className="text-xs text-slate-500">Campus inventory spread across departments</p>
          </div>
          {data.categoryDistribution.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
              No categorized resources yet
            </div>
          ) : (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.categoryDistribution}
                      dataKey="totalUnits"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {data.categoryDistribution.map((entry, idx) => (
                        <Cell key={entry.category} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #E2E8F0",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                {data.categoryDistribution.slice(0, 6).map((cat, idx) => (
                  <div key={cat.category} className="flex items-center justify-between gap-1.5 truncate">
                    <span className="flex items-center gap-1.5 truncate text-slate-600">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span className="truncate">{cat.category}</span>
                    </span>
                    <span className="font-mono font-semibold text-slate-800">{cat.totalUnits}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Pending Requests + Top Resources */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Pending Booking Requests */}
        <div className="hub-card p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Pending Booking Requests</h2>
              <p className="text-xs text-slate-500">Approve or decline incoming reservation requests</p>
            </div>
            <Link
              href="/bookings?status=Pending"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              View All
            </Link>
          </div>

          {data.pendingBookings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
              <p className="mt-2 text-sm font-semibold text-slate-800">All Caught Up</p>
              <p className="text-xs text-slate-500">There are no pending requests waiting for approval.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.pendingBookings.map((b) => {
                const resObj = typeof b.resource === "object" ? b.resource : null;
                return (
                  <div
                    key={b._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-emerald-700">
                          {b.bookingReference}
                        </span>
                        <BookingStatusBadge status={b.status} />
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                        {resObj?.name || "Resource"} · {b.quantity} unit(s)
                      </p>
                      <p className="text-xs text-slate-500">
                        {b.requesterName} ({b.department}) · {formatShortDate(b.startDate)} →{" "}
                        {formatShortDate(b.endDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={actingId === b._id}
                        onClick={() => handleBookingDecision(b._id, "approve")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={actingId === b._id}
                        onClick={() => setRejectTarget(b)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Most Frequently Booked Resources */}
        <div className="hub-card p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Most Frequently Booked</h2>
              <p className="text-xs text-slate-500">Top high-demand equipment and campus spaces</p>
            </div>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          {data.topResources.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No booking activity recorded yet.</p>
          ) : (
            <div className="space-y-3.5">
              {data.topResources.map((item) => {
                const maxBookings = Math.max(1, data.topResources[0]?.bookingCount || 1);
                const barWidth = Math.max(8, Math.round((item.bookingCount / maxBookings) * 100));
                return (
                  <Link
                    key={item._id}
                    href={`/resources/${item._id}`}
                    className="block rounded-xl p-2.5 hover:bg-slate-50 transition"
                  >
                    <div className="flex items-center justify-between text-sm">
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 truncate block">{item.name}</span>
                        <span className="text-xs text-slate-500">
                          {item.resourceCode} · {item.category}
                        </span>
                      </div>
                      <div className="text-right shrink-0 ml-3">
                        <span className="font-mono text-xs font-bold text-emerald-700">
                          {item.bookingCount} bookings
                        </span>
                        <span className="block text-[11px] text-slate-500">
                          {item.totalBookedUnits} units total
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Recent Bookings + Recently Added Resources */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="hub-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Booking Activity</h2>
              <p className="text-xs text-slate-500">Latest reservations across campus</p>
            </div>
            <Link href="/bookings" className="text-xs font-semibold text-emerald-700 hover:underline">
              Manage Bookings
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="pb-3 pr-4">Reference</th>
                  <th className="pb-3 pr-4">Resource</th>
                  <th className="pb-3 pr-4">Requester</th>
                  <th className="pb-3 pr-4">Dates</th>
                  <th className="pb-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentBookings.map((b) => {
                  const resObj = typeof b.resource === "object" ? b.resource : null;
                  return (
                    <tr key={b._id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-emerald-700">
                        {b.bookingReference}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        {resObj?.name || "Resource"}
                        <span className="ml-1.5 text-xs text-slate-500">×{b.quantity}</span>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        <div>{b.requesterName}</div>
                        <div className="text-[11px] text-slate-400">{b.department}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatShortDate(b.startDate)} – {formatShortDate(b.endDate)}
                      </td>
                      <td className="py-3 text-right">
                        <BookingStatusBadge status={b.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="hub-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recently Added</h2>
              <p className="text-xs text-slate-500">Newest inventory items</p>
            </div>
            <Sparkles className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="space-y-3">
            {data.recentResources.map((r: IResourceDTO) => (
              <Link
                key={r._id}
                href={`/resources/${r._id}`}
                className="flex items-center gap-3 rounded-xl border border-slate-100 p-2.5 hover:border-emerald-200 hover:bg-emerald-50/30 transition"
              >
                <img
                  src={r.image}
                  alt={r.name}
                  className="h-12 w-16 rounded-lg object-cover bg-slate-900 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{r.name}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {r.category} · {r.availableQuantity}/{r.totalQuantity} avail
                  </p>
                </div>
                <ResourceStatusBadge status={r.status} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title="Reject Booking Request?"
        description={
          rejectTarget
            ? `Are you sure you want to reject ${rejectTarget.bookingReference} requested by ${rejectTarget.requesterName}?`
            : ""
        }
        confirmLabel="Reject Request"
        variant="danger"
        loading={actingId === rejectTarget?._id}
        onCancel={() => setRejectTarget(null)}
        onConfirm={() => rejectTarget && handleBookingDecision(rejectTarget._id, "reject")}
      />
    </div>
  );
}
