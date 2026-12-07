/**
 * File: features/maintenance/parts/tones.ts
 * Purpose: Labels, badge colors and filter options for parts: units, stock status (In stock / Low / Out),
 *          movement types; formatQuantity ("3 pcs", "2.5 liter").
 */
import type { BadgeTone } from "@/components/ui/badge";
import { PART_UNITS, type MovementType, type PartUnit, type StockStatus } from "./types";

export const UNIT_LABEL: Record<PartUnit, string> = { PCS: "pcs", BOX: "box", LITER: "liter", METER: "meter", KG: "kg", SET: "set" };
export const UNIT_OPTIONS = PART_UNITS.map((u) => ({ value: u, label: UNIT_LABEL[u] }));

// "3 pcs" / "2.5 liter" (rounded to cents, like the API)
export const formatQuantity = (n: number, unit: PartUnit) => `${Math.round(n * 100) / 100} ${UNIT_LABEL[unit]}`;

export const STOCK_STATUS_LABEL: Record<StockStatus, string> = { IN_STOCK: "In stock", LOW: "Low", OUT: "Out of stock" };
export const STOCK_STATUS_TONE: Record<StockStatus, BadgeTone> = { IN_STOCK: "success", LOW: "warning", OUT: "danger" };
export const STOCK_STATUS_OPTIONS = (Object.keys(STOCK_STATUS_LABEL) as StockStatus[]).map((s) => ({ value: s, label: STOCK_STATUS_LABEL[s] }));

export const MOVEMENT_LABEL: Record<MovementType, string> = { RECEIVE: "Received", ISSUE: "Issued", RETURN: "Returned", ADJUST: "Adjusted", TRANSFER: "Transferred" };
export const MOVEMENT_TONE: Record<MovementType, BadgeTone> = { RECEIVE: "success", ISSUE: "primary", RETURN: "teal", ADJUST: "warning", TRANSFER: "indigo" };
