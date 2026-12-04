"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ResourceForm from "@/components/resources/ResourceForm";

export default function NewResourcePage() {
  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <Link
        href="/resources"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Resource Catalogue
      </Link>

      <div className="hub-card p-6 sm:p-8">
        <div className="mb-6 pb-4 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-900">Register Campus Resource</h2>
          <p className="mt-1 text-sm text-slate-500">
            Add equipment, lab instruments, or reservable rooms to the CampusHub inventory.
          </p>
        </div>
        <ResourceForm />
      </div>
    </div>
  );
}
