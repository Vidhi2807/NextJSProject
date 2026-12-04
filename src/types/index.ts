export const RESOURCE_CATEGORIES = [
  "Laptops",
  "Cameras",
  "Projectors",
  "Laboratory Equipment",
  "Meeting Rooms",
  "Sports Equipment",
  "Audio Equipment",
  "Other",
] as const;

export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

export const RESOURCE_STATUSES = [
  "Available",
  "Limited",
  "Unavailable",
  "Maintenance",
] as const;

export type ResourceStatus = (typeof RESOURCE_STATUSES)[number];

export const BOOKING_STATUSES = [
  "Pending",
  "Approved",
  "Rejected",
  "Issued",
  "Completed",
  "Cancelled",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const RETURN_CONDITIONS = [
  "Excellent",
  "Good",
  "Damaged",
  "Needs Maintenance",
] as const;

export type ReturnCondition = (typeof RETURN_CONDITIONS)[number];

export const ACTIVITY_ACTIONS = [
  "RESOURCE_CREATED",
  "RESOURCE_UPDATED",
  "RESOURCE_DELETED",
  "BOOKING_CREATED",
  "BOOKING_APPROVED",
  "BOOKING_REJECTED",
  "BOOKING_CANCELLED",
  "RESOURCE_ISSUED",
  "RESOURCE_RETURNED",
  "CONDITION_UPDATED",
] as const;

export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

export interface IResourceDTO {
  _id: string;
  resourceCode: string;
  name: string;
  category: ResourceCategory;
  description: string;
  image: string;
  location: string;
  totalQuantity: number;
  availableQuantity: number;
  specifications: string;
  usageInstructions?: string;
  maintenanceNotes?: string;
  conditionSummary?: string;
  status: ResourceStatus;
  createdAt: string;
  updatedAt: string;
}

export interface IBookingDTO {
  _id: string;
  bookingReference: string;
  resource: IResourceDTO | string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone: string;
  department: string;
  purpose: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  quantity: number;
  status: BookingStatus;
  managerNotes?: string;
  issuedQuantity: number;
  returnedQuantity: number;
  issuedAt?: string;
  expectedReturnDate?: string;
  actualReturnDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IReturnDTO {
  _id: string;
  booking: IBookingDTO | string;
  resource: IResourceDTO | string;
  returnedQuantity: number;
  returnDate: string;
  condition: ReturnCondition;
  inspectionNotes?: string;
  inspectedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface IActivityDTO {
  _id: string;
  action: ActivityAction;
  entityType: "Resource" | "Booking" | "Return";
  resource?: { _id: string; name: string; resourceCode: string; category: string } | string;
  booking?: { _id: string; bookingReference: string; requesterName: string; status: string } | string;
  actor: string;
  referenceCode?: string;
  resourceName?: string;
  details: string;
  createdAt: string;
}

export interface IAnalyticsDTO {
  summary: {
    totalResources: number;
    totalUnits: number;
    availableResources: number;
    availableUnits: number;
    totalBookings: number;
    pendingRequests: number;
    approvedBookings: number;
    currentlyIssuedBookings: number;
    currentlyIssuedUnits: number;
    completedBookings: number;
    overdueReturns: number;
    utilizationRate: number;
  };
  monthlyBookings: Array<{
    month: string;
    bookings: number;
    issued: number;
    completed: number;
  }>;
  categoryDistribution: Array<{
    category: string;
    resources: number;
    totalUnits: number;
    availableUnits: number;
    bookings: number;
  }>;
  topResources: Array<{
    _id: string;
    name: string;
    resourceCode: string;
    category: string;
    bookingCount: number;
    totalBookedUnits: number;
    utilizationPercent: number;
  }>;
  statusBreakdown: Array<{
    status: string;
    count: number;
  }>;
  recentBookings: IBookingDTO[];
  pendingBookings: IBookingDTO[];
  recentResources: IResourceDTO[];
  overdueBookings: IBookingDTO[];
}
