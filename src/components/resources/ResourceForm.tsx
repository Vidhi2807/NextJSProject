"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save, Loader2, Image as ImageIcon } from "lucide-react";
import {
  IResourceDTO,
  RESOURCE_CATEGORIES,
  RESOURCE_STATUSES,
  ResourceCategory,
  ResourceStatus,
} from "@/types";

const PRESET_IMAGES: Array<{ label: string; url: string }> = [
  { label: "Laptop", url: "/images/resources/laptop.svg" },
  { label: "Camera", url: "/images/resources/camera.svg" },
  { label: "Projector", url: "/images/resources/projector.svg" },
  { label: "Lab Kit", url: "/images/resources/lab.svg" },
  { label: "Robotics", url: "/images/resources/robotics.svg" },
  { label: "Conference Room", url: "/images/resources/room.svg" },
  { label: "Audio System", url: "/images/resources/audio.svg" },
  { label: "Sports Kit", url: "/images/resources/sports.svg" },
  { label: "Power Station", url: "/images/resources/power.svg" },
  { label: "Media Studio", url: "/images/resources/studio.svg" },
];

interface ResourceFormProps {
  initialData?: IResourceDTO;
  onSuccess?: (resource: IResourceDTO) => void;
  onCancel?: () => void;
}

export default function ResourceForm({ initialData, onSuccess, onCancel }: ResourceFormProps) {
  const router = useRouter();
  const isEditing = Boolean(initialData?._id);

  const [name, setName] = useState(initialData?.name || "");
  const [resourceCode, setResourceCode] = useState(initialData?.resourceCode || "");
  const [category, setCategory] = useState<ResourceCategory>(initialData?.category || "Laptops");
  const [location, setLocation] = useState(initialData?.location || "");
  const [totalQuantity, setTotalQuantity] = useState(initialData?.totalQuantity ?? 1);
  const [availableQuantity, setAvailableQuantity] = useState(
    initialData?.availableQuantity ?? initialData?.totalQuantity ?? 1
  );
  const [status, setStatus] = useState<ResourceStatus>(initialData?.status || "Available");
  const [image, setImage] = useState(initialData?.image || "/images/resources/laptop.svg");
  const [description, setDescription] = useState(initialData?.description || "");
  const [specifications, setSpecifications] = useState(initialData?.specifications || "");
  const [usageInstructions, setUsageInstructions] = useState(initialData?.usageInstructions || "");
  const [maintenanceNotes, setMaintenanceNotes] = useState(initialData?.maintenanceNotes || "");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (availableQuantity > totalQuantity) {
      toast.error("Available quantity cannot exceed total quantity.");
      return;
    }

    try {
      setSubmitting(true);
      const endpoint = isEditing ? `/api/resources/${initialData!._id}` : "/api/resources";
      const method = isEditing ? "PUT" : "POST";

      const payload = {
        name: name.trim(),
        ...(resourceCode.trim() ? { resourceCode: resourceCode.trim().toUpperCase() } : {}),
        category,
        location: location.trim(),
        totalQuantity: Number(totalQuantity),
        availableQuantity: Number(availableQuantity),
        status,
        image: image.trim(),
        description: description.trim(),
        specifications: specifications.trim(),
        usageInstructions: usageInstructions.trim(),
        maintenanceNotes: maintenanceNotes.trim(),
      };

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to save resource");
      }

      toast.success(json.message || (isEditing ? "Resource updated" : "Resource added"));
      if (onSuccess) {
        onSuccess(json.data);
      } else {
        router.push("/resources");
        router.refresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save resource");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Resource Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., NovaBook Pro Laptop"
            className="hub-input"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Unique Resource ID (Optional — auto-generated if blank)
          </label>
          <input
            type="text"
            value={resourceCode}
            onChange={(e) => setResourceCode(e.target.value.toUpperCase())}
            placeholder="e.g., RES-LAP-105"
            className="hub-input font-mono uppercase"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Category *
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ResourceCategory)}
            className="hub-input"
          >
            {RESOURCE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Campus Location *
          </label>
          <input
            type="text"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g., Innovation Block, Lab 204"
            className="hub-input"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Total Quantity *
          </label>
          <input
            type="number"
            min={1}
            max={10000}
            required
            value={totalQuantity}
            onChange={(e) => {
              const nextTotal = Math.max(1, Number(e.target.value) || 1);
              setTotalQuantity(nextTotal);
              if (!isEditing) setAvailableQuantity(nextTotal);
            }}
            className="hub-input"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Available Units *
            </label>
            <input
              type="number"
              min={0}
              max={totalQuantity}
              required
              value={availableQuantity}
              onChange={(e) => setAvailableQuantity(Math.max(0, Number(e.target.value) || 0))}
              className="hub-input"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ResourceStatus)}
              className="hub-input"
            >
              {RESOURCE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Image Selector & Custom URL */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <ImageIcon className="h-4 w-4 text-emerald-600" />
            Resource Thumbnail (Preset or Custom URL) *
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESET_IMAGES.map((preset) => (
            <button
              key={preset.url}
              type="button"
              onClick={() => setImage(preset.url)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border transition ${
                image === preset.url
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <input
            type="text"
            required
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder="https://... or /images/resources/laptop.svg"
            className="hub-input flex-1"
          />
          <img
            src={image || "/images/resources/laptop.svg"}
            alt="Preview"
            className="h-16 w-28 rounded-xl object-cover border border-slate-200 bg-slate-900 shrink-0"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
          Description *
        </label>
        <textarea
          rows={3}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Overview of capabilities, included accessories, and ideal academic use cases..."
          className="hub-input"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Technical Specifications
          </label>
          <textarea
            rows={3}
            value={specifications}
            onChange={(e) => setSpecifications(e.target.value)}
            placeholder="e.g., 32GB RAM | 1TB SSD | 4K 60fps | HDMI + USB-C"
            className="hub-input"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Usage Instructions &amp; Care
          </label>
          <textarea
            rows={3}
            value={usageInstructions}
            onChange={(e) => setUsageInstructions(e.target.value)}
            placeholder="Handling guidelines, return accessories checklist, safety rules..."
            className="hub-input"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
          Maintenance Notes
        </label>
        <input
          type="text"
          value={maintenanceNotes}
          onChange={(e) => setMaintenanceNotes(e.target.value)}
          placeholder="Calibration date, firmware version, or service notes"
          className="hub-input"
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
        {onCancel ? (
          <button type="button" onClick={onCancel} className="hub-btn-secondary">
            Cancel
          </button>
        ) : (
          <button type="button" onClick={() => router.back()} className="hub-btn-secondary">
            Cancel
          </button>
        )}
        <button type="submit" disabled={submitting} className="hub-btn-primary">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {isEditing ? "Save Changes" : "Create Resource"}
        </button>
      </div>
    </form>
  );
}
