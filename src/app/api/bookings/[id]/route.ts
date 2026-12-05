import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Booking from "@/models/Booking";
import Resource from "@/models/Resource";
import { BOOKING_STATUSES, BookingStatus } from "@/types";

type RouteContext = { params: Promise<{ id: string }> };

// PUT /api/bookings/[id] - Update booking status (Approve, Reject, Cancel, Complete)
export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    await connectDB();
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid booking ID." }, { status: 400 });
    }

    const body = await request.json();
    const nextStatus = String(body.status || "").trim() as BookingStatus;

    if (!BOOKING_STATUSES.includes(nextStatus)) {
      return NextResponse.json({ success: false, error: "Invalid booking status." }, { status: 400 });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return NextResponse.json({ success: false, error: "Booking not found." }, { status: 404 });
    }

    // If approving, verify overlapping approved bookings do not exceed resource quantity
    if (nextStatus === "Approved" && booking.status !== "Approved") {
      const resource = await Resource.findById(booking.resource).lean();
      if (!resource) {
        return NextResponse.json({ success: false, error: "Resource not found." }, { status: 404 });
      }

      if (resource.availabilityStatus === "Unavailable") {
        return NextResponse.json(
          { success: false, error: "Cannot approve because the resource is currently Unavailable." },
          { status: 400 }
        );
      }

      const overlappingApproved = await Booking.find({
        _id: { $ne: booking._id },
        resource: booking.resource,
        status: "Approved",
        bookingDate: { $lte: booking.returnDate },
        returnDate: { $gte: booking.bookingDate },
      }).lean();

      const alreadyBooked = overlappingApproved.reduce((sum, b) => sum + (b.quantity || 1), 0);
      if (alreadyBooked + booking.quantity > resource.quantity) {
        return NextResponse.json(
          {
            success: false,
            error: `Cannot approve: only ${Math.max(
              0,
              resource.quantity - alreadyBooked
            )} unit(s) remain free for those dates.`,
          },
          { status: 409 }
        );
      }
    }

    booking.status = nextStatus;
    await booking.save();

    const populated = await Booking.findById(booking._id)
      .populate("resource", "name category location image quantity availabilityStatus")
      .lean();

    return NextResponse.json({
      success: true,
      data: populated,
      message: `Booking marked as ${nextStatus}.`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update booking";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// DELETE /api/bookings/[id]
export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    await connectDB();
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid booking ID." }, { status: 400 });
    }

    const deleted = await Booking.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ success: false, error: "Booking not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Booking deleted successfully." });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete booking";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
