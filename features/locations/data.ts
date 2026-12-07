/**
 * File: features/locations/data.ts
 * Purpose: Data access for the Locations module.
 * Pages call these functions only. Everything comes from the NestJS API;
 * the adapters below turn API shapes into the types the UI already uses.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { Building, BuildingType, Level, Unit, UnitType } from "./types";

// ---------- API shapes (what NestJS returns) ----------

// Fields shared by the list and the detail response
type ApiBuildingBase = {
  id: string;
  code: string;
  name: string;
  type: string;
  status: "ACTIVE" | "INACTIVE";
  nameAr: string | null;
  city: string | null;
  zone: string | null;
  street: string | null;
  buildingNo: string | null;
  latitude: string | null;  // Prisma Decimal → comes as a string in JSON
  longitude: string | null;
};

// GET /buildings → one row
type ApiBuildingRow = ApiBuildingBase & {
  levelsCount: number;
  unitsCount: number;
  occupiedUnits: number;
};

// GET /buildings/:id → building with levels and their units
type ApiBuildingDetail = ApiBuildingBase & {
  levels: { units: { category: "UNIT" | "AREA"; occupied: boolean }[] }[];
};

// ---------- Adapter: API shape → front-end Building ----------

// "residential" → "Residential"
function toBuildingType(type: string): BuildingType {
  return (type.charAt(0).toUpperCase() + type.slice(1)) as BuildingType;
}

// "Porto Arabia, Zone 66, Doha" (skips empty parts)
function toAddress(b: ApiBuildingBase): string {
  return [b.street, b.zone && `Zone ${b.zone}`, b.city].filter(Boolean).join(", ");
}

// Builds the Building object the UI already uses
function toBuilding(b: ApiBuildingBase, counts: { levels: number; units: number; occupied: number }): Building {
  return {
    id: b.id,
    code: b.code,
    name: b.name,
    type: toBuildingType(b.type),
    address: toAddress(b),
    levels: counts.levels,
    units: counts.units,
    occupiedUnits: counts.occupied,
    status: b.status === "ACTIVE" ? "active" : "inactive",
    tags: [],

    // Raw fields for the Edit Building form (null → undefined)
    nameAr: b.nameAr ?? undefined,
    city: b.city ?? undefined,
    zone: b.zone ?? undefined,
    street: b.street ?? undefined,
    buildingNo: b.buildingNo ?? undefined,
    latitude: b.latitude == null ? undefined : Number(b.latitude),
    longitude: b.longitude == null ? undefined : Number(b.longitude),
  };
}

// ---------- Functions used by pages ----------

// All buildings of the current company (from the API)
export async function getBuildings(): Promise<Building[]> {
  const rows = (await apiGet<ApiBuildingRow[]>("/buildings")) ?? [];
  return rows.map((b) =>
    toBuilding(b, { levels: b.levelsCount, units: b.unitsCount, occupied: b.occupiedUnits }),
  );
}

// One building by its ID (for the detail page); undefined if not found
export async function getBuildingById(id: string): Promise<Building | undefined> {
  const b = await apiGet<ApiBuildingDetail>(`/buildings/${id}`);
  if (!b) return undefined;

  // Count rentable units only (common areas are not part of occupancy)
  const units = b.levels.flatMap((l) => l.units).filter((u) => u.category === "UNIT");
  return toBuilding(b, {
    levels: b.levels.length,
    units: units.length,
    occupied: units.filter((u) => u.occupied).length,
  });
}

// ---------- Levels and units ----------

// GET /levels → one row
type ApiLevelRow = {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
  buildingId: string;
  buildingName: string;
  unitsCount: number;
  totalUnits: number; // units + common areas
  occupiedUnits: number;
  unitTypes: string[]; // e.g. ["apartment", "area"]
};

// GET /units → one row
type ApiUnitRow = {
  id: string;
  number: string;
  category: "UNIT" | "AREA";
  type: string;
  areaSqm: string | null; // Prisma sends Decimal as a string
  occupied: boolean;
  buildingId: string;
  buildingName: string;
  levelId: string;
  levelName: string;
};

// API type → front-end UnitType (unknown types fall back to Apartment)
const UNIT_TYPE_MAP: Record<string, UnitType> = {
  apartment: "Apartment",
  office: "Office",
  retail: "Retail",
  shop: "Retail",
  parcel: "Parcel",
  parking: "Parking",
  area: "Common Area",
};
const toUnitType = (type: string): UnitType => UNIT_TYPE_MAP[type] ?? "Apartment";

// "plant-room" → "Plant Room" (display name for common areas)
const titleCase = (s: string) => s.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

// API level → front-end Level
function toLevel(l: ApiLevelRow): Level {
  return {
    id: l.id,
    code: l.code,
    buildingId: l.buildingId,
    buildingName: l.buildingName,
    name: l.name,
    order: l.sortOrder,
    units: l.unitsCount,
    totalUnits: l.totalUnits,
    occupiedUnits: l.occupiedUnits,
    unitTypes: l.unitTypes.map(toUnitType),
  };
}

// API unit → front-end Unit
function toUnit(u: ApiUnitRow): Unit {
  const isArea = u.category === "AREA";
  return {
    id: u.id,
    code: u.number,
    name: isArea ? titleCase(u.type) : u.number,
    category: isArea ? "area" : "unit",
    type: isArea ? "Common Area" : toUnitType(u.type),
    rawType: u.type,
    buildingId: u.buildingId,
    buildingName: u.buildingName,
    levelId: u.levelId,
    levelName: u.levelName,
    areaSqm: Number(u.areaSqm ?? 0),
    occupancy: u.occupied ? "occupied" : "vacant",
    leasable: !isArea,
    status: "active",
  };
}

// "?buildingId=…" only when a building is given
const byBuilding = (buildingId?: string) => (buildingId ? `?buildingId=${buildingId}` : "");

// All levels (optionally only one building's levels)
export async function getLevels(buildingId?: string): Promise<Level[]> {
  const rows = (await apiGet<ApiLevelRow[]>(`/levels${byBuilding(buildingId)}`)) ?? [];
  return rows.map(toLevel);
}

// All units + common areas (optionally only one building's)
export async function getUnits(buildingId?: string): Promise<Unit[]> {
  const rows = (await apiGet<ApiUnitRow[]>(`/units${byBuilding(buildingId)}`)) ?? [];
  return rows.map(toUnit);
}

// Building names as dropdown options, e.g. for table filters and forms
export async function getBuildingOptions(): Promise<{ label: string; value: string }[]> {
  const buildings = await getBuildings();
  return buildings.map((b) => ({ label: b.name, value: b.name }));
}

// One unit by its ID (for the unit detail page); undefined if not found
export async function getUnitById(id: string): Promise<Unit | undefined> {
  const u = await apiGet<ApiUnitRow>(`/units/${id}`);
  return u ? toUnit(u) : undefined;
}