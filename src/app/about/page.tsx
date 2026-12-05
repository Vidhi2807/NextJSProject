import React from "react";
import { Layers, User, Code2, ExternalLink } from "lucide-react";

export default function AboutPage() {
  const technologies = [
    "Next.js (App Router)",
    "TypeScript",
    "React",
    "Tailwind CSS",
    "MongoDB Atlas",
    "Mongoose",
    "Next.js API Route Handlers",
    "Lucide React Icons",
  ];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">About CampusHub</h1>
        <p className="mt-1 text-sm text-slate-500">
          Project details, technology stack, and developer attribution.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              CampusHub – Equipment &amp; Resource Booking Management System
            </h2>
            <p className="text-xs text-slate-500">College Next.js Portfolio Assignment</p>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-slate-600">
          CampusHub is a full-stack web application designed to help colleges manage shared
          equipment and campus resources—such as laptops, DSLR cameras, projectors, laboratory
          kits, meeting rooms, and sports gear. Students and faculty can browse available items,
          submit booking requests with date and quantity validation, and track approval statuses
          from a clean dashboard.
        </p>

        <div className="pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-3">
            <Code2 className="h-4 w-4 text-blue-600" />
            Technologies Used
          </div>
          <div className="flex flex-wrap gap-2">
            {technologies.map((tech) => (
              <span
                key={tech}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <User className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Developed By</p>
              <p className="text-sm font-semibold text-slate-900">Vidhi Mandaliya</p>
            </div>
          </div>

          <a
            href="https://github.com/Vidhi2807/NextJSProject.git"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            GitHub Repository
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
