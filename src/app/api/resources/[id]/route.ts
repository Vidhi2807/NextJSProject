import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { resourceUpdateSchema } from "@/lib/validators";
import { computeResourceStatus } from "@/lib/availability";
import Resource from "@/models/Resource";
import Booking from "@/models/Booking";
import UsageHistory from "@/models/UsageHistory";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    await connectDB();
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return fail("Invalid resource ID", 400);
    }

    const resource = await Resource.findById(id).lean();
    if (!resource) {
      return fail("Resource not found", 404);
    }

    const bookings = await Booking.find({ resource: id })
      .sort({ startDate: -1 })
      .limit(20)
      .lean();

    return ok({ ...resource, bookings });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch resource";
    return fail(message, 500);
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    await connectDB();
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return fail("Invalid resource ID", 400);
    }

    const existing = await Resource.findById(id);
    if (!existing) {
      return fail("Resource not found", 404);
    }

    const body = await request.json();
    const parsed = resourceUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message || "Invalid update payload", 400, parsed.error.flatten());
    }

    const data = parsed.data;

    const issuedBookings = await Booking.find({
      resource: id,
      status: "Issued",
    }).lean();

    const currentlyOut = issuedBookings.reduce(
      (sum, b) => sum + Math.max(0, (b.issuedQuantity || 0) - (b.returnedQuantity || 0)),
      0
    );

    const nextTotal = data.totalQuantity ?? existing.totalQuantity;
    if (nextTotal < currentlyOut) {
      return fail(
        `Cannot reduce total quantity to ${nextTotal} while ${currentlyOut} unit(s) are currently issued.`,
        409
      );
    }

    if (data.resourceCode && data.resourceCode.toUpperCase() !== existing.resourceCode) {
      const codeClash = await Resource.findOne({
        resourceCode: data.resourceCode.toUpperCase(),
        _id: { $ne: id },
      }).lean();
      if (codeClash) {
        return fail(`Resource ID "${data.resourceCode.toUpperCase()}" is already in use.`, 409);
      }
    }

    let nextAvailable = existing.availableQuantity;
    if (data.availableQuantity !== undefined) {
      nextAvailable = Math.min(nextTotal, Math.max(0, data.availableQuantity));
    } else if (data.totalQuantity !== undefined) {
      const delta = nextTotal - existing.totalQuantity;
      nextAvailable = Math.min(nextTotal, Math.max(0, existing.availableQuantity + delta));
    }

    const nextStatus =
      data.status === "Maintenance"
        ? "Maintenance"
        : computeResourceStatus(
            nextAvailable,
            nextTotal,
            data.status ?? (existing.status === "Maintenance" ? "Available" : existing.status)
          );

    existing.resourceCode = data.resourceCode ? data.resourceCode.toUpperCase() : existing.resourceCode;
    if (data.name !== undefined) existing.name = data.name;
    if (data.category !== undefined) existing.category = data.category;
    if (data.description !== undefined) existing.description = data.description;
    if (data.image !== undefined) existing.image = data.image;
    if (data.location !== undefined) existing.location = data.location;
    existing.totalQuantity = nextTotal;
    existing.availableQuantity = nextAvailable;
    if (data.specifications !== undefined) existing.specifications = data.specifications;
    if (data.usageInstructions !== undefined) existing.usageInstructions = data.usageInstructions;
    if (data.maintenanceNotes !== undefined) existing.maintenanceNotes = data.maintenanceNotes;
    existing.status = nextStatus;

    await existing.save();

    await UsageHistory.create({
      action: "RESOURCE_UPDATED",
      entityType: "Resource",
      resource: existing._id,
      actor: "CampusHub Coordinator",
      referenceCode: existing.resourceCode,
      resourceName: existing.name,
      details: `Updated "${existing.name}" (${existing.resourceCode}) — Stock: ${existing.availableQuantity}/${existing.totalQuantity}, Status: ${existing.status}.`,
    });

    return ok(existing, "Resource updated successfully");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update resource";
    return fail(message, 500);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    await connectDB();
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return fail("Invalid resource ID", 400);
    }

    const existing = await Resource.findById(id);
    if (!existing) {
      return fail("Resource not found", 404);
    }

    const activeBookingsCount = await Booking.countDocuments({
      resource: id,
      status: { $in: ["Pending", "Approved", "Issued"] },
    });

    if (activeBookingsCount > 0) {
      return fail(
        `Cannot delete "${existing.name}" because it has ${activeBookingsCount} active or pending booking(s). Resolve or cancel them first.`,
        409
      );
    }

    await UsageHistory.create({
      action: "RESOURCE_DELETED",
      entityType: "Resource",
      resource: existing._id,
      actor: "CampusHub Coordinator",
      referenceCode: existing.resourceCode,
      resourceName: existing.name,
      details: `Removed "${existing.name}" (${existing.resourceCode}) from active inventory.`,
    });

    await Resource.findByIdAndDelete(id);

    return ok({ deletedId: id }, "Resource deleted successfully");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete resource";
    return fail(message, 500);
  }
}
