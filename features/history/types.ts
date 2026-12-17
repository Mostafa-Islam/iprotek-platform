/**
 * File: features/history/types.ts
 * Purpose: Types of the unit / building history (CORE, Step 31).
 *          ⚠ Mirror of the API src/history/history.types.ts (HistoryEvent, HistorySummary) — change both.
 */

// Event types = the "Type" filter (same order as the API)
export const HISTORY_TYPES = ["work-order", "ppm", "work-request", "appointment", "defect", "booking", "lease", "service", "inspection", "asset", "parts", "resident", "change"] as const; // "appointment" = tenant visits (Step 35), "defect" = DLP defects (Step 36), "booking" = facility bookings (Step 37), "lease" = leases / contracts (Step 38), "service" / "inspection" = service requests and move-in / move-out forms (Step 43)
export type HistoryEventType = (typeof HISTORY_TYPES)[number];

// One thing that happened in the place
export type HistoryEvent = {
    id: string;
    type: HistoryEventType;
    kind: string; // created / moved-in / moved-out / installed / moved / status / disposed / deleted / issue / return / update…
    at: string; // ISO instant
    allDay?: boolean; // show the date only (move-in / move-out, install date)
    endAt?: string | null; // completed (work orders)
    title: string;
    code?: string | null;
    href?: string | null;
    status?: string | null; // raw WO / request status
    place?: { label: string; href: string } | null; // building history: "03 / U-0301"
    who?: string | null;
    cost?: number | null; // QAR
};

// Cards above the timeline (null = not for this user / module off). They IGNORE the type and status filters.
export type HistorySummary = {
    workOrders: number | null; // created in the period
    openWorkOrders: number | null; // open now, any date
    lastService: string | null; // ISO, any date
    maintenanceCost: number | null; // labor + parts in the period
    movedIn: number | null;
    movedOut: number | null;
};

// What GET /units/:id/history and /buildings/:id/history answer
export type HistoryResult = {
    place: { kind: "unit" | "building"; code: string; name: string };
    filters: { from: string; to: string; types: HistoryEventType[] | null; status: string[] | null };
    limit: number; // 1,000
    events: HistoryEvent[];
    total: number;
    truncated: boolean; // more than the limit → "narrow the period"
    summary: HistorySummary;
};

// The filters of the History tab (from the URL; empty = the API's default: last 12 months, every type / status)
export type HistoryFilters = { from?: string; to?: string; type?: HistoryEventType; status?: string };

// Whose history: "units" / "buildings" = the API path
export type HistoryPlaceKind = "units" | "buildings";
