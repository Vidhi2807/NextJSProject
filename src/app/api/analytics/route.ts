import { connectDB } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { BOOKING_STATUSES, RESOURCE_CATEGORIES } from "@/types";
import Resource from "@/models/Resource";
import Booking from "@/models/Booking";
import { format, startOfMonth, subMonths } from "date-fns";

export async function GET() {
  try {
    await connectDB();
    const now = new Date();

    const [resources, allBookings] = await Promise.all([
      Resource.find().sort({ createdAt: -1 }).lean(),
      Booking.find()
        .populate("resource", "name resourceCode category location image totalQuantity availableQuantity status")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const totalResources = resources.length;
    const totalUnits = resources.reduce((sum, r) => sum + (r.totalQuantity || 0), 0);
    const availableResources = resources.filter(
      (r) => r.availableQuantity > 0 && r.status !== "Maintenance"
    ).length;
    const availableUnits = resources.reduce((sum, r) => sum + (r.availableQuantity || 0), 0);

    const totalBookings = allBookings.length;
    const pendingBookingsAll = allBookings.filter((b) => b.status === "Pending");
    const approvedBookingsAll = allBookings.filter((b) => b.status === "Approved");
    const issuedBookingsAll = allBookings.filter((b) => b.status === "Issued");
    const completedBookingsAll = allBookings.filter((b) => b.status === "Completed");

    const currentlyIssuedUnits = issuedBookingsAll.reduce(
      (sum, b) => sum + Math.max(0, (b.issuedQuantity || 0) - (b.returnedQuantity || 0)),
      0
    );

    const overdueBookings = issuedBookingsAll.filter((b) => {
      const due = new Date(b.expectedReturnDate || b.endDate);
      return due < now && (b.returnedQuantity || 0) < (b.issuedQuantity || 0);
    });

    const utilizationRate =
      totalUnits > 0 ? Math.round(((totalUnits - availableUnits) / totalUnits) * 100) : 0;

    const monthlyBuckets: Array<{
      key: string;
      month: string;
      bookings: number;
      issued: number;
      completed: number;
    }> = [];

    for (let i = 5; i >= 0; i--) {
      const mDate = startOfMonth(subMonths(now, i));
      monthlyBuckets.push({
        key: format(mDate, "yyyy-MM"),
        month: format(mDate, "MMM yyyy"),
        bookings: 0,
        issued: 0,
        completed: 0,
      });
    }

    const bucketMap = new Map(monthlyBuckets.map((m) => [m.key, m]));
    for (const b of allBookings) {
      const key = format(new Date(b.startDate || b.createdAt), "yyyy-MM");
      const bucket = bucketMap.get(key);
      if (!bucket) continue;
      bucket.bookings += 1;
      if (b.status === "Issued") bucket.issued += 1;
      if (b.status === "Completed") bucket.completed += 1;
    }

    const categoryMap = new Map<
      string,
      { category: string; resources: number; totalUnits: number; availableUnits: number; bookings: number }
    >();
    for (const cat of RESOURCE_CATEGORIES) {
      categoryMap.set(cat, {
        category: cat,
        resources: 0,
        totalUnits: 0,
        availableUnits: 0,
        bookings: 0,
      });
    }

    for (const r of resources) {
      const entry = categoryMap.get(r.category);
      if (entry) {
        entry.resources += 1;
        entry.totalUnits += r.totalQuantity || 0;
        entry.availableUnits += r.availableQuantity || 0;
      }
    }

    const resourceBookingAgg = new Map<
      string,
      { bookingCount: number; totalBookedUnits: number }
    >();

    for (const b of allBookings) {
      const resObj = b.resource as unknown as { _id?: unknown; category?: string } | null;
      if (resObj && typeof resObj === "object" && resObj.category) {
        const entry = categoryMap.get(resObj.category);
        if (entry) entry.bookings += 1;
      }
      if (resObj && typeof resObj === "object" && resObj._id) {
        const idStr = String(resObj._id);
        const curr = resourceBookingAgg.get(idStr) || { bookingCount: 0, totalBookedUnits: 0 };
        curr.bookingCount += 1;
        curr.totalBookedUnits += b.quantity || 0;
        resourceBookingAgg.set(idStr, curr);
      }
    }

    const categoryDistribution = Array.from(categoryMap.values()).filter(
      (c) => c.resources > 0 || c.bookings > 0
    );

    const topResources = resources
      .map((r) => {
        const stats = resourceBookingAgg.get(String(r._id)) || {
          bookingCount: 0,
          totalBookedUnits: 0,
        };
        const utilized =
          r.totalQuantity > 0
            ? Math.round(((r.totalQuantity - r.availableQuantity) / r.totalQuantity) * 100)
            : 0;
        return {
          _id: String(r._id),
          name: r.name,
          resourceCode: r.resourceCode,
          category: r.category,
          bookingCount: stats.bookingCount,
          totalBookedUnits: stats.totalBookedUnits,
          utilizationPercent: utilized,
        };
      })
      .sort((a, b) => b.bookingCount - a.bookingCount || b.totalBookedUnits - a.totalBookedUnits)
      .slice(0, 6);

    const statusBreakdown = BOOKING_STATUSES.map((status) => ({
      status,
      count: allBookings.filter((b) => b.status === status).length,
    }));

    return ok({
      summary: {
        totalResources,
        totalUnits,
        availableResources,
        availableUnits,
        totalBookings,
        pendingRequests: pendingBookingsAll.length,
        approvedBookings: approvedBookingsAll.length,
        currentlyIssuedBookings: issuedBookingsAll.length,
        currentlyIssuedUnits,
        completedBookings: completedBookingsAll.length,
        overdueReturns: overdueBookings.length,
        utilizationRate,
      },
      monthlyBookings: monthlyBuckets.map(({ month, bookings, issued, completed }) => ({
        month,
        bookings,
        issued,
        completed,
      })),
      categoryDistribution,
      topResources,
      statusBreakdown,
      recentBookings: allBookings.slice(0, 6),
      pendingBookings: pendingBookingsAll.slice(0, 6),
      recentResources: resources.slice(0, 5),
      overdueBookings,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to compute analytics";
    return fail(message, 500);
  }
}
