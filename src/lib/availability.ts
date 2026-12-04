import mongoose from "mongoose";
import Booking from "@/models/Booking";
import Resource, { IResource } from "@/models/Resource";
import { ResourceCategory, ResourceStatus } from "@/types";

export function combineDateAndTime(dateInput: Date | string, timeStr = "00:00"): Date {
  const base = new Date(dateInput);
  const year = base.getUTCFullYear();
  const month = base.getUTCMonth();
  const day = base.getUTCDate();
  const [hh, mm] = timeStr.split(":").map((n) => parseInt(n, 10) || 0);
  return new Date(Date.UTC(year, month, day, hh, mm, 0, 0));
}

export function validateBookingWindow(
  startDateStr: string,
  endDateStr: string,
  startTime = "09:00",
  endTime = "17:00"
): { valid: boolean; error?: string; startDate: Date; endDate: Date; startDT: Date; endDT: Date } {
  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return {
      valid: false,
      error: "Invalid start date or return date provided.",
      startDate: new Date(),
      endDate: new Date(),
      startDT: new Date(),
      endDT: new Date(),
    };
  }

  const startDT = combineDateAndTime(startDate, startTime);
  const endDT = combineDateAndTime(endDate, endTime);

  if (endDT <= startDT) {
    return {
      valid: false,
      error: "Return date & time must be after the start date & time.",
      startDate,
      endDate,
      startDT,
      endDT,
    };
  }

  return { valid: true, startDate, endDate, startDT, endDT };
}

export interface AvailabilityResult {
  resourceId: string;
  resourceName: string;
  resourceStatus: ResourceStatus;
  totalQuantity: number;
  physicalAvailable: number;
  committedUnits: number;
  pendingUnits: number;
  availableForWindow: number;
  canBook: boolean;
  reason?: string;
  conflictingBookings: Array<{
    _id: string;
    bookingReference: string;
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    quantity: number;
    status: string;
    requesterName: string;
  }>;
}

/**
 * Checks date/time-window availability for a resource by summing overlapping
 * Approved and Issued reservations and comparing against totalQuantity.
 */
export async function checkResourceAvailability(
  resourceId: string,
  startDateStr: string,
  endDateStr: string,
  startTime = "09:00",
  endTime = "17:00",
  requestedQuantity = 1,
  excludeBookingId?: string
): Promise<AvailabilityResult> {
  if (!mongoose.Types.ObjectId.isValid(resourceId)) {
    throw new Error("Invalid resource ID format.");
  }

  const resource = await Resource.findById(resourceId).lean<IResource>();
  if (!resource) {
    throw new Error("Resource not found.");
  }

  const windowCheck = validateBookingWindow(startDateStr, endDateStr, startTime, endTime);
  if (!windowCheck.valid) {
    throw new Error(windowCheck.error);
  }

  if (resource.status === "Maintenance") {
    return {
      resourceId: String(resource._id),
      resourceName: resource.name,
      resourceStatus: resource.status,
      totalQuantity: resource.totalQuantity,
      physicalAvailable: resource.availableQuantity,
      committedUnits: resource.totalQuantity,
      pendingUnits: 0,
      availableForWindow: 0,
      canBook: false,
      reason: "This resource is currently undergoing maintenance and cannot be booked.",
      conflictingBookings: [],
    };
  }

  const query: Record<string, unknown> = {
    resource: new mongoose.Types.ObjectId(resourceId),
    status: { $in: ["Pending", "Approved", "Issued"] },
  };
  if (excludeBookingId && mongoose.Types.ObjectId.isValid(excludeBookingId)) {
    query._id = { $ne: new mongoose.Types.ObjectId(excludeBookingId) };
  }

  const activeBookings = await Booking.find(query).lean();

  let committedUnits = 0;
  let pendingUnits = 0;
  const conflictingBookings: AvailabilityResult["conflictingBookings"] = [];

  for (const b of activeBookings) {
    const bStart = combineDateAndTime(b.startDate, b.startTime || "09:00");
    const bEnd = combineDateAndTime(b.endDate, b.endTime || "17:00");

    const overlaps = windowCheck.startDT < bEnd && windowCheck.endDT > bStart;
    if (!overlaps) continue;

    const outstandingQty =
      b.status === "Issued"
        ? Math.max(0, (b.issuedQuantity || b.quantity) - (b.returnedQuantity || 0))
        : b.quantity;

    if (b.status === "Approved" || b.status === "Issued") {
      committedUnits += outstandingQty;
      conflictingBookings.push({
        _id: String(b._id),
        bookingReference: b.bookingReference,
        startDate: new Date(b.startDate).toISOString(),
        endDate: new Date(b.endDate).toISOString(),
        startTime: b.startTime || "09:00",
        endTime: b.endTime || "17:00",
        quantity: outstandingQty,
        status: b.status,
        requesterName: b.requesterName,
      });
    } else if (b.status === "Pending") {
      pendingUnits += b.quantity;
    }
  }

  const availableForWindow = Math.max(0, resource.totalQuantity - committedUnits);
  const canBook =
    requestedQuantity >= 1 &&
    requestedQuantity <= availableForWindow;

  let reason: string | undefined;
  if (!canBook) {
    reason =
      availableForWindow === 0
        ? "All units are already reserved during the selected date & time window."
        : `Only ${availableForWindow} unit(s) available for the selected dates (requested ${requestedQuantity}).`;
  }

  return {
    resourceId: String(resource._id),
    resourceName: resource.name,
    resourceStatus: resource.status,
    totalQuantity: resource.totalQuantity,
    physicalAvailable: resource.availableQuantity,
    committedUnits,
    pendingUnits,
    availableForWindow,
    canBook,
    reason,
    conflictingBookings,
  };
}

export function computeResourceStatus(
  availableQuantity: number,
  totalQuantity: number,
  currentStatus?: ResourceStatus
): ResourceStatus {
  if (currentStatus === "Maintenance") return "Maintenance";
  if (availableQuantity <= 0) return "Unavailable";
  if (availableQuantity < totalQuantity && availableQuantity <= Math.max(1, Math.floor(totalQuantity * 0.25))) {
    return "Limited";
  }
  return "Available";
}

export function generateResourceCode(category: ResourceCategory): string {
  const prefixMap: Record<ResourceCategory, string> = {
    Laptops: "LAP",
    Cameras: "CAM",
    Projectors: "PRJ",
    "Laboratory Equipment": "LAB",
    "Meeting Rooms": "RM",
    "Sports Equipment": "SPT",
    "Audio Equipment": "AUD",
    Other: "OTH",
  };
  const prefix = prefixMap[category] || "RES";
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `RES-${prefix}-${rand}`;
}

export function generateBookingReference(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  const year = new Date().getFullYear().toString().slice(-2);
  return `CHB-${year}-${suffix}`;
}
