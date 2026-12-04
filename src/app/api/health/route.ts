import { connectDB } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import Resource from "@/models/Resource";

export async function GET() {
  try {
    await connectDB();
    const resourceCount = await Resource.countDocuments();
    return ok({ status: "healthy", dbConnected: true, resourceCount });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Database connection failed";
    return fail(message, 500);
  }
}
