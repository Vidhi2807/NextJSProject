import mongoose, { Schema, Document, Model, Types } from "mongoose";
import { ACTIVITY_ACTIONS, ActivityAction } from "@/types";

export interface IUsageHistory extends Document {
  action: ActivityAction;
  entityType: "Resource" | "Booking" | "Return";
  resource?: Types.ObjectId;
  booking?: Types.ObjectId;
  returnRecord?: Types.ObjectId;
  actor: string;
  referenceCode?: string;
  resourceName?: string;
  details: string;
  createdAt: Date;
  updatedAt: Date;
}

const UsageHistorySchema = new Schema<IUsageHistory>(
  {
    action: {
      type: String,
      required: true,
      enum: ACTIVITY_ACTIONS,
    },
    entityType: {
      type: String,
      required: true,
      enum: ["Resource", "Booking", "Return"],
    },
    resource: {
      type: Schema.Types.ObjectId,
      ref: "Resource",
    },
    booking: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
    },
    returnRecord: {
      type: Schema.Types.ObjectId,
      ref: "Return",
    },
    actor: {
      type: String,
      default: "CampusHub Admin",
      trim: true,
    },
    referenceCode: {
      type: String,
      trim: true,
    },
    resourceName: {
      type: String,
      trim: true,
    },
    details: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

UsageHistorySchema.index({ createdAt: -1 });
UsageHistorySchema.index({ action: 1, createdAt: -1 });

const UsageHistory: Model<IUsageHistory> =
  mongoose.models.UsageHistory ||
  mongoose.model<IUsageHistory>("UsageHistory", UsageHistorySchema);

export default UsageHistory;
