/**
 * File: features/facilities/data.ts
 * Purpose: Reads the Facility Booking module from the NestJS API (Step 37) + adapters API → front-end types:
 *          office — facilities, form options, availability, bookings (+ counts), one booking, closures, blocked units;
 *          residents — My Bookings, my building's facilities, their availability (free / full only).
 *          The API applies the company, the module, the permissions and the data scope.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type {
    Availability,
    Booking,
    BookingCounts,
    BookingDetail,
    BookingFormOptions,
    BookingStatus,
    BookingView,
    Closure,
    Facility,
    FacilityDetail,
    FacilityFormOptions,
    MyBookings,
    MyFacilities,
    BlockSource,
    UnitBlock,
} from "./types";

// The API sends null for empty optional fields; the UI types use undefined (one level deep)
type FromApi<T> = { [K in keyof T]-?: undefined extends T[K] ? Exclude<T[K], undefined> | null : T[K] };
function noNulls<T extends object>(row: FromApi<T>): T {
    return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v === null ? undefined : v])) as T;
}

// ---------- Facilities ----------

// Facilities in the user's scope (+ bookings to approve / coming up per facility)
export async function getFacilities(filter: { buildingId?: string; status?: string; kind?: string; search?: string } = {}): Promise<Facility[]> {
    const rows = (await apiGet<FromApi<Facility>[]>(`/facilities${apiQuery(filter)}`)) ?? [];
    return rows.map((r) => noNulls<Facility>(r));
}

// One facility + photos and closures that haven't ended; undefined → 404 page
export async function getFacility(id: string): Promise<FacilityDetail | undefined> {
    const row = await apiGet<FromApi<Facility> & { photos: FacilityDetail["photos"]; closures: FromApi<Closure>[]; bookingCount: number }>(`/facilities/${id}`);
    if (!row) return undefined;
    return { ...noNulls<Facility>(row), toApprove: 0, upcoming: 0, photos: row.photos, closures: row.closures.map((c) => noNulls<Closure>({ ...c, flagged: 0 })), bookingCount: row.bookingCount };
}

// Buildings / levels / common areas in scope (Add / Edit Facility form)
export async function getFacilityFormOptions(): Promise<FacilityFormOptions | undefined> {
    return apiGet<FacilityFormOptions>("/facilities/form-options");
}

// The grid of 1–7 days from "from" (default: company today) with who booked (office)
export async function getAvailability(id: string, from?: string, days = 1): Promise<Availability | undefined> {
    return apiGet<Availability>(`/facilities/${id}/availability${apiQuery({ from, days: String(days) })}`);
}

// ---------- Bookings (office) ----------

export type BookingFilter = { view?: BookingView; status?: BookingStatus[]; facilityId?: string; buildingId?: string; unitId?: string; from?: string; to?: string; search?: string };

// Bookings of the filter + the quick-view counts
export async function getBookings(filter: BookingFilter = {}): Promise<{ bookings: Booking[]; counts: BookingCounts; today: string; truncated: boolean }> {
    const answer = await apiGet<{ bookings: FromApi<Booking>[]; counts: BookingCounts; today: string; truncated: boolean }>(
        `/bookings${apiQuery({ ...filter, status: filter.status?.join(",") })}`,
    );
    if (!answer) return { bookings: [], counts: { toApprove: 0, today: 0, upcoming: 0, closure: 0, ended: 0 }, today: "", truncated: false };
    return { ...answer, bookings: answer.bookings.map((b) => noNulls<Booking>(b)) };
}

// One booking + its timeline; undefined → 404 page
export async function getBooking(id: string): Promise<BookingDetail | undefined> {
    const row = await apiGet<FromApi<Booking> & { events: (BookingDetail["events"][number] & { note: string | null })[] }>(`/bookings/${id}`);
    if (!row) return undefined;
    return { ...noNulls<Booking>(row), events: row.events.map((e) => ({ ...e, note: e.note ?? undefined })) };
}

// ACTIVE facilities + current residents of their buildings (Book for a resident, Block a unit)
export async function getBookingFormOptions(): Promise<BookingFormOptions | undefined> {
    return apiGet<BookingFormOptions>("/bookings/form-options");
}

// ---------- Closures and blocked units ----------

export async function getClosures(filter: { facilityId?: string; buildingId?: string; past?: boolean } = {}): Promise<Closure[]> {
    const rows = (await apiGet<FromApi<Closure>[]>(`/facility-closures${apiQuery({ ...filter, past: filter.past ? "1" : undefined })}`)) ?? [];
    return rows.map((r) => noNulls<Closure>(r));
}

export async function getUnitBlocks(filter: { source?: BlockSource } = {}): Promise<UnitBlock[]> {
    return (await apiGet<UnitBlock[]>(`/facility-unit-blocks${filter.source ? `?source=${filter.source}` : ""}`)) ?? [];
}

// ---------- Residents ----------

// My unit's bookings (+ whether the unit is blocked); not a resident → resident: false
export async function getMyBookings(): Promise<MyBookings> {
    const answer = await apiGet<FromApi<Omit<MyBookings, "bookings">> & { bookings: FromApi<MyBookings["bookings"][number]>[] }>("/my-bookings");
    if (!answer) return { resident: false, bookings: [] };
    return { ...noNulls<Omit<MyBookings, "bookings">>(answer), bookings: answer.bookings.map((b) => noNulls<MyBookings["bookings"][number]>(b)) };
}

// ACTIVE facilities of my building
export async function getMyFacilities(): Promise<MyFacilities> {
    const answer = await apiGet<FromApi<Omit<MyFacilities, "facilities">> & { facilities: FromApi<MyFacilities["facilities"][number]>[] }>("/my-bookings/facilities");
    if (!answer) return { resident: false, facilities: [] };
    return { ...noNulls<Omit<MyFacilities, "facilities">>(answer), facilities: answer.facilities.map((f) => noNulls<MyFacilities["facilities"][number]>(f)) };
}

// Free / full / closed cells of one of my building's facilities (never who booked)
export async function getMyAvailability(id: string, from?: string, days = 1): Promise<Availability | undefined> {
    return apiGet<Availability>(`/my-bookings/facilities/${id}/availability${apiQuery({ from, days: String(days) })}`);
}
