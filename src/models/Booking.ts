import mongoose, { Schema, Document, Model, Types } from "mongoose";
import { BOOKING_STATUSES, BookingStatus } from "@/types";

export interface IBooking extends Document {
  resource: Types.ObjectId;
  studentName: string;
  quantity: number;
  bookingDate: Date;
  returnDate: Date;
  purpose: string;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>(
  {
    resource: {
      type: Schema.Types.ObjectId,
      ref: "Resource",
      required: [true, "Resource is required"],
    },
    studentName: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, "Quantity must be at least 1"],
      default: 1,
    },
    bookingDate: {
      type: Date,
      required: [true, "Booking date is required"],
    },
    returnDate: {
      type: Date,
      required: [true, "Return date is required"],
    },
    purpose: {
      type: String,
      required: [true, "Booking purpose is required"],
      trim: true,
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "Pending",
    },
  },
  { timestamps: true }
);

const Booking: Model<IBooking> =
  mongoose.models.Booking || mongoose.model<IBooking>("Booking", BookingSchema);

export default Booking;
