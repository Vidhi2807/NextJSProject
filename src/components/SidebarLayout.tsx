"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Box,
  CalendarCheck,
  Info,
  Layers,
  Menu,
  X,
} from "lucide-react";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/resources", label: "Resources", icon: Box },
  { href: "/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/about", label: "About", icon: Info },
];

export default function SidebarLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderLinks = (onSelect?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {NAV_LINKS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onSelect}
            className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "bg-blue-50 text-blue-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Icon className={`h-4 w-4 ${active ? "text-blue-600" : "text-slate-400"}`} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const brandBlock = (
    <Link href="/dashboard" className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
        <Layers className="h-5 w-5" />
      </div>
      <div>
        <span className="block text-base font-bold leading-none text-slate-900">CampusHub</span>
        <span className="mt-0.5 block text-[11px] text-slate-500">Resource Booking</span>
      </div>
    </Link>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center px-5 border-b border-slate-200">{brandBlock}</div>
        {renderLinks()}
        <div className="border-t border-slate-200 p-4 text-xs text-slate-500">
          <p className="font-semibold text-slate-700">CampusHub</p>
          <p className="mt-0.5">Developed by Vidhi Mandaliya</p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative flex h-full w-64 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between px-5 border-b border-slate-200">
              {brandBlock}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks(() => setMobileMenuOpen(false))}
            <div className="border-t border-slate-200 p-4 text-xs text-slate-500">
              <p className="font-semibold text-slate-700">CampusHub</p>
              <p className="mt-0.5">Developed by Vidhi Mandaliya</p>
            </div>
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex flex-1 flex-col md:pl-64 min-w-0">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 md:hidden">
          {brandBlock}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-8 max-w-6xl w-full mx-auto">{children}</main>

        <footer className="border-t border-slate-200 bg-white px-4 py-3.5 sm:px-8 text-xs text-slate-500">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>CampusHub — Equipment &amp; Resource Booking Management System</span>
            <span>
              Developed by <strong className="text-slate-700">Vidhi Mandaliya</strong>
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
