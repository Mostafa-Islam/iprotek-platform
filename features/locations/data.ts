/**
 * File: features/locations/data.ts
 * Purpose: Data access for the Locations module.
 * Pages call these functions only. Today they return mock data;
 * later only this file changes to call the NestJS API.
 */
import { BUILDINGS, LEVELS, UNITS } from "./mock";
import type { Building, Level, Unit } from "./types";

// All buildings of the current company
export async function getBuildings(): Promise<Building[]> {
  return BUILDINGS;
}

// One building by its ID (for the detail page); undefined if not found
export async function getBuildingById(id: string): Promise<Building | undefined> {
  return BUILDINGS.find((b) => b.id === id);
}

// All levels (optionally only one building's levels)
export async function getLevels(buildingId?: string): Promise<Level[]> {
  return buildingId ? LEVELS.filter((l) => l.buildingId === buildingId) : LEVELS;
}

// All units + common areas (optionally only one building's)
export async function getUnits(buildingId?: string): Promise<Unit[]> {
  return buildingId ? UNITS.filter((u) => u.buildingId === buildingId) : UNITS;
}

// Building names as dropdown options, e.g. for table filters and forms
export async function getBuildingOptions(): Promise<{ label: string; value: string }[]> {
  return BUILDINGS.map((b) => ({ label: b.name, value: b.name }));
}

// One unit by its ID (for the unit detail page); undefined if not found
export async function getUnitById(id: string): Promise<Unit | undefined> {
  return UNITS.find((u) => u.id === id);
}
