import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Booking from "@/models/Booking";
import Resource from "@/models/Resource";

// GET /api/bookings - Fetch all bookings (optional status filter)
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status")?.trim() || "";

    const query: Record<string, unknown> = {};
    if (status && status !== "All") {
      query.status = status;
    }

    const bookings = await Booking.find(query)
      .populate("resource", "name category location image quantity availabilityStatus")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, data: bookings });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch bookings";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// POST /api/bookings - Create a new booking with date & quantity validation
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();

    const resourceId = String(body.resource || "").trim();
    const studentName = String(body.studentName || "").trim();
    const purpose = String(body.purpose || "").trim();
    const quantity = Number(body.quantity ?? 1);
    const bookingDateStr = String(body.bookingDate || "").trim();
    const returnDateStr = String(body.returnDate || "").trim();

    if (!resourceId || !studentName || !purpose || !bookingDateStr || !returnDateStr) {
      return NextResponse.json(
        { success: false, error: "All booking fields are required." },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(resourceId)) {
      return NextResponse.json({ success: false, error: "Invalid resource selected." }, { status: 400 });
    }

    const bookingDate = new Date(bookingDateStr);
    const returnDate = new Date(returnDateStr);

    if (Number.isNaN(bookingDate.getTime()) || Number.isNaN(returnDate.getTime())) {
      return NextResponse.json({ success: false, error: "Invalid booking dates." }, { status: 400 });
    }

    if (returnDate < bookingDate) {
      return NextResponse.json(
        { success: false, error: "Return date cannot be earlier than booking date." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return NextResponse.json(
        { success: false, error: "Requested quantity must be at least 1." },
        { status: 400 }
      );
    }

    const resource = await Resource.findById(resourceId).lean();
    if (!resource) {
      return NextResponse.json({ success: false, error: "Selected resource not found." }, { status: 404 });
    }

    if (resource.availabilityStatus === "Unavailable") {
      return NextResponse.json(
        { success: false, error: "This resource is currently marked Unavailable." },
        { status: 400 }
      );
    }

    if (quantity > resource.quantity) {
      return NextResponse.json(
        {
          success: false,
          error: `Requested quantity (${quantity}) exceeds available stock (${resource.quantity}).`,
        },
        { status: 400 }
      );
    }

    // Check overlapping Approved bookings for the selected date range
    const overlappingApproved = await Booking.find({
      resource: resourceId,
      status: "Approved",
      bookingDate: { $lte: returnDate },
      returnDate: { $gte: bookingDate },
    }).lean();

    const alreadyBookedQty = overlappingApproved.reduce((sum, item) => sum + (item.quantity || 1), 0);
    const remainingQty = resource.quantity - alreadyBookedQty;

    if (quantity > remainingQty) {
      return NextResponse.json(
        {
          success: false,
          error:
            remainingQty <= 0
              ? "No units are available for the selected dates."
              : `Only ${remainingQty} unit(s) available for these dates.`,
        },
        { status: 409 }
      );
    }

    const booking = await Booking.create({
      resource: resourceId,
      studentName,
      quantity,
      bookingDate,
      returnDate,
      purpose,
      status: "Pending",
    });

    const populated = await Booking.findById(booking._id)
      .populate("resource", "name category location image quantity availabilityStatus")
      .lean();

    return NextResponse.json(
      { success: true, data: populated, message: "Booking request submitted." },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create booking";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
