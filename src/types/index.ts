export const RESOURCE_CATEGORIES = [
  "Laptops",
  "Cameras",
  "Projectors",
  "Laboratory Equipment",
  "Meeting Rooms",
  "Sports Equipment",
] as const;

export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

export const AVAILABILITY_STATUSES = [
  "Available",
  "Limited",
  "Unavailable",
] as const;

export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number];

export const BOOKING_STATUSES = [
  "Pending",
  "Approved",
  "Rejected",
  "Cancelled",
  "Completed",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface ResourceItem {
  _id: string;
  name: string;
  category: ResourceCategory;
  description: string;
  image: string;
  location: string;
  quantity: number;
  availabilityStatus: AvailabilityStatus;
  createdAt: string;
  updatedAt: string;
}

export interface BookingItem {
  _id: string;
  resource: ResourceItem | string;
  studentName: string;
  quantity: number;
  bookingDate: string;
  returnDate: string;
  purpose: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
}
