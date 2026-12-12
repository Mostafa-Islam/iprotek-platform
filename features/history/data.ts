/**
 * File: features/history/data.ts
 * Purpose: READ the unit / building history (CORE, Step 31) from the API: GET /units/:id/history and
 *          GET /buildings/:id/history with the tab's filters. The API merges the core sources (residents, record
 *          changes) and the company's module sources (Maintenance), each with its own permission and data scope.
 *          undefined = the API refused the filters (400) → the tab shows a message.
 */
import "server-only";
import { apiGet } from "@/lib/api";
import { historyApiQuery } from "./params";
import type { HistoryFilters, HistoryPlaceKind, HistoryResult } from "./types";

// History of one unit or building
export async function getHistory(kind: HistoryPlaceKind, id: string, filters: HistoryFilters): Promise<HistoryResult | undefined> {
    return apiGet<HistoryResult>(`/${kind}/${encodeURIComponent(id)}/history${historyApiQuery(filters)}`);
}
