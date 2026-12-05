import mongoose, { Schema, Document, Model } from "mongoose";
import {
  AVAILABILITY_STATUSES,
  AvailabilityStatus,
  RESOURCE_CATEGORIES,
  ResourceCategory,
} from "@/types";

export interface IResource extends Document {
  name: string;
  category: ResourceCategory;
  description: string;
  image: string;
  location: string;
  quantity: number;
  availabilityStatus: AvailabilityStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ResourceSchema = new Schema<IResource>(
  {
    name: {
      type: String,
      required: [true, "Resource name is required"],
      trim: true,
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
    },
    image: {
      type: String,
      required: [true, "Image is required"],
      trim: true,
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"],
    },
    availabilityStatus: {
      type: String,
      enum: AVAILABILITY_STATUSES,
      default: "Available",
    },
  },
  { timestamps: true }
);

const Resource: Model<IResource> =
  mongoose.models.Resource || mongoose.model<IResource>("Resource", ResourceSchema);

export default Resource;
