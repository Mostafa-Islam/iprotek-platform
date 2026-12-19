/**
 * File: features/privileges/data.ts
 * Purpose: Reads the Privileges module from the API (Step 44). The API applies the company, the module, the permissions and the scope.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import type { ReportResult } from "@/features/reports/types";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { Attendees, Card, CardState, ClassDetail, ClassRow, MyCard, MyOffer, MySession, PartnerDetail, PartnerRow, PrivilegeOptions, Tier } from "./types";

export const getTiers = async () => (await apiGet<Tier[]>("/privilege-tiers")) ?? [];
export const getCards = async (filter: { state?: CardState; tierId?: string } = {}) => (await apiGet<{ rows: Card[]; truncated: boolean }>(`/privilege-cards${apiQuery(filter)}`)) ?? { rows: [], truncated: false };
export const getPrivilegeOptions = async (): Promise<PrivilegeOptions> => (await apiGet<PrivilegeOptions>("/privilege-cards/form-options")) ?? { tiers: [], buildings: [], areas: [], residents: [], scopeAll: false };
export const getPartners = async () => (await apiGet<PartnerRow[]>("/privilege-partners")) ?? [];
export const getPartner = (id: string) => apiGet<PartnerDetail>(`/privilege-partners/${id}`); // undefined → 404 page

export const getClasses = async () => (await apiGet<ClassRow[]>("/classes")) ?? [];
export const getClass = (id: string) => apiGet<ClassDetail>(`/classes/${id}`);
export const getAttendees = (sessionId: string) => apiGet<Attendees>(`/classes/sessions/${sessionId}/attendees`);

// ---------- Residents ----------

export const getMyCard = async () => (await apiGet<{ resident: boolean; card: MyCard | null }>("/my-privileges/card")) ?? { resident: false, card: null };
export const getMyOffers = async () => (await apiGet<MyOffer[]>("/my-privileges/offers")) ?? [];
export const getMyClasses = async () => (await apiGet<{ resident: boolean; sessions: MySession[] }>("/my-privileges/classes")) ?? { resident: false, sessions: [] };

// ---------- Reports ----------

export type PrivilegeReportFilters = { from: string; to: string; buildingId?: string; partnerId?: string };
export const getPrivilegeReport = (key: string, filters: PrivilegeReportFilters) => apiGet<ReportResult>(`/privilege-reports/${key}${apiQuery(filters)}`);
export const getPrivilegeReportOptions = async () => (await apiGet<{ buildings: { id: string; name: string }[]; partners: { id: string; name: string }[] }>("/privilege-reports/form-options")) ?? { buildings: [], partners: [] };
