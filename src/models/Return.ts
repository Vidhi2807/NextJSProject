import mongoose, { Schema, Document, Model, Types } from "mongoose";
import { RETURN_CONDITIONS, ReturnCondition } from "@/types";

export interface IReturnRecord extends Document {
  booking: Types.ObjectId;
  resource: Types.ObjectId;
  returnedQuantity: number;
  returnDate: Date;
  condition: ReturnCondition;
  inspectionNotes: string;
  inspectedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReturnSchema = new Schema<IReturnRecord>(
  {
    booking: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },
    resource: {
      type: Schema.Types.ObjectId,
      ref: "Resource",
      required: true,
    },
    returnedQuantity: {
      type: Number,
      required: true,
      min: [1, "Returned quantity must be at least 1"],
    },
    returnDate: {
      type: Date,
      default: Date.now,
    },
    condition: {
      type: String,
      required: true,
      enum: RETURN_CONDITIONS,
    },
    inspectionNotes: {
      type: String,
      default: "",
      trim: true,
      maxlength: 800,
    },
    inspectedBy: {
      type: String,
      default: "CampusHub Coordinator",
      trim: true,
    },
  },
  { timestamps: true }
);

ReturnSchema.index({ booking: 1, createdAt: -1 });
ReturnSchema.index({ resource: 1, createdAt: -1 });

const ReturnRecord: Model<IReturnRecord> =
  mongoose.models.Return || mongoose.model<IReturnRecord>("Return", ReturnSchema);

export default ReturnRecord;
