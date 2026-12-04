import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { resourceCreateSchema } from "@/lib/validators";
import { computeResourceStatus, generateResourceCode } from "@/lib/availability";
import Resource from "@/models/Resource";
import UsageHistory from "@/models/UsageHistory";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const category = searchParams.get("category")?.trim() || "";
    const availability = searchParams.get("availability")?.trim() || "";

    const filter: Record<string, unknown> = {};

    if (category && category !== "All") {
      filter.category = category;
    }

    if (availability && availability !== "All") {
      if (availability === "Available") {
        filter.availableQuantity = { $gt: 0 };
        filter.status = { $in: ["Available", "Limited"] };
      } else if (availability === "Limited") {
        filter.status = "Limited";
      } else if (availability === "Unavailable") {
        filter.$or = [{ availableQuantity: 0 }, { status: "Unavailable" }];
      } else if (availability === "Maintenance") {
        filter.status = "Maintenance";
      }
    }

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$and = [
        ...(Array.isArray(filter.$and) ? filter.$and : []),
        {
          $or: [
            { name: regex },
            { resourceCode: regex },
            { location: regex },
            { description: regex },
            { specifications: regex },
          ],
        },
      ];
    }

    const resources = await Resource.find(filter).sort({ createdAt: -1 }).lean();
    return ok(resources);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch resources";
    return fail(message, 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const parsed = resourceCreateSchema.safeParse(body);

    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message || "Invalid resource payload", 400, parsed.error.flatten());
    }

    const data = parsed.data;
    const availableQty = data.availableQuantity ?? data.totalQuantity;

    let resourceCode = (data.resourceCode || generateResourceCode(data.category)).toUpperCase();
    const existingCode = await Resource.findOne({ resourceCode }).lean();
    if (existingCode) {
      if (data.resourceCode) {
        return fail(`Resource ID "${resourceCode}" already exists.`, 409);
      }
      resourceCode = generateResourceCode(data.category);
    }

    const computedStatus = computeResourceStatus(availableQty, data.totalQuantity, data.status);

    const resource = await Resource.create({
      resourceCode,
      name: data.name,
      category: data.category,
      description: data.description,
      image: data.image,
      location: data.location,
      totalQuantity: data.totalQuantity,
      availableQuantity: availableQty,
      specifications: data.specifications,
      usageInstructions: data.usageInstructions,
      maintenanceNotes: data.maintenanceNotes,
      status: computedStatus,
    });

    await UsageHistory.create({
      action: "RESOURCE_CREATED",
      entityType: "Resource",
      resource: resource._id,
      actor: "CampusHub Coordinator",
      referenceCode: resource.resourceCode,
      resourceName: resource.name,
      details: `Catalogued "${resource.name}" (${resource.resourceCode}) in ${resource.category} with ${resource.totalQuantity} unit(s) at ${resource.location}.`,
    });

    return ok(resource, "Resource added to CampusHub catalogue", 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create resource";
    return fail(message, 500);
  }
}
