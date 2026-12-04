import mongoose, { Schema, Document, Model, Types } from "mongoose";
import { BOOKING_STATUSES, BookingStatus } from "@/types";

export interface IBooking extends Document {
  bookingReference: string;
  resource: Types.ObjectId;
  requesterName: string;
  requesterEmail: string;
  requesterPhone: string;
  department: string;
  purpose: string;
  startDate: Date;
  endDate: Date;
  startTime: string;
  endTime: string;
  quantity: number;
  status: BookingStatus;
  managerNotes: string;
  issuedQuantity: number;
  returnedQuantity: number;
  issuedAt?: Date;
  expectedReturnDate?: Date;
  actualReturnDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>(
  {
    bookingReference: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    resource: {
      type: Schema.Types.ObjectId,
      ref: "Resource",
      required: [true, "Resource is required"],
    },
    requesterName: {
      type: String,
      required: [true, "Requester name is required"],
      trim: true,
      maxlength: 120,
    },
    requesterEmail: {
      type: String,
      required: [true, "Requester email is required"],
      trim: true,
      lowercase: true,
    },
    requesterPhone: {
      type: String,
      required: [true, "Requester phone/contact is required"],
      trim: true,
      maxlength: 40,
    },
    department: {
      type: String,
      default: "Academic Affairs",
      trim: true,
      maxlength: 120,
    },
    purpose: {
      type: String,
      required: [true, "Booking purpose is required"],
      trim: true,
      maxlength: 600,
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    endDate: {
      type: Date,
      required: [true, "Return date is required"],
    },
    startTime: {
      type: String,
      default: "09:00",
      trim: true,
    },
    endTime: {
      type: String,
      default: "17:00",
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, "Requested quantity must be at least 1"],
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "Pending",
    },
    managerNotes: {
      type: String,
      default: "",
      trim: true,
      maxlength: 600,
    },
    issuedQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    returnedQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    issuedAt: {
      type: Date,
    },
    expectedReturnDate: {
      type: Date,
    },
    actualReturnDate: {
      type: Date,
    },
  },
  { timestamps: true }
);

BookingSchema.index({ resource: 1, status: 1, startDate: 1, endDate: 1 });
BookingSchema.index({ status: 1, createdAt: -1 });

const Booking: Model<IBooking> =
  mongoose.models.Booking || mongoose.model<IBooking>("Booking", BookingSchema);

export default Booking;
