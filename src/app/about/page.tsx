import React from "react";
import Link from "next/link";
import {
  Boxes,
  CalendarCheck2,
  ShieldCheck,
  RotateCcw,
  BarChart3,
  History,
  UserCheck,
  ExternalLink,
} from "lucide-react";
import CampusHubLogo from "@/components/layout/CampusHubLogo";

export default function AboutPage() {
  const highlights = [
    {
      icon: Boxes,
      title: "Centralized Resource Inventory",
      desc: "Tracks campus laptops, cameras, lab kits, projectors, sports gear, and meeting rooms with live unit stock and specifications.",
    },
    {
      icon: ShieldCheck,
      title: "Server-Side Conflict Prevention",
      desc: "Validates overlapping Approved and Issued reservation windows on the server to prevent double bookings and over-allocation.",
    },
    {
      icon: CalendarCheck2,
      title: "Multi-View Schedule Calendar",
      desc: "Interactive Day, Week, and Month views color-coded by booking lifecycle status with instant detail modals.",
    },
    {
      icon: RotateCcw,
      title: "Partial & Full Return Inspections",
      desc: "Logs physical return quantities, condition grades, and coordinator notes while automatically restocking inventory.",
    },
    {
      icon: History,
      title: "Immutable Audit Ledger",
      desc: "Chronological activity log across resource updates, booking approvals, check-outs, and returns with one-click CSV export.",
    },
    {
      icon: BarChart3,
      title: "Real-Time Analytics",
      desc: "Aggregates MongoDB Atlas data into monthly trends, category distributions, utilization metrics, and overdue alerts.",
    },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="rounded-2xl bg-navy-950 p-8 text-white shadow-xl">
        <CampusHubLogo />
        <h2 className="mt-6 text-2xl sm:text-3xl font-extrabold tracking-tight">
          CampusHub — Equipment &amp; Resource Booking Management System
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
          Built as a full-stack Next.js App Router portfolio application for Problem Statement 3
          (Equipment &amp; Resource Booking System). Designed to replace manual spreadsheets with
          real-time availability checking, structured approvals, and accountable return inspections.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-4 pt-5 border-t border-slate-800">
          <div className="flex items-center gap-2.5 rounded-xl bg-slate-900/90 px-4 py-2.5 ring-1 ring-slate-700">
            <UserCheck className="h-4 w-4 text-emerald-400" />
            <div className="text-xs">
              <span className="text-slate-400 block">Developer</span>
              <strong className="text-white font-semibold">Vidhi Mandaliya</strong>
            </div>
          </div>

          <a
            href="https://github.com/Vidhi2807/NextJSProject"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 transition"
          >
            GitHub Repository
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {highlights.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="hub-card p-5 space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
              <p className="text-xs leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="hub-card p-6">
        <h3 className="text-base font-bold text-slate-900">Technology Stack</h3>
        <div className="mt-4 flex flex-wrap gap-2">
          {[
            "Next.js App Router",
            "TypeScript",
            "React",
            "Tailwind CSS",
            "MongoDB Atlas",
            "Mongoose ODM",
            "Next.js API Route Handlers",
            "Zod Validation",
            "Recharts",
            "Lucide React",
            "Sonner Toasts",
            "Vercel",
          ].map((tech) => (
            <span
              key={tech}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
