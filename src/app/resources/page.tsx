"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  LayoutGrid,
  List,
  Plus,
  MapPin,
  Eye,
  Pencil,
  Trash2,
  CalendarPlus,
  Boxes,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { IResourceDTO, RESOURCE_CATEGORIES } from "@/types";
import { ResourceStatusBadge } from "@/components/common/StatusBadge";
import { CardGridSkeleton, EmptyState } from "@/components/common/EmptyState";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import ResourceForm from "@/components/resources/ResourceForm";

export default function ResourcesPage() {
  const [resources, setResources] = useState<IResourceDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [availability, setAvailability] = useState("All");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  const [editingResource, setEditingResource] = useState<IResourceDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IResourceDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchResources = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (category !== "All") params.set("category", category);
      if (availability !== "All") params.set("availability", availability);

      const res = await fetch(`/api/resources?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to fetch resources");
      }
      setResources(json.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load resources");
    } finally {
      setLoading(false);
    }
  }, [search, category, availability]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchResources();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchResources]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await fetch(`/api/resources/${deleteTarget._id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to delete resource");
      }
      toast.success(json.message || "Resource deleted");
      setDeleteTarget(null);
      await fetchResources();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete resource");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="hub-card p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by resource name, ID, location, or specs..."
                className="hub-input pl-10"
              />
            </div>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="hub-input sm:w-52"
              aria-label="Filter by category"
            >
              <option value="All">All Categories</option>
              {RESOURCE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="hub-input sm:w-44"
              aria-label="Filter by availability"
            >
              <option value="All">All Availability</option>
              <option value="Available">Available Now</option>
              <option value="Limited">Limited Stock</option>
              <option value="Unavailable">Out of Stock</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2.5">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === "grid"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === "table"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Table
              </button>
            </div>

            <Link href="/resources/new" className="hub-btn-primary">
              <Plus className="h-4 w-4" />
              Add Resource
            </Link>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <CardGridSkeleton />
      ) : resources.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title="No matching resources found"
          description="Try clearing your search filters or register a new campus resource."
          actionLabel="Add Resource"
          actionHref="/resources/new"
        />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {resources.map((r) => {
            const pct =
              r.totalQuantity > 0
                ? Math.round((r.availableQuantity / r.totalQuantity) * 100)
                : 0;

            return (
              <div key={r._id} className="hub-card-hover overflow-hidden flex flex-col">
                <div className="relative h-44 bg-slate-900 overflow-hidden">
                  <img src={r.image} alt={r.name} className="h-full w-full object-cover" />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="rounded-lg bg-slate-950/80 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-300 backdrop-blur">
                      {r.resourceCode}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3">
                    <ResourceStatusBadge status={r.status} />
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      {r.category}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      {r.availableQuantity}/{r.totalQuantity} units
                    </span>
                  </div>

                  <Link
                    href={`/resources/${r._id}`}
                    className="mt-2.5 text-base font-bold text-slate-900 hover:text-emerald-700 transition line-clamp-1"
                  >
                    {r.name}
                  </Link>

                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500 line-clamp-2">
                    {r.description}
                  </p>

                  <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{r.location}</span>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                      <span>Stock Readiness</span>
                      <span className="font-semibold text-slate-700">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct === 0
                            ? "bg-rose-500"
                            : pct <= 30
                            ? "bg-orange-500"
                            : "bg-emerald-500"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <Link
                      href={`/bookings/new?resourceId=${r._id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Book
                    </Link>

                    <div className="flex items-center gap-1">
                      <Link
                        href={`/resources/${r._id}`}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
                        title="View details"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setEditingResource(r)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-emerald-700 transition"
                        title="Edit resource"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(r)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                        title="Delete resource"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="hub-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Resource</th>
                  <th className="px-4 py-3.5">ID</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Location</th>
                  <th className="px-4 py-3.5">Stock</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {resources.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={r.image}
                          alt={r.name}
                          className="h-10 w-14 rounded-lg object-cover bg-slate-900 shrink-0"
                        />
                        <div>
                          <Link
                            href={`/resources/${r._id}`}
                            className="font-semibold text-slate-900 hover:text-emerald-700"
                          >
                            {r.name}
                          </Link>
                          <p className="text-xs text-slate-500 line-clamp-1 max-w-xs">
                            {r.specifications || r.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-emerald-700">
                      {r.resourceCode}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{r.category}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">{r.location}</td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-800">
                      {r.availableQuantity} / {r.totalQuantity}
                    </td>
                    <td className="px-4 py-3.5">
                      <ResourceStatusBadge status={r.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/bookings/new?resourceId=${r._id}`}
                          className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          Book
                        </Link>
                        <Link
                          href={`/resources/${r._id}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                          title="View"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setEditingResource(r)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(r)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setEditingResource(null)}
          />
          <div className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Edit Resource</h2>
                <p className="text-xs text-slate-500">
                  Update inventory counts, location, or maintenance status for {editingResource.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingResource(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ResourceForm
              initialData={editingResource}
              onCancel={() => setEditingResource(null)}
              onSuccess={() => {
                setEditingResource(null);
                fetchResources();
              }}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Resource?"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}" (${deleteTarget.resourceCode}) from CampusHub? Resources with active bookings cannot be deleted.`
            : ""
        }
        confirmLabel="Delete Resource"
        variant="danger"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
