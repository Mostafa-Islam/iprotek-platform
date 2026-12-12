/**
 * File: features/maintenance/appointments/types.ts
 * Purpose: Types for tenant appointments (Step 35, Maintenance module) — a visit to an occupied unit for one work order,
 *          agreed with the unit's resident. Status values are the same as the API enum. ⚠ Shapes mirror the API's
 *          AppointmentsService answers (office list / work-order visits / the resident's "My appointments").
 */
import type { WorkOrderStatus } from "../work-orders/types";

export const APPOINTMENT_STATUSES = ["TO_BOOK", "PROPOSED", "CONFIRMED", "DONE", "NO_ACCESS", "CANCELLED"] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

// Quick views of the Appointments page (dashboard links use the same ones)
export const APPOINTMENT_VIEWS = ["to-book", "today", "week", "no-access"] as const;
export type AppointmentView = (typeof APPOINTMENT_VIEWS)[number];

// One step of a visit's history
export type AppointmentEvent = {
    id: string;
    type: "CREATED" | "PROPOSED" | "RESCHEDULED" | "CONFIRMED" | "CHANGE_REQUESTED" | "CONTACT_CHANGED" | "DONE" | "NO_ACCESS" | "CANCELLED";
    fromStartsAt?: string;
    fromEndsAt?: string;
    startsAt?: string;
    endsAt?: string;
    note?: string;
    actorType: "OFFICE" | "RESIDENT" | "SYSTEM";
    actorName: string;
    at: string;
};

// A visit as the office sees it (list row, work-order card)
export type Appointment = {
    id: string;
    status: AppointmentStatus;
    startsAt?: string; // instants; shown in the company time zone
    endsAt?: string;
    contactResidentId?: string;
    contactName?: string;
    contactPhone?: string; // only for users who book visits (work-orders.edit)
    notes?: string; // office notes — never shown to residents
    residentNote?: string; // the resident's "another time please" text
    changeRequested: boolean;
    outcomeNote?: string; // no-access reason / done note / cancel reason
    rescheduleCount: number;
    bookedByName?: string;
    bookedAt?: string;
    confirmedByName?: string;
    confirmedAt?: string;
    confirmedVia?: "OFFICE" | "RESIDENT";
    closedAt?: string;
    createdAt: string;
    buildingId: string;
    buildingName: string;
    unitId: string;
    unitNumber: string;
    workOrderId: string;
    woNumber: string;
    workOrderTitle: string;
    workOrderStatus: WorkOrderStatus;
    dueDate?: string; // plain date of the work order
    fromPpm: boolean;
    assignees: { id: string; name: string }[];
    vendorName?: string;
    events?: AppointmentEvent[]; // work-order card only
};

// A current resident of the unit (contact choices)
export type VisitContact = { residentId: string; name: string; type: string; phone?: string };

// GET /work-orders/:id/appointments
export type WorkOrderVisits = {
    appointments: Appointment[]; // newest first
    contacts: VisitContact[];
    defaultContactId?: string;
    canBook: boolean; // a new visit can be booked now
    bookProblem?: string; // why not ("Common areas don't need a tenant appointment"…)
};

// GET /appointments counts of the quick views
export type AppointmentCounts = Record<"toBook" | "today" | "week" | "noAccess", number>;

// GET /my-appointments row: no costs, notes, phones, staff ids, timeline or work-order id
export type ResidentAppointment = {
    id: string;
    status: AppointmentStatus;
    startsAt?: string;
    endsAt?: string;
    residentNote?: string;
    changeRequested: boolean;
    confirmedAt?: string;
    unitNumber: string;
    buildingName: string;
    title: string;
    kind: "preventive" | "repair";
    who?: string; // technician names, or the vendor company
    canConfirm: boolean;
    canRequestChange: boolean;
};
