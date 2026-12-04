"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Download, AlertTriangle, TrendingUp, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import { IAnalyticsDTO } from "@/types";
import { DashboardSkeleton } from "@/components/common/EmptyState";
import { downloadCsv, formatShortDate } from "@/lib/format";

const COLORS = ["#059669", "#0EA5E9", "#F97316", "#8B5CF6", "#14B8A6", "#F59E0B", "#6366F1", "#64748B"];

export default function AnalyticsPage() {
  const [data, setData] = useState<IAnalyticsDTO | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/analytics", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to load analytics");
      setData(json.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load analytics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) return <DashboardSkeleton />;
  if (!data) return null;

  const { summary } = data;

  const handleExportReport = () => {
    downloadCsv(
      `campushub-analytics-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Category", "Resources", "Total Units", "Available Units", "Total Bookings"],
      data.categoryDistribution.map((c) => [
        c.category,
        c.resources,
        c.totalUnits,
        c.availableUnits,
        c.bookings,
      ])
    );
    toast.success("Analytics report exported as CSV");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Campus Resource Utilization Report</h2>
          <p className="text-xs text-slate-500">
            Live MongoDB aggregation across bookings, category inventory, and overdue returns
          </p>
        </div>
        <button type="button" onClick={handleExportReport} className="hub-btn-primary">
          <Download className="h-4 w-4" />
          Export Report CSV
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="hub-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Fleet Utilization</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{summary.utilizationRate}%</p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.totalUnits - summary.availableUnits} of {summary.totalUnits} units deployed
          </p>
        </div>

        <div className="hub-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Pending Approval</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-amber-700">{summary.pendingRequests}</p>
          <p className="mt-1 text-xs text-slate-500">{summary.approvedBookings} approved upcoming</p>
        </div>

        <div className="hub-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Completed Loans</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">{summary.completedBookings}</p>
          <p className="mt-1 text-xs text-slate-500">Successfully checked in</p>
        </div>

        <div className="hub-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Overdue Returns</span>
            <AlertTriangle className="h-4 w-4 text-orange-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-orange-700">{summary.overdueReturns}</p>
          <p className="mt-1 text-xs text-slate-500">Loans past return deadline</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Monthly Trend */}
        <div className="hub-card p-6">
          <h3 className="text-base font-bold text-slate-900">Monthly Booking Trends</h3>
          <p className="text-xs text-slate-500 mb-4">Requests vs Completed returns across 6 months</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthlyBookings}>
                <defs>
                  <linearGradient id="bookingsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="bookings"
                  name="Total Bookings"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#bookingsFill)"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#0EA5E9"
                  strokeWidth={2}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Most Booked Resources */}
        <div className="hub-card p-6">
          <h3 className="text-base font-bold text-slate-900">Most Booked Resources</h3>
          <p className="text-xs text-slate-500 mb-4">Total reservation count and units requested</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topResources} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: "#64748B", fontSize: 12 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={130}
                  tick={{ fill: "#334155", fontSize: 11 }}
                />
                <Tooltip />
                <Bar dataKey="bookingCount" name="Bookings" fill="#0F172A" radius={[0, 6, 6, 0]} />
                <Bar dataKey="totalBookedUnits" name="Units Booked" fill="#10B981" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Distribution */}
        <div className="hub-card p-6">
          <h3 className="text-base font-bold text-slate-900">Category-wise Bookings &amp; Stock</h3>
          <p className="text-xs text-slate-500 mb-4">Bookings distribution by equipment category</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.categoryDistribution}
                  dataKey="bookings"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={95}
                  paddingAngle={3}
                >
                  {data.categoryDistribution.map((entry, idx) => (
                    <Cell key={entry.category} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Breakdown */}
        <div className="hub-card p-6">
          <h3 className="text-base font-bold text-slate-900">Booking Lifecycle Breakdown</h3>
          <p className="text-xs text-slate-500 mb-4">Current count across all reservation states</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.statusBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="status" tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} />
                <Tooltip />
                <Bar dataKey="count" name="Bookings" fill="#0EA5E9" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Overdue Returns Table */}
      <div className="hub-card p-6">
        <h3 className="text-base font-bold text-slate-900 mb-1">Overdue Returns Watchlist</h3>
        <p className="text-xs text-slate-500 mb-4">
          Active issued bookings that have passed their expected return date
        </p>
        {data.overdueBookings.length === 0 ? (
          <p className="text-sm text-emerald-700 font-medium py-4">
            Zero overdue returns — all issued campus assets are within schedule.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <th className="pb-3 pr-4">Reference</th>
                  <th className="pb-3 pr-4">Resource</th>
                  <th className="pb-3 pr-4">Custodian</th>
                  <th className="pb-3 pr-4">Due Date</th>
                  <th className="pb-3 text-right">Units Pending</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.overdueBookings.map((b) => {
                  const resObj = typeof b.resource === "object" ? b.resource : null;
                  return (
                    <tr key={b._id}>
                      <td className="py-3 pr-4 font-mono text-xs font-bold text-orange-700">
                        {b.bookingReference}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-slate-900">
                        {resObj?.name || "Resource"}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {b.requesterName} ({b.requesterPhone})
                      </td>
                      <td className="py-3 pr-4 text-xs font-semibold text-orange-700">
                        {formatShortDate(b.expectedReturnDate || b.endDate)}
                      </td>
                      <td className="py-3 text-right font-mono font-bold text-slate-900">
                        {b.issuedQuantity - b.returnedQuantity}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
