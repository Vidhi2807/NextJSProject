import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import UsageHistory from "@/models/UsageHistory";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action")?.trim() || "";
    const search = searchParams.get("search")?.trim() || "";
    const limit = Math.min(250, Math.max(1, Number(searchParams.get("limit") || "100")));

    const filter: Record<string, unknown> = {};
    if (action && action !== "All") {
      filter.action = action;
    }

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { details: regex },
        { actor: regex },
        { referenceCode: regex },
        { resourceName: regex },
      ];
    }

    const logs = await UsageHistory.find(filter)
      .populate("resource", "name resourceCode category")
      .populate("booking", "bookingReference requesterName status")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return ok(logs);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch activity logs";
    return fail(message, 500);
  }
}
