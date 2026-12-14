/**
 * File: features/leasing/dashboard/data.ts
 * Purpose: Reads the Leasing dashboard (GET /leasing-dashboard). cache() = one API call per page request, shared by the
 *          module's widgets. Only called when the company has the module (§3.1-7 — the catalog checks it first).
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { cache } from "react";
import { apiGet } from "@/lib/api";
import type { LeasingDashboard } from "./types";

export const getLeasingDashboard = cache(async (): Promise<LeasingDashboard | undefined> => apiGet<LeasingDashboard>("/leasing-dashboard"));
