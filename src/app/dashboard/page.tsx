"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Box, CheckCircle, CalendarCheck, Clock, ArrowRight, MapPin } from "lucide-react";
import { BookingItem, ResourceItem } from "@/types";
import { BookingStatusBadge, ResourceStatusBadge } from "@/components/common/StatusBadge";

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function DashboardPage() {
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError(null);

      const [resResponse, bookResponse] = await Promise.all([
        fetch("/api/resources", { cache: "no-store" }),
        fetch("/api/bookings", { cache: "no-store" }),
      ]);

      const [resJson, bookJson] = await Promise.all([resResponse.json(), bookResponse.json()]);

      if (!resResponse.ok || !resJson.success) {
        throw new Error(resJson.error || "Failed to fetch resources");
      }
      if (!bookResponse.ok || !bookJson.success) {
        throw new Error(bookJson.error || "Failed to fetch bookings");
      }

      setResources(resJson.data);
      setBookings(bookJson.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 rounded bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-xl bg-white border border-slate-200" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-72 rounded-xl bg-white border border-slate-200" />
          <div className="h-72 rounded-xl bg-white border border-slate-200" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-white p-6 text-center shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Unable to Load Dashboard</h2>
        <p className="mt-1 text-sm text-rose-600">{error}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const totalResources = resources.length;
  const availableResources = resources.filter(
    (item) => item.availabilityStatus !== "Unavailable" && item.quantity > 0
  ).length;
  const totalBookings = bookings.length;
  const pendingBookings = bookings.filter((item) => item.status === "Pending").length;

  const stats = [
    {
      label: "Total Resources",
      value: totalResources,
      icon: Box,
      iconClass: "bg-blue-50 text-blue-600",
      href: "/resources",
    },
    {
      label: "Available Resources",
      value: availableResources,
      icon: CheckCircle,
      iconClass: "bg-emerald-50 text-emerald-600",
      href: "/resources",
    },
    {
      label: "Total Bookings",
      value: totalBookings,
      icon: CalendarCheck,
      iconClass: "bg-sky-50 text-sky-600",
      href: "/bookings",
    },
    {
      label: "Pending Bookings",
      value: pendingBookings,
      icon: Clock,
      iconClass: "bg-amber-50 text-amber-600",
      href: "/bookings?status=Pending",
    },
  ];

  const recentResources = resources.slice(0, 5);
  const recentBookings = bookings.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Overview of campus resources, availability, and student booking requests.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/resources"
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            Browse Resources
          </Link>
          <Link
            href="/bookings"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition"
          >
            Manage Bookings
          </Link>
        </div>
      </div>

      {/* 4 Simple Statistic Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-blue-200 hover:shadow transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">{stat.label}</span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${stat.iconClass}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">{stat.value}</p>
            </Link>
          );
        })}
      </div>

      {/* Recently Added Resources & Recent Bookings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recently Added Resources */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Recently Added Resources</h2>
            <Link
              href="/resources"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentResources.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No resources added yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentResources.map((item) => (
                <div key={item._id} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-11 w-14 rounded-lg border border-slate-200 object-cover bg-slate-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                      <p className="flex items-center gap-1 truncate text-xs text-slate-500">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {item.location} · Qty: {item.quantity}
                      </p>
                    </div>
                  </div>
                  <ResourceStatusBadge status={item.availabilityStatus} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Bookings */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Recent Bookings</h2>
            <Link
              href="/bookings"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentBookings.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No bookings submitted yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentBookings.map((booking) => {
                const resourceObj =
                  typeof booking.resource === "object" ? booking.resource : null;
                return (
                  <div key={booking._id} className="flex items-center justify-between gap-3 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {resourceObj?.name || "Resource"} (×{booking.quantity})
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {booking.studentName} · {formatDate(booking.bookingDate)} →{" "}
                        {formatDate(booking.returnDate)}
                      </p>
                    </div>
                    <BookingStatusBadge status={booking.status} />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
