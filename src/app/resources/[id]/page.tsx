"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarPlus,
  MapPin,
  Pencil,
  Trash2,
  Wrench,
  ClipboardList,
  Cpu,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { IBookingDTO, IResourceDTO } from "@/types";
import { BookingStatusBadge, ResourceStatusBadge } from "@/components/common/StatusBadge";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import ResourceForm from "@/components/resources/ResourceForm";
import { formatShortDate } from "@/lib/format";

interface ResourceDetailResponse extends IResourceDTO {
  bookings: IBookingDTO[];
}

export default function ResourceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [resource, setResource] = useState<ResourceDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadResource = useCallback(async () => {
    if (!params?.id) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/resources/${params.id}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Resource not found");
      }
      setResource(json.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load resource");
    } finally {
      setLoading(false);
    }
  }, [params?.id]);

  useEffect(() => {
    loadResource();
  }, [loadResource]);

  const handleDelete = async () => {
    if (!resource) return;
    try {
      setDeleting(true);
      const res = await fetch(`/api/resources/${resource._id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Could not delete resource");
      }
      toast.success("Resource removed from catalogue");
      router.push("/resources");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="hub-card p-8 animate-pulse space-y-4">
        <div className="h-6 w-48 bg-slate-200 rounded" />
        <div className="h-64 bg-slate-200 rounded-2xl" />
      </div>
    );
  }

  if (!resource) {
    return (
      <div className="hub-card p-8 text-center">
        <h2 className="text-lg font-bold text-slate-900">Resource Not Found</h2>
        <Link href="/resources" className="hub-btn-primary mt-4">
          Return to Catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/resources"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Resources
        </Link>

        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => setEditing(true)} className="hub-btn-secondary">
            <Pencil className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="hub-btn-danger"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
          <Link href={`/bookings/new?resourceId=${resource._id}`} className="hub-btn-primary">
            <CalendarPlus className="h-4 w-4" />
            Book This Resource
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="hub-card overflow-hidden lg:col-span-2">
          <div className="h-64 sm:h-72 bg-slate-900 relative">
            <img src={resource.image} alt={resource.name} className="h-full w-full object-cover" />
            <div className="absolute bottom-4 left-4 flex items-center gap-2">
              <span className="rounded-lg bg-slate-950/80 px-3 py-1 font-mono text-xs font-semibold text-emerald-300 backdrop-blur">
                {resource.resourceCode}
              </span>
              <span className="rounded-lg bg-white/95 px-3 py-1 text-xs font-semibold text-slate-800">
                {resource.category}
              </span>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">{resource.name}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  {resource.location}
                </p>
              </div>
              <ResourceStatusBadge status={resource.status} />
            </div>

            <p className="text-sm leading-relaxed text-slate-600">{resource.description}</p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <Cpu className="h-4 w-4 text-emerald-600" />
                  Specifications
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  {resource.specifications || "Standard campus configuration"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <ClipboardList className="h-4 w-4 text-emerald-600" />
                  Usage Instructions
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  {resource.usageInstructions || "Follow standard lab check-out guidelines."}
                </p>
              </div>
            </div>

            {resource.maintenanceNotes && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800">
                  <Wrench className="h-4 w-4" />
                  Maintenance &amp; Inspection Log
                </div>
                <pre className="mt-2 whitespace-pre-wrap font-sans text-xs text-amber-900">
                  {resource.maintenanceNotes}
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* Right Inventory Summary + History */}
        <div className="space-y-6">
          <div className="hub-card p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Live Inventory Snapshot</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-200/70">
                <span className="text-xs text-slate-500">Total Units</span>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {resource.totalQuantity}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-4 border border-emerald-200/70">
                <span className="text-xs text-emerald-700">Available Now</span>
                <p className="mt-1 text-2xl font-extrabold text-emerald-800">
                  {resource.availableQuantity}
                </p>
              </div>
            </div>
            <div className="text-xs text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
              <span>Last Condition Check</span>
              <span className="font-semibold text-slate-800">
                {resource.conditionSummary || "Good"}
              </span>
            </div>
          </div>

          <div className="hub-card p-6">
            <h3 className="text-base font-bold text-slate-900 mb-3">Reservation History</h3>
            {resource.bookings.length === 0 ? (
              <p className="text-xs text-slate-500">No bookings recorded for this resource yet.</p>
            ) : (
              <div className="space-y-3">
                {resource.bookings.slice(0, 6).map((b) => (
                  <div
                    key={b._id}
                    className="rounded-xl border border-slate-200/70 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-emerald-700">
                        {b.bookingReference}
                      </span>
                      <BookingStatusBadge status={b.status} />
                    </div>
                    <p className="font-medium text-slate-800">
                      {b.requesterName} · {b.quantity} unit(s)
                    </p>
                    <p className="text-slate-500">
                      {formatShortDate(b.startDate)} → {formatShortDate(b.endDate)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setEditing(false)}
          />
          <div className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">Edit {resource.name}</h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ResourceForm
              initialData={resource}
              onCancel={() => setEditing(false)}
              onSuccess={() => {
                setEditing(false);
                loadResource();
              }}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete Resource?"
        description={`Delete "${resource.name}" (${resource.resourceCode})? Active bookings will block deletion.`}
        confirmLabel="Delete Resource"
        variant="danger"
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
