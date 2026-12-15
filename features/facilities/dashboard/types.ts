/**
 * File: features/facilities/dashboard/types.ts
 * Purpose: ⚠ Shape of GET /facility-dashboard (Step 37): each section only when the user may see it.
 */
import type { Booking, BookingStatus, FacilityKind } from "../types";

export type FacilityDashboardList = { total: number; rows: Booking[] };

// The resident's next bookings (reduced shape, like My Bookings)
export type MyNextBooking = { id: string; code: string; status: BookingStatus; startsAt: string; endsAt: string; facilityId: string; facilityName: string; facilityKind: FacilityKind; buildingName: string };

export type FacilityDashboard = {
    toApprove?: FacilityDashboardList; // facilities.approve
    today?: FacilityDashboardList; // facilities.view
    arrearsBlocks?: { total: number }; // facilities.view: units blocked for overdue rent (Step 40; none → left out)
    mine?: { total: number; rows: MyNextBooking[]; blockedReason: string | null }; // bookings.view, resident logins
};
