import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { bookingCreateSchema } from "@/lib/validators";
import {
  checkResourceAvailability,
  generateBookingReference,
  validateBookingWindow,
} from "@/lib/availability";
import Booking from "@/models/Booking";
import Resource from "@/models/Resource";
import UsageHistory from "@/models/UsageHistory";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status")?.trim() || "";
    const resourceId = searchParams.get("resource")?.trim() || "";
    const search = searchParams.get("search")?.trim() || "";
    const from = searchParams.get("from")?.trim() || "";
    const to = searchParams.get("to")?.trim() || "";

    const filter: Record<string, unknown> = {};

    if (status && status !== "All") {
      filter.status = status;
    }

    if (resourceId && mongoose.Types.ObjectId.isValid(resourceId)) {
      filter.resource = new mongoose.Types.ObjectId(resourceId);
    }

    if (from || to) {
      const fromDate = from ? new Date(from) : null;
      const toDate = to ? new Date(to) : null;
      if (fromDate && !Number.isNaN(fromDate.getTime()) && toDate && !Number.isNaN(toDate.getTime())) {
        filter.startDate = { $lte: toDate };
        filter.endDate = { $gte: fromDate };
      } else if (fromDate && !Number.isNaN(fromDate.getTime())) {
        filter.endDate = { $gte: fromDate };
      } else if (toDate && !Number.isNaN(toDate.getTime())) {
        filter.startDate = { $lte: toDate };
      }
    }

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { bookingReference: regex },
        { requesterName: regex },
        { requesterEmail: regex },
        { department: regex },
        { purpose: regex },
      ];
    }

    const bookings = await Booking.find(filter)
      .populate("resource", "name resourceCode category location image totalQuantity availableQuantity status")
      .sort({ createdAt: -1 })
      .lean();

    return ok(bookings);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch bookings";
    return fail(message, 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const parsed = bookingCreateSchema.safeParse(body);

    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message || "Invalid booking request", 400, parsed.error.flatten());
    }

    const data = parsed.data;
    if (!mongoose.Types.ObjectId.isValid(data.resource)) {
      return fail("Invalid resource selected.", 400);
    }

    const resource = await Resource.findById(data.resource).lean();
    if (!resource) {
      return fail("Selected resource does not exist.", 404);
    }

    const windowCheck = validateBookingWindow(
      data.startDate,
      data.endDate,
      data.startTime,
      data.endTime
    );
    if (!windowCheck.valid) {
      return fail(windowCheck.error || "Invalid booking dates", 400);
    }

    const availability = await checkResourceAvailability(
      data.resource,
      data.startDate,
      data.endDate,
      data.startTime,
      data.endTime,
      data.quantity
    );

    if (!availability.canBook) {
      return fail(
        availability.reason || "Requested quantity is unavailable for the selected dates.",
        409,
        { availability }
      );
    }

    let bookingReference = generateBookingReference();
    while (await Booking.exists({ bookingReference })) {
      bookingReference = generateBookingReference();
    }

    const booking = await Booking.create({
      bookingReference,
      resource: resource._id,
      requesterName: data.requesterName,
      requesterEmail: data.requesterEmail,
      requesterPhone: data.requesterPhone,
      department: data.department,
      purpose: data.purpose,
      startDate: windowCheck.startDate,
      endDate: windowCheck.endDate,
      startTime: data.startTime,
      endTime: data.endTime,
      quantity: data.quantity,
      status: "Pending",
      expectedReturnDate: windowCheck.endDT,
    });

    await UsageHistory.create({
      action: "BOOKING_CREATED",
      entityType: "Booking",
      resource: resource._id,
      booking: booking._id,
      actor: data.requesterName,
      referenceCode: booking.bookingReference,
      resourceName: resource.name,
      details: `${data.requesterName} (${data.department}) requested ${data.quantity} unit(s) of "${resource.name}" (${booking.bookingReference}).`,
    });

    const populated = await Booking.findById(booking._id)
      .populate("resource", "name resourceCode category location image totalQuantity availableQuantity status")
      .lean();

    return ok(populated, `Booking request ${booking.bookingReference} submitted`, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create booking";
    return fail(message, 500);
  }
}
