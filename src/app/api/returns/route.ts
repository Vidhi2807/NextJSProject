import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { returnCreateSchema } from "@/lib/validators";
import { computeResourceStatus } from "@/lib/availability";
import Booking from "@/models/Booking";
import Resource from "@/models/Resource";
import ReturnRecord from "@/models/Return";
import UsageHistory from "@/models/UsageHistory";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const bookingId = searchParams.get("bookingId")?.trim() || "";
    const condition = searchParams.get("condition")?.trim() || "";

    const filter: Record<string, unknown> = {};
    if (bookingId && mongoose.Types.ObjectId.isValid(bookingId)) {
      filter.booking = new mongoose.Types.ObjectId(bookingId);
    }
    if (condition && condition !== "All") {
      filter.condition = condition;
    }

    const returns = await ReturnRecord.find(filter)
      .populate({
        path: "booking",
        select: "bookingReference requesterName requesterEmail department startDate endDate expectedReturnDate quantity issuedQuantity returnedQuantity status",
      })
      .populate({
        path: "resource",
        select: "name resourceCode category location image",
      })
      .sort({ returnDate: -1 })
      .lean();

    return ok(returns);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch returns";
    return fail(message, 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const parsed = returnCreateSchema.safeParse(body);

    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message || "Invalid return payload", 400, parsed.error.flatten());
    }

    const { bookingId, returnedQuantity, condition, inspectionNotes, inspectedBy } = parsed.data;

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return fail("Invalid booking ID", 400);
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return fail("Booking not found", 404);
    }

    if (booking.status !== "Issued") {
      return fail(`Only Issued bookings can record returns (current status: ${booking.status}).`, 409);
    }

    const remainingToReturn = Math.max(0, (booking.issuedQuantity || 0) - (booking.returnedQuantity || 0));
    if (remainingToReturn === 0) {
      return fail("All issued units for this booking have already been returned.", 409);
    }

    if (returnedQuantity > remainingToReturn) {
      return fail(
        `Cannot return ${returnedQuantity} unit(s); only ${remainingToReturn} unit(s) remain outstanding.`,
        400
      );
    }

    const resource = await Resource.findById(booking.resource);
    if (!resource) {
      return fail("Associated resource not found", 404);
    }

    const returnRecord = await ReturnRecord.create({
      booking: booking._id,
      resource: resource._id,
      returnedQuantity,
      returnDate: new Date(),
      condition,
      inspectionNotes,
      inspectedBy,
    });

    booking.returnedQuantity = (booking.returnedQuantity || 0) + returnedQuantity;
    const isFullReturn = booking.returnedQuantity >= booking.issuedQuantity;

    if (isFullReturn) {
      booking.status = "Completed";
      booking.actualReturnDate = new Date();
    }
    await booking.save();

    resource.availableQuantity = Math.min(
      resource.totalQuantity,
      resource.availableQuantity + returnedQuantity
    );
    resource.conditionSummary = condition;

    if (condition === "Damaged" || condition === "Needs Maintenance") {
      const noteStamp = new Date().toISOString().slice(0, 10);
      const alertLine = `[${noteStamp} · ${booking.bookingReference}] ${condition}: ${inspectionNotes || "Flagged during check-in inspection."}`;
      resource.maintenanceNotes = resource.maintenanceNotes
        ? `${alertLine}\n${resource.maintenanceNotes}`
        : alertLine;
    }

    resource.status = computeResourceStatus(
      resource.availableQuantity,
      resource.totalQuantity,
      resource.status
    );
    await resource.save();

    await UsageHistory.create({
      action: "RESOURCE_RETURNED",
      entityType: "Return",
      resource: resource._id,
      booking: booking._id,
      returnRecord: returnRecord._id,
      actor: inspectedBy,
      referenceCode: booking.bookingReference,
      resourceName: resource.name,
      details: `${isFullReturn ? "Full" : "Partial"} return of ${returnedQuantity} unit(s) of "${resource.name}" (${booking.bookingReference}) — Condition: ${condition}.`,
    });

    if (condition === "Damaged" || condition === "Needs Maintenance") {
      await UsageHistory.create({
        action: "CONDITION_UPDATED",
        entityType: "Resource",
        resource: resource._id,
        booking: booking._id,
        returnRecord: returnRecord._id,
        actor: inspectedBy,
        referenceCode: resource.resourceCode,
        resourceName: resource.name,
        details: `Condition flagged as "${condition}" for "${resource.name}" upon return of ${booking.bookingReference}.${inspectionNotes ? ` Notes: ${inspectionNotes}` : ""}`,
      });
    }

    const populatedReturn = await ReturnRecord.findById(returnRecord._id)
      .populate("booking", "bookingReference requesterName status issuedQuantity returnedQuantity")
      .populate("resource", "name resourceCode category availableQuantity totalQuantity")
      .lean();

    return ok(
      populatedReturn,
      isFullReturn
        ? `Full return recorded — booking ${booking.bookingReference} marked Completed`
        : `Partial return recorded (${booking.returnedQuantity}/${booking.issuedQuantity} returned)`,
      201
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to record return";
    return fail(message, 500);
  }
}
