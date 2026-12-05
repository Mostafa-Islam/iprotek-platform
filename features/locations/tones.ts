/**
 * File: features/locations/tones.ts
 * Purpose: Badge colors for building types and unit types — shared by all
 * Locations tables and detail pages so the same type always has the same color.
 */
import type { BadgeTone } from "@/components/ui/badge";
import type { BuildingType, UnitType } from "./types";

export const UNIT_TYPE_TONE: Record<UnitType, BadgeTone> = {
  Apartment: "primary",
  Office: "indigo",
  Retail: "purple",
  Parcel: "warning",
  Parking: "neutral",
  "Common Area": "teal",
};

// Same list as dropdown options for filters
export const UNIT_TYPE_OPTIONS = Object.keys(UNIT_TYPE_TONE).map((t) => ({ label: t, value: t }));

// Badge color for each building type
export const BUILDING_TYPE_TONE: Record<BuildingType, BadgeTone> = {
  Residential: "primary",
  Commercial: "indigo",
  Mixed: "purple",
  Highrise: "warning",
  Compound: "teal",
};

// Building types as dropdown options
export const BUILDING_TYPE_OPTIONS = Object.keys(BUILDING_TYPE_TONE).map((t) => ({ label: t, value: t }));
