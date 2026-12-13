/**
 * File: features/facilities/dashboard/data.ts
 * Purpose: Reads the Facility Booking dashboard (GET /facility-dashboard). cache() = one API call per page request, shared
 *          by the module's widgets. Only called when the company has the module (§3.1-7 — the widgets check it first).
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { cache } from "react";
import { apiGet } from "@/lib/api";
import type { FacilityDashboard } from "./types";

export const getFacilityDashboard = cache(async (): Promise<FacilityDashboard | undefined> => apiGet<FacilityDashboard>("/facility-dashboard"));
