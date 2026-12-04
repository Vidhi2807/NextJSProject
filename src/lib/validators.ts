import { z } from "zod";
import { RESOURCE_CATEGORIES, RESOURCE_STATUSES, RETURN_CONDITIONS } from "@/types";

export const resourceCreateSchema = z
  .object({
    resourceCode: z.string().trim().min(2).max(32).optional(),
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(140),
    category: z.enum(RESOURCE_CATEGORIES),
    description: z.string().trim().min(5, "Description is required").max(1500),
    image: z.string().trim().min(1, "Image URL or path is required"),
    location: z.string().trim().min(2, "Location is required").max(160),
    totalQuantity: z.coerce.number().int().min(1, "Total quantity must be at least 1").max(10000),
    availableQuantity: z.coerce.number().int().min(0).max(10000).optional(),
    specifications: z.string().trim().max(1500).optional().default(""),
    usageInstructions: z.string().trim().max(1000).optional().default(""),
    maintenanceNotes: z.string().trim().max(1000).optional().default(""),
    status: z.enum(RESOURCE_STATUSES).optional(),
  })
  .refine(
    (data) =>
      data.availableQuantity === undefined || data.availableQuantity <= data.totalQuantity,
    {
      message: "Available quantity cannot exceed total quantity",
      path: ["availableQuantity"],
    }
  );

export const resourceUpdateSchema = z
  .object({
    resourceCode: z.string().trim().min(2).max(32).optional(),
    name: z.string().trim().min(2).max(140).optional(),
    category: z.enum(RESOURCE_CATEGORIES).optional(),
    description: z.string().trim().min(5).max(1500).optional(),
    image: z.string().trim().min(1).optional(),
    location: z.string().trim().min(2).max(160).optional(),
    totalQuantity: z.coerce.number().int().min(1).max(10000).optional(),
    availableQuantity: z.coerce.number().int().min(0).max(10000).optional(),
    specifications: z.string().trim().max(1500).optional(),
    usageInstructions: z.string().trim().max(1000).optional(),
    maintenanceNotes: z.string().trim().max(1000).optional(),
    status: z.enum(RESOURCE_STATUSES).optional(),
  })
  .refine(
    (data) =>
      data.totalQuantity === undefined ||
      data.availableQuantity === undefined ||
      data.availableQuantity <= data.totalQuantity,
    {
      message: "Available quantity cannot exceed total quantity",
      path: ["availableQuantity"],
    }
  );

export const bookingCreateSchema = z.object({
  resource: z.string().trim().min(1, "Please select a resource"),
  requesterName: z.string().trim().min(2, "Requester name is required").max(120),
  requesterEmail: z.string().trim().email("Please enter a valid email address"),
  requesterPhone: z.string().trim().min(5, "Contact phone is required").max(40),
  department: z.string().trim().max(120).optional().default("Academic Affairs"),
  purpose: z.string().trim().min(5, "Please describe the booking purpose").max(600),
  startDate: z.string().trim().min(1, "Start date is required"),
  endDate: z.string().trim().min(1, "Return date is required"),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Invalid start time (HH:mm)")
    .optional()
    .default("09:00"),
  endTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Invalid end time (HH:mm)")
    .optional()
    .default("17:00"),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1").max(1000),
});

export const bookingActionSchema = z.object({
  action: z.enum(["approve", "reject", "issue", "cancel"]),
  managerNotes: z.string().trim().max(600).optional().default(""),
  issuedQuantity: z.coerce.number().int().min(1).optional(),
  expectedReturnDate: z.string().trim().optional(),
});

export const returnCreateSchema = z.object({
  bookingId: z.string().trim().min(1, "Booking ID is required"),
  returnedQuantity: z.coerce.number().int().min(1, "Returned quantity must be at least 1"),
  condition: z.enum(RETURN_CONDITIONS),
  inspectionNotes: z.string().trim().max(800).optional().default(""),
  inspectedBy: z.string().trim().max(120).optional().default("CampusHub Coordinator"),
});
