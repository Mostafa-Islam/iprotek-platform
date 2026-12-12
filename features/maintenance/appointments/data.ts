/**
 * File: features/maintenance/appointments/data.ts
 * Purpose: Reads tenant appointments from the NestJS API (Step 35) + adapters API → front-end types:
 *          the Appointments list (work-order scope, quick views), the visits of one work order (card on its page) and
 *          the resident's "My appointments".
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { Appointment, AppointmentCounts, AppointmentEvent, AppointmentView, ResidentAppointment, VisitContact, WorkOrderVisits } from "./types";

// The API sends null for empty fields: optional front fields arrive as "value | null"
type Nullable<T> = { [K in keyof T]-?: undefined extends T[K] ? Exclude<T[K], undefined> | null : T[K] };
const opt = <T,>(v: T | null | undefined) => v ?? undefined;

type ApiEvent = Nullable<AppointmentEvent>;
type ApiAppointment = Omit<Nullable<Appointment>, "events"> & { events?: ApiEvent[] };

// API row → front-end Appointment (nulls → undefined)
function toAppointment(a: ApiAppointment): Appointment {
    return {
        ...a,
        startsAt: opt(a.startsAt),
        endsAt: opt(a.endsAt),
        contactResidentId: opt(a.contactResidentId),
        contactName: opt(a.contactName),
        contactPhone: opt(a.contactPhone),
        notes: opt(a.notes),
        residentNote: opt(a.residentNote),
        outcomeNote: opt(a.outcomeNote),
        bookedByName: opt(a.bookedByName),
        bookedAt: opt(a.bookedAt),
        confirmedByName: opt(a.confirmedByName),
        confirmedAt: opt(a.confirmedAt),
        confirmedVia: opt(a.confirmedVia),
        closedAt: opt(a.closedAt),
        dueDate: opt(a.dueDate),
        vendorName: opt(a.vendorName),
        events: a.events?.map((e) => ({ ...e, fromStartsAt: opt(e.fromStartsAt), fromEndsAt: opt(e.fromEndsAt), startsAt: opt(e.startsAt), endsAt: opt(e.endsAt), note: opt(e.note) })),
    };
}

// Filters of GET /appointments (the quick view is applied by the API, company time zone)
export type AppointmentListFilter = { view?: AppointmentView; workOrderId?: string };

// The Appointments page: rows of the view + the 4 quick-view counts
export async function getAppointments(filter: AppointmentListFilter = {}): Promise<{ appointments: Appointment[]; counts: AppointmentCounts; truncated: boolean }> {
    const res = await apiGet<{ appointments: ApiAppointment[]; counts: AppointmentCounts; truncated: boolean }>(`/appointments${apiQuery(filter)}`);
    return { appointments: (res?.appointments ?? []).map(toAppointment), counts: res?.counts ?? { toBook: 0, today: 0, week: 0, noAccess: 0 }, truncated: !!res?.truncated };
}

// The visits of one work order (newest first, with their history), contact choices and whether a new one can be booked
export async function getWorkOrderVisits(workOrderId: string): Promise<WorkOrderVisits | undefined> {
    const res = await apiGet<{ appointments: ApiAppointment[]; contacts: Nullable<VisitContact>[]; defaultContactId: string | null; canBook: boolean; bookProblem: string | null }>(
        `/work-orders/${workOrderId}/appointments`,
    );
    if (!res) return undefined;
    return {
        appointments: res.appointments.map(toAppointment),
        contacts: res.contacts.map((c) => ({ ...c, phone: opt(c.phone) })),
        defaultContactId: opt(res.defaultContactId),
        canBook: res.canBook,
        bookProblem: opt(res.bookProblem),
    };
}

// "My appointments" (resident login): visits of my current unit
export async function getMyAppointments(): Promise<{ resident: boolean; unitNumber?: string; appointments: ResidentAppointment[] }> {
    const res = await apiGet<{ resident: boolean; unitNumber: string | null; appointments: Nullable<ResidentAppointment>[] }>("/my-appointments");
    return {
        resident: !!res?.resident,
        unitNumber: opt(res?.unitNumber),
        appointments: (res?.appointments ?? []).map((a) => ({ ...a, startsAt: opt(a.startsAt), endsAt: opt(a.endsAt), residentNote: opt(a.residentNote), confirmedAt: opt(a.confirmedAt), who: opt(a.who) })),
    };
}
