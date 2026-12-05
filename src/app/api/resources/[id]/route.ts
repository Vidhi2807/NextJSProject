import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Resource from "@/models/Resource";
import Booking from "@/models/Booking";
import { AVAILABILITY_STATUSES, RESOURCE_CATEGORIES } from "@/types";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/resources/[id]
export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    await connectDB();
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid resource ID." }, { status: 400 });
    }

    const resource = await Resource.findById(id).lean();
    if (!resource) {
      return NextResponse.json({ success: false, error: "Resource not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: resource });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch resource";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// PUT /api/resources/[id]
export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    await connectDB();
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid resource ID." }, { status: 400 });
    }

    const body = await request.json();
    const name = String(body.name || "").trim();
    const category = String(body.category || "").trim();
    const description = String(body.description || "").trim();
    const image = String(body.image || "").trim();
    const location = String(body.location || "").trim();
    const quantity = Number(body.quantity);
    const availabilityStatus = String(body.availabilityStatus || "Available").trim();

    if (!name || !category || !description || !location || !image) {
      return NextResponse.json(
        { success: false, error: "All resource fields are required." },
        { status: 400 }
      );
    }

    if (!RESOURCE_CATEGORIES.includes(category as (typeof RESOURCE_CATEGORIES)[number])) {
      return NextResponse.json({ success: false, error: "Invalid category." }, { status: 400 });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return NextResponse.json(
        { success: false, error: "Quantity must be a whole number of at least 1." },
        { status: 400 }
      );
    }

    if (!AVAILABILITY_STATUSES.includes(availabilityStatus as (typeof AVAILABILITY_STATUSES)[number])) {
      return NextResponse.json(
        { success: false, error: "Invalid availability status." },
        { status: 400 }
      );
    }

    const updated = await Resource.findByIdAndUpdate(
      id,
      { name, category, description, image, location, quantity, availabilityStatus },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ success: false, error: "Resource not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: updated,
      message: "Resource updated successfully.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update resource";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// DELETE /api/resources/[id]
export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    await connectDB();
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid resource ID." }, { status: 400 });
    }

    const activeBookingCount = await Booking.countDocuments({
      resource: id,
      status: { $in: ["Pending", "Approved"] },
    });

    if (activeBookingCount > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Cannot delete this resource while it has Pending or Approved bookings.",
        },
        { status: 409 }
      );
    }

    const deleted = await Resource.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ success: false, error: "Resource not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Resource deleted successfully." });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete resource";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
