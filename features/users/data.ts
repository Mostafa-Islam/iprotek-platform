/**
 * File: features/users/data.ts
 * Purpose: Data access for users (residents). Mock data now, NestJS API later.
 */
import { RESIDENTS } from "./mock";
import type { Resident } from "./types";

// All residents (optionally only one building's)
export async function getResidents(buildingId?: string): Promise<Resident[]> {
    return buildingId ? RESIDENTS.filter((r) => r.buildingId === buildingId) : RESIDENTS;
}

// One resident by ID
export async function getResidentById(id: string): Promise<Resident | undefined> {
    return RESIDENTS.find((r) => r.id === id);
}

// Residents of one unit (for the unit detail page "Occupancy" tab later)
export async function getResidentsByUnit(unitId: string): Promise<Resident[]> {
    return RESIDENTS.filter((r) => r.unitId === unitId);
}