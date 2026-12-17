/**
 * File: features/dashboard/types.ts
 * Purpose: Types of the core dashboard (GET /dashboard/core) and of the shared widget parts (client-safe).
 *          A missing section = the user may not see it. Weather (GET /dashboard/weather) has its own route (hero chip).
 */
import type { BadgeTone } from "@/components/ui/badge";
import type { AuditRow } from "@/features/audit-log/types";
import type { JobToRate, Rating } from "@/features/ratings/types";

export type CoreDashboard = {
    locations?: { buildings: number; units: number | null; occupiedUnits: number; rentableUnits: number; occupancyRate: number };
    people?: { activeResidents: number | null; activeStaff: number | null };
    activity?: { rows: AuditRow[]; total: number };
    // residents.view + resident-documents.view: residents with an expired / expiring document (= /users?documents=…)
    // and the 5 documents that expire first (expiry rule in the API)
    documents?: { expired: number; expiring: number; top: DocumentAlertRow[] };
    lowRatings?: { total: number; rows: Rating[] }; // ratings.view: 1–2 stars, not handled yet (Step 43)
    toRate?: { total: number; rows: JobToRate[] }; // ratings.create: a resident's finished jobs still to rate
};

// One row of "Documents expiring" (kind values = the API's ResidentDocumentKind)
export type DocumentAlertRow = {
    documentId: string;
    residentId: string;
    residentName: string;
    unitNumber: string;
    kind: "QID" | "PASSPORT" | "LEASE_CONTRACT" | "OWNERSHIP_DEED" | "TENANCY_REGISTRATION" | "OTHER";
    expiryDate: string; // "YYYY-MM-DD"
    expiryDays: number; // negative = expired
    alert: "soon" | "expired";
};

// One row of a top-5 list (TopList)
export type TopRow = {
    key: string;
    href: string;
    primary: string; // e.g. "WO-000123 · Leaking pipe"
    secondary?: string; // e.g. building, requester
    badge?: { label: string; tone: BadgeTone };
    right?: string; // e.g. a date, "3 days late"
    rightTone?: "danger"; // e.g. "3 days late" in red
    accent?: KpiTone; // start border colour of this row (default: the list's)
};

// Tone of a KPI tile (design tokens)
export type KpiTone = "primary" | "success" | "warning" | "danger" | "purple" | "indigo" | "teal";

// Conditions the API sends (src/integrations/weather/weather.types.ts WEATHER_CONDITIONS — keep both lists the same)
export type WeatherCondition = "clear" | "partly-cloudy" | "cloudy" | "fog" | "drizzle" | "rain" | "snow" | "thunderstorm" | "unknown";

// GET /dashboard/weather → { weather } (null = off or unavailable). Label and heat alert come from the API.
export type WeatherReading = {
    tempC: number;
    feelsLikeC: number;
    humidity: number; // %
    highC: number; // today (company time zone)
    lowC: number;
    code: number; // WMO weather code
    isDay: boolean;
    observedAt: string; // UTC ISO
    condition: WeatherCondition;
    label: string; // e.g. "Partly cloudy"
    heatAlert: boolean; // feels like ≥ 45 °C (API rule)
    source: string; // e.g. "Open-Meteo"
};
