/**
 * File: features/dashboard/types.ts
 * Purpose: Types of the core dashboard (GET /dashboard/core) and of the shared widget parts (client-safe).
 *          A missing section = the user may not see it. Weather (GET /dashboard/weather) has its own route (hero chip).
 */
import type { BadgeTone } from "@/components/ui/badge";
import type { AuditRow } from "@/features/audit-log/types";

export type CoreDashboard = {
    locations?: { buildings: number; units: number | null; occupiedUnits: number; rentableUnits: number; occupancyRate: number };
    people?: { activeResidents: number | null; activeStaff: number | null };
    activity?: { rows: AuditRow[]; total: number };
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
