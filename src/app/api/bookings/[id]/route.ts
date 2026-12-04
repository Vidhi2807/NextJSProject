import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { bookingActionSchema } from "@/lib/validators";
import { checkResourceAvailability, computeResourceStatus } from "@/lib/availability";
import Booking from "@/models/Booking";
import Resource from "@/models/Resource";
import ReturnRecord from "@/models/Return";
import UsageHistory from "@/models/UsageHistory";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    await connectDB();
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return fail("Invalid booking ID", 400);
    }

    const booking = await Booking.findById(id)
      .populate("resource", "name resourceCode category location image totalQuantity availableQuantity status")
      .lean();

    if (!booking) {
      return fail("Booking not found", 404);
    }

    const returns = await ReturnRecord.find({ booking: id }).sort({ returnDate: -1 }).lean();
    return ok({ ...booking, returns });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch booking";
    return fail(message, 500);
  }
}

async function handleBookingTransition(request: NextRequest, context: RouteContext) {
  try {
    await connectDB();
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return fail("Invalid booking ID", 400);
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return fail("Booking not found", 404);
    }

    const resource = await Resource.findById(booking.resource);
    if (!resource) {
      return fail("Associated resource no longer exists", 404);
    }

    const body = await request.json();
    const parsed = bookingActionSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message || "Invalid booking action", 400, parsed.error.flatten());
    }

    const { action, managerNotes, issuedQuantity, expectedReturnDate } = parsed.data;

    if (action === "approve") {
      if (booking.status !== "Pending") {
        return fail(`Only Pending bookings can be approved (current status: ${booking.status}).`, 409);
      }

      const availability = await checkResourceAvailability(
        String(resource._id),
        booking.startDate.toISOString(),
        booking.endDate.toISOString(),
        booking.startTime,
        booking.endTime,
        booking.quantity,
        String(booking._id)
      );

      if (!availability.canBook) {
        return fail(
          availability.reason || "Insufficient availability for this booking window.",
          409,
          { availability }
        );
      }

      booking.status = "Approved";
      if (managerNotes) booking.managerNotes = managerNotes;
      await booking.save();

      await UsageHistory.create({
        action: "BOOKING_APPROVED",
        entityType: "Booking",
        resource: resource._id,
        booking: booking._id,
        actor: "CampusHub Coordinator",
        referenceCode: booking.bookingReference,
        resourceName: resource.name,
        details: `Approved booking ${booking.bookingReference} for ${booking.requesterName} (${booking.quantity} unit(s) of "${resource.name}").`,
      });
    } else if (action === "reject") {
      if (!["Pending", "Approved"].includes(booking.status)) {
        return fail(`Cannot reject a booking with status "${booking.status}".`, 409);
      }

      booking.status = "Rejected";
      if (managerNotes) booking.managerNotes = managerNotes;
      await booking.save();

      await UsageHistory.create({
        action: "BOOKING_REJECTED",
        entityType: "Booking",
        resource: resource._id,
        booking: booking._id,
        actor: "CampusHub Coordinator",
        referenceCode: booking.bookingReference,
        resourceName: resource.name,
        details: `Rejected booking ${booking.bookingReference} for ${booking.requesterName}.${managerNotes ? ` Reason: ${managerNotes}` : ""}`,
      });
    } else if (action === "cancel") {
      if (!["Pending", "Approved"].includes(booking.status)) {
        return fail(`Only Pending or Approved bookings can be cancelled (current status: ${booking.status}).`, 409);
      }

      booking.status = "Cancelled";
      if (managerNotes) booking.managerNotes = managerNotes;
      await booking.save();

      await UsageHistory.create({
        action: "BOOKING_CANCELLED",
        entityType: "Booking",
        resource: resource._id,
        booking: booking._id,
        actor: booking.requesterName,
        referenceCode: booking.bookingReference,
        resourceName: resource.name,
        details: `Cancelled booking ${booking.bookingReference} for "${resource.name}".`,
      });
    } else if (action === "issue") {
      if (booking.status !== "Approved") {
        return fail(`Only Approved bookings can be issued (current status: ${booking.status}).`, 409);
      }

      const qtyToIssue = issuedQuantity ?? booking.quantity;
      if (qtyToIssue > booking.quantity) {
        return fail(`Cannot issue ${qtyToIssue} unit(s); booking only requested ${booking.quantity}.`, 400);
      }

      if (resource.status === "Maintenance") {
        return fail(`Cannot issue "${resource.name}" while it is marked under Maintenance.`, 409);
      }

      if (resource.availableQuantity < qtyToIssue) {
        return fail(
          `Only ${resource.availableQuantity} physical unit(s) currently in stock for "${resource.name}".`,
          409
        );
      }

      resource.availableQuantity = Math.max(0, resource.availableQuantity - qtyToIssue);
      resource.status = computeResourceStatus(
        resource.availableQuantity,
        resource.totalQuantity,
        resource.status
      );
      await resource.save();

      booking.status = "Issued";
      booking.issuedQuantity = qtyToIssue;
      booking.returnedQuantity = 0;
      booking.issuedAt = new Date();
      if (expectedReturnDate) {
        const exp = new Date(expectedReturnDate);
        if (!Number.isNaN(exp.getTime())) {
          booking.expectedReturnDate = exp;
        }
      } else if (!booking.expectedReturnDate) {
        booking.expectedReturnDate = booking.endDate;
      }
      if (managerNotes) booking.managerNotes = managerNotes;
      await booking.save();

      await UsageHistory.create({
        action: "RESOURCE_ISSUED",
        entityType: "Booking",
        resource: resource._id,
        booking: booking._id,
        actor: "CampusHub Coordinator",
        referenceCode: booking.bookingReference,
        resourceName: resource.name,
        details: `Issued ${qtyToIssue} unit(s) of "${resource.name}" to ${booking.requesterName} (${booking.bookingReference}).`,
      });
    }

    const updated = await Booking.findById(booking._id)
      .populate("resource", "name resourceCode category location image totalQuantity availableQuantity status")
      .lean();

    return ok(updated, `Booking ${booking.bookingReference} updated to ${booking.status}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update booking";
    return fail(message, 500);
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return handleBookingTransition(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return handleBookingTransition(request, context);
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    await connectDB();
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return fail("Invalid booking ID", 400);
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return fail("Booking not found", 404);
    }

    if (booking.status === "Issued") {
      return fail("Cannot delete an active Issued booking. Record the return first.", 409);
    }

    await Booking.findByIdAndDelete(id);
    return ok({ deletedId: id }, "Booking record deleted");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete booking";
    return fail(message, 500);
  }
}
