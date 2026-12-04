import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { checkResourceAvailability } from "@/lib/availability";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const resourceId = searchParams.get("resourceId")?.trim() || "";
    const startDate = searchParams.get("startDate")?.trim() || "";
    const endDate = searchParams.get("endDate")?.trim() || "";
    const startTime = searchParams.get("startTime")?.trim() || "09:00";
    const endTime = searchParams.get("endTime")?.trim() || "17:00";
    const quantity = Number(searchParams.get("quantity") || "1");
    const excludeBookingId = searchParams.get("excludeBookingId")?.trim() || undefined;

    if (!resourceId || !startDate || !endDate) {
      return fail("resourceId, startDate, and endDate query parameters are required.", 400);
    }

    const availability = await checkResourceAvailability(
      resourceId,
      startDate,
      endDate,
      startTime,
      endTime,
      Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
      excludeBookingId
    );

    return ok(availability);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to check availability";
    const status = message.includes("not found") ? 404 : 400;
    return fail(message, status);
  }
}
