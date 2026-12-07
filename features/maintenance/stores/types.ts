/**
 * File: features/maintenance/stores/types.ts
 * Purpose: Types for stores = where spare parts are kept (Settings → Stores, Maintenance module).
 */
import type { PickerLists } from "@/features/locations/components/location-picker";

export type StoreStatus = "ACTIVE" | "INACTIVE";

export type Store = {
    id: string;
    name: string;            // unique per company
    buildingId?: string;     // optional place (a van has none)
    buildingName?: string;
    levelId?: string;
    levelName?: string;
    unitId?: string;
    unitNumber?: string;
    notes?: string;
    status: StoreStatus;     // INACTIVE = no receipts / issues / transfers in
    partCount: number;       // parts with stock here
    stockValue: number;      // QAR (quantity × part cost)
    movementCount: number;   // > 0 → can't be deleted
};

// GET /stores/form-options in the shapes the shared LocationPicker reads
export type StoreFormOptions = PickerLists;
