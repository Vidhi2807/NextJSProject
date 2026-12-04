import mongoose, { Schema, Document, Model } from "mongoose";
import { RESOURCE_CATEGORIES, RESOURCE_STATUSES, ResourceCategory, ResourceStatus } from "@/types";

export interface IResource extends Document {
  resourceCode: string;
  name: string;
  category: ResourceCategory;
  description: string;
  image: string;
  location: string;
  totalQuantity: number;
  availableQuantity: number;
  specifications: string;
  usageInstructions: string;
  maintenanceNotes: string;
  conditionSummary: string;
  status: ResourceStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ResourceSchema = new Schema<IResource>(
  {
    resourceCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, "Resource name is required"],
      trim: true,
      maxlength: 140,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: RESOURCE_CATEGORIES,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: 1500,
    },
    image: {
      type: String,
      required: [true, "Resource image is required"],
      trim: true,
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
      maxlength: 160,
    },
    totalQuantity: {
      type: Number,
      required: true,
      min: [1, "Total quantity must be at least 1"],
    },
    availableQuantity: {
      type: Number,
      required: true,
      min: [0, "Available quantity cannot be negative"],
    },
    specifications: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1500,
    },
    usageInstructions: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    maintenanceNotes: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    conditionSummary: {
      type: String,
      default: "Good",
      trim: true,
    },
    status: {
      type: String,
      enum: RESOURCE_STATUSES,
      default: "Available",
    },
  },
  { timestamps: true }
);

ResourceSchema.index({ name: "text", resourceCode: "text", location: "text", specifications: "text" });
ResourceSchema.index({ category: 1, status: 1 });

const Resource: Model<IResource> =
  mongoose.models.Resource || mongoose.model<IResource>("Resource", ResourceSchema);

export default Resource;
