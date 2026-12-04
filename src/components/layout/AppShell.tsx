"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Boxes,
  CalendarCheck2,
  CalendarDays,
  RotateCcw,
  History,
  BarChart3,
  Info,
  Menu,
  X,
  Plus,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import CampusHubLogo from "./CampusHubLogo";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/resources", label: "Resources", icon: Boxes },
  { href: "/bookings", label: "Bookings", icon: CalendarCheck2 },
  { href: "/calendar", label: "Availability Calendar", icon: CalendarDays },
  { href: "/returns", label: "Issue & Returns", icon: RotateCcw },
  { href: "/history", label: "Activity Ledger", icon: History },
  { href: "/analytics", label: "Analytics & Reports", icon: BarChart3 },
  { href: "/about", label: "About CampusHub", icon: Info },
];

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": {
    title: "Operations Dashboard",
    subtitle: "Live campus inventory, booking queue, and utilization metrics",
  },
  "/resources": {
    title: "Resource Catalogue",
    subtitle: "Manage campus hardware, labs, rooms, and stock availability",
  },
  "/resources/new": {
    title: "Add New Resource",
    subtitle: "Register equipment or a campus facility into CampusHub",
  },
  "/bookings": {
    title: "Booking Management",
    subtitle: "Review reservation requests, approvals, and conflict-free schedules",
  },
  "/bookings/new": {
    title: "New Booking Request",
    subtitle: "Check live date availability and submit a resource reservation",
  },
  "/calendar": {
    title: "Availability Calendar",
    subtitle: "Day, week, and month views of campus reservations",
  },
  "/returns": {
    title: "Issue & Return Desk",
    subtitle: "Hand over approved equipment, inspect returns, and track overdue items",
  },
  "/history": {
    title: "Activity & Audit Ledger",
    subtitle: "Chronological record of inventory, booking, and condition updates",
  },
  "/analytics": {
    title: "Analytics & Reports",
    subtitle: "Utilization trends, category demand, and overdue insights",
  },
  "/about": {
    title: "About CampusHub",
    subtitle: "Platform architecture, workflow guide, and project attribution",
  },
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const matchedHeader =
    ROUTE_TITLES[pathname] ||
    (pathname.startsWith("/resources/")
      ? { title: "Resource Details", subtitle: "Specifications, availability, and reservation history" }
      : { title: "CampusHub", subtitle: "Equipment & Resource Booking Management System" });

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
      <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Workspace
      </div>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href ||
          (item.href !== "/dashboard" && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
              isActive
                ? "bg-emerald-500/15 text-emerald-300 shadow-sm ring-1 ring-emerald-500/30"
                : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon
                className={`h-4 w-4 transition-colors ${
                  isActive ? "text-emerald-400" : "text-slate-400 group-hover:text-emerald-300"
                }`}
              />
              {item.label}
            </span>
            {isActive && <ChevronRight className="h-3.5 w-3.5 text-emerald-400" />}
          </Link>
        );
      })}
    </nav>
  );

  const renderSidebarFooter = () => (
    <div className="border-t border-slate-800/90 p-4">
      <Link
        href="/about"
        onClick={() => setMobileOpen(false)}
        className="block rounded-xl bg-slate-800/70 p-3.5 ring-1 ring-slate-700/70 hover:bg-slate-800 transition"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
          <Sparkles className="h-3.5 w-3.5" />
          CampusHub Platform
        </div>
        <p className="mt-1 text-xs text-slate-300">
          Developed by <span className="font-semibold text-white">Vidhi Mandaliya</span>
        </p>
        <p className="mt-0.5 text-[11px] text-slate-400">Next.js · MongoDB Atlas · TypeScript</p>
      </Link>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 bg-navy-950 border-r border-slate-800/80 z-30 w-[268px]">
        <div className="flex h-16 items-center px-5 border-b border-slate-800/80">
          <Link href="/dashboard">
            <CampusHubLogo />
          </Link>
        </div>
        {renderNavLinks()}
        {renderSidebarFooter()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col bg-navy-950 shadow-2xl">
            <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800">
              <CampusHubLogo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileOpen(false))}
            {renderSidebarFooter()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-[268px] min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base sm:text-lg font-bold tracking-tight text-slate-900">
                {matchedHeader.title}
              </h1>
              <p className="hidden sm:block truncate text-xs text-slate-500">
                {matchedHeader.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/resources/new"
              className="hidden sm:inline-flex hub-btn-secondary py-2 px-3.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5 text-emerald-600" />
              Add Resource
            </Link>
            <Link href="/bookings/new" className="hub-btn-primary py-2 px-3.5 text-xs sm:text-sm">
              <Plus className="h-4 w-4" />
              <span>New Booking</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        <footer className="border-t border-slate-200/80 bg-white/60 px-4 py-4 sm:px-8 text-xs text-slate-500">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>
              <strong className="font-semibold text-slate-700">CampusHub</strong> — Equipment &amp;
              Resource Booking Management System
            </span>
            <span>
              Designed &amp; Engineered by{" "}
              <strong className="font-semibold text-emerald-700">Vidhi Mandaliya</strong>
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
