/**
 * File: features/platform/data.ts
 * Purpose: READ — Super Admin portal data from the API (/platform/…, always with the platform login token).
 *          Module dates come as UTC-midnight date-times → "YYYY-MM-DD".
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { CompanyDetail, CompanyModuleInfo, CompanyRow, PlatformOverview, SupportVisit } from "./types";

// "2026-12-08T00:00:00.000Z" → "2026-12-08"
const dateOnly = (iso: string | null) => (iso ? iso.slice(0, 10) : null);

// API module row → front-end (plain dates)
const toModule = (m: CompanyModuleInfo): CompanyModuleInfo => ({ ...m, startsAt: dateOnly(m.startsAt), expiresAt: dateOnly(m.expiresAt) });

// Overview stats + latest companies
export async function getPlatformOverview(): Promise<PlatformOverview | undefined> {
    return apiGet<PlatformOverview>("/platform/overview");
}

// All companies (filters are applied in the table)
export async function getCompanies(): Promise<CompanyRow[]> {
    return (await apiGet<CompanyRow[]>("/platform/companies")) ?? [];
}

// One company (undefined = not found)
export async function getCompany(id: string): Promise<CompanyDetail | undefined> {
    const company = await apiGet<CompanyDetail>(`/platform/companies/${id}`);
    return company && { ...company, modules: company.modules.map(toModule) };
}

// Support visits of a company, newest first
export async function getSupportLog(id: string): Promise<SupportVisit[]> {
    return (await apiGet<SupportVisit[]>(`/platform/companies/${id}/support-log`)) ?? [];
}
