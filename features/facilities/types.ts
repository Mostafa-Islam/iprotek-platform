/**
 * File: features/facilities/types.ts
 * Purpose: Types of the Facility Booking module (Step 37) used by the UI — ⚠ shapes of the API answers
 *          (src/facilities/…); client-safe (no server code). Times are instants (ISO), days are "YYYY-MM-DD".
 */

// Same values as the API enums (schema.prisma)
export const FACILITY_KINDS = ["GYM", "POOL", "BBQ", "HALL", "COURT", "MEETING_ROOM", "PLAYGROUND", "OTHER"] as const;
export type FacilityKind = (typeof FACILITY_KINDS)[number];
export type BookingMode = "SLOTS" | "FLEXIBLE";
export const BOOKING_STATUSES = ["REQUESTED", "CONFIRMED", "COMPLETED", "NO_SHOW", "CANCELLED", "REJECTED"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export const RESIDENT_TYPES = ["owner", "member", "master_tenant", "tenant_member"] as const;
export type ResidentType = (typeof RESIDENT_TYPES)[number];
export type RecordStatus = "ACTIVE" | "INACTIVE";

// Quick views of the Bookings page (dashboard links use the same ones)
export const BOOKING_VIEWS = ["to-approve", "today", "upcoming", "closure", "ended"] as const;
export type BookingView = (typeof BOOKING_VIEWS)[number];

// Photos (same limits as the API's facility.schema.ts)
export const MAX_FACILITY_PHOTOS = 10;
export const MAX_FACILITY_PHOTO_MB = 5;

// One weekday's window ("06:00"–"22:00", close may be "24:00"); null = closed. Index 0 = Sunday.
export type DayHours = { open: string; close: string } | null;
export type OpeningHours = DayHours[];

// ---------- Facilities ----------

export type Facility = {
    id: string;
    code: string;
    name: string;
    nameAr?: string;
    kind: FacilityKind;
    buildingId: string;
    buildingCode: string;
    buildingName: string;
    levelId?: string;
    levelCode?: string;
    levelName?: string;
    unitId?: string; // the common area
    unitNumber?: string;
    description?: string;
    rulesText?: string;
    capacity: number;
    maxGuests: number;
    mode: BookingMode;
    slotMinutes?: number;
    minMinutes: number;
    maxMinutes: number;
    openingHours: OpeningHours;
    minNoticeHours: number;
    maxAdvanceDays: number;
    cancelCutoffHours: number;
    maxPerDay?: number;
    maxPerWeek?: number;
    allowedTypes: ResidentType[];
    requiresApproval: boolean;
    fee?: number;
    deposit?: number;
    status: RecordStatus;
    mainPhotoId?: string;
    toApprove: number; // list only: bookings waiting
    upcoming: number; // list only: open bookings from now on
};

export type FacilityPhoto = { id: string; fileName: string; mimeType: string; size: number; isMain: boolean; uploadedByName: string; createdAt: string };

export type FacilityDetail = Facility & { photos: FacilityPhoto[]; closures: Closure[]; bookingCount: number };

export type FacilityFormOptions = {
    buildings: { id: string; code: string; name: string }[];
    levels: { id: string; buildingId: string; code: string; name: string }[];
    areas: { id: string; buildingId: string; levelId: string; number: string; type: string; facilityId: string | null }[];
};

// Who may do what on the office pages (from the user's permissions)
export type FacilityPermissions = { create: boolean; edit: boolean; delete: boolean; approve: boolean };

// ---------- Availability ----------

export type CellState = "free" | "full" | "closed" | "past";
export type Cell = { start: string; end: string; state: CellState; left: number };
export type GridBooking = { id: string; code: string; status: BookingStatus; start: string; end: string; pax: number; residentName: string; unitNumber: string };
export type AvailabilityDay = { date: string; cells: Cell[]; bookings?: GridBooking[] }; // bookings: office only
export type Availability = { facilityId: string; capacity: number; mode: BookingMode; today: string; days: AvailabilityDay[]; closures: { startsAt: string; endsAt: string; reason: string }[] };

// ---------- Bookings (office) ----------

export type Booking = {
    id: string;
    code: string;
    status: BookingStatus;
    startsAt: string;
    endsAt: string;
    guests: number;
    pax: number;
    notes?: string;
    officeNotes?: string;
    fee?: number;
    deposit?: number;
    source: "RESIDENT" | "OFFICE";
    bookedByName: string;
    decidedByName?: string;
    decidedAt?: string;
    reason?: string;
    rulesOverridden: boolean;
    closureFlag: boolean;
    closureNote?: string;
    closedAt?: string;
    createdAt: string;
    residentId?: string;
    residentName: string;
    facilityId: string;
    facilityCode: string;
    facilityName: string;
    facilityKind: FacilityKind;
    buildingId: string;
    buildingCode: string;
    buildingName: string;
    unitId: string;
    unitNumber: string;
};

export type BookingEvent = { id: string; type: string; note?: string; actorType: "RESIDENT" | "OFFICE" | "SYSTEM"; actorName: string; at: string };
export type BookingDetail = Booking & { events: BookingEvent[] };

export type BookingCounts = { toApprove: number; today: number; upcoming: number; closure: number; ended: number };

export type BookingFormOptions = {
    facilities: Pick<Facility, "id" | "code" | "name" | "kind" | "buildingId" | "capacity" | "maxGuests" | "mode" | "slotMinutes" | "minMinutes" | "maxMinutes" | "openingHours" | "allowedTypes" | "requiresApproval">[];
    residents: { residentId: string; name: string; type: ResidentType; buildingId: string; unitId: string; unitNumber: string }[];
    canOverride: boolean;
};

// ---------- Closures and blocked units ----------

export type Closure = {
    id: string;
    facilityId?: string;
    facilityCode?: string;
    facilityName?: string;
    wholeBuilding: boolean;
    buildingId?: string;
    buildingCode?: string;
    buildingName?: string;
    startsAt: string;
    endsAt: string;
    reason: string;
    createdByName: string;
    createdAt: string;
    flagged: number; // open bookings still waiting for the office's decision
};

// MANUAL = by the office · ARREARS = set and cleared by the rent arrears rule of Leasing (Step 40)
export const BLOCK_SOURCES = ["MANUAL", "ARREARS"] as const;
export type BlockSource = (typeof BLOCK_SOURCES)[number];
export type UnitBlock = { id: string; source: BlockSource; reason: string; blockedByName: string; createdAt: string; unitId: string; unitNumber: string; buildingId: string; buildingCode: string; buildingName: string };

// ---------- Residents ----------

export type MyBooking = {
    id: string;
    code: string;
    status: BookingStatus;
    startsAt: string;
    endsAt: string;
    guests: number;
    notes?: string;
    fee?: number;
    deposit?: number;
    reason?: string;
    closureFlag: boolean;
    residentName: string;
    createdAt: string;
    facilityId: string;
    facilityName: string;
    facilityKind: FacilityKind;
    buildingName: string;
    cancelCutoffHours: number;
    canCancel: boolean;
};

export type MyBookings = { resident: boolean; unitNumber?: string; buildingName?: string; blockedReason?: string; bookings: MyBooking[] };

export type MyFacility = Pick<
    Facility,
    | "id" | "name" | "nameAr" | "kind" | "description" | "rulesText" | "capacity" | "maxGuests" | "mode" | "slotMinutes" | "minMinutes" | "maxMinutes" | "openingHours"
    | "minNoticeHours" | "maxAdvanceDays" | "cancelCutoffHours" | "maxPerDay" | "maxPerWeek" | "requiresApproval" | "fee" | "deposit"
> & { levelName?: string; areaNumber?: string; photoIds: string[]; canBook: boolean };

export type MyFacilities = { resident: boolean; buildingName?: string; unitNumber?: string; facilities: MyFacility[] };
