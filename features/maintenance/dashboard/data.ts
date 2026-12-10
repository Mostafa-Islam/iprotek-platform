/**
 * File: features/maintenance/dashboard/data.ts
 * Purpose: Reads the Asset & Maintenance dashboard (GET /maintenance/dashboard). cache() = one API call per page
 *          request, shared by every maintenance widget. Only called when the company has the module (§3.1-7).
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { cache } from "react";
import { apiGet } from "@/lib/api";
import type { MaintenanceDashboard } from "./types";

export const getMaintenanceDashboard = cache(async (): Promise<MaintenanceDashboard | undefined> => apiGet<MaintenanceDashboard>("/maintenance/dashboard"));
