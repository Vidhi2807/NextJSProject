import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Resource from "@/models/Resource";
import { AVAILABILITY_STATUSES, RESOURCE_CATEGORIES } from "@/types";

// GET /api/resources - Fetch all resources with optional search & category filter
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const category = searchParams.get("category")?.trim() || "";

    const query: Record<string, unknown> = {};

    if (category && category !== "All") {
      query.category = category;
    }

    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { location: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const resources = await Resource.find(query).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ success: true, data: resources });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch resources";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// POST /api/resources - Create a new resource
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();

    const name = String(body.name || "").trim();
    const category = String(body.category || "").trim();
    const description = String(body.description || "").trim();
    const image = String(body.image || "").trim() || "/images/resources/laptop.svg";
    const location = String(body.location || "").trim();
    const quantity = Number(body.quantity);
    const availabilityStatus = String(body.availabilityStatus || "Available").trim();

    if (!name || !category || !description || !location) {
      return NextResponse.json(
        { success: false, error: "Name, category, description, and location are required." },
        { status: 400 }
      );
    }

    if (!RESOURCE_CATEGORIES.includes(category as (typeof RESOURCE_CATEGORIES)[number])) {
      return NextResponse.json({ success: false, error: "Invalid resource category." }, { status: 400 });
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

    const resource = await Resource.create({
      name,
      category,
      description,
      image,
      location,
      quantity,
      availabilityStatus,
    });

    return NextResponse.json(
      { success: true, data: resource, message: "Resource added successfully." },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create resource";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
