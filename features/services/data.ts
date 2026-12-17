/**
 * File: features/services/data.ts
 * Purpose: Reads the Resident Services module from the API (Step 43): catalogue, service requests, move-in / move-out forms, and the
 *          residents' own side. The API applies the company, the module, the permissions and the data scope.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { cache } from "react";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type {
    Inspection,
    InspectionKind,
    InspectionList,
    InspectionRow,
    InspectionStatus,
    InspectionStay,
    MyForms,
    MyServices,
    OfferedService,
    RequestFormOptions,
    RequestList,
    RequestView,
    Service,
    ServiceFormOptions,
    ServiceRequest,
    ServiceRequestDetail,
    Slots,
} from "./types";

// ---------- Catalogue ----------

export const getServices = async () => (await apiGet<Service[]>("/services")) ?? [];
export const getServiceFormOptions = async () => (await apiGet<ServiceFormOptions>("/services/form-options")) ?? { buildings: [], allBuildings: false };

// ---------- Service requests ----------

export type RequestFilter = { view?: RequestView; serviceId?: string; charged?: "no"; from?: string; to?: string };

export async function getServiceRequests(filter: RequestFilter = {}): Promise<RequestList> {
    return (await apiGet<RequestList>(`/service-requests${apiQuery(filter)}`)) ?? { rows: [], counts: { toApprove: 0, toAssign: 0, today: 0, upcoming: 0, toCharge: 0 }, today: "", truncated: false };
}

// undefined → 404 page
export const getServiceRequest = (id: string) => apiGet<ServiceRequestDetail>(`/service-requests/${id}`);
export const getRequestFormOptions = async () => (await apiGet<RequestFormOptions>("/service-requests/form-options")) ?? { staff: [], vendors: [], services: [], residents: [] };

// ---------- Move-in / move-out forms ----------

export type InspectionFilter = { status?: InspectionStatus; kind?: InspectionKind; unitId?: string };

export async function getInspections(filter: InspectionFilter = {}): Promise<InspectionList> {
    return (await apiGet<InspectionList>(`/inspections${apiQuery(filter)}`)) ?? { rows: [], counts: { openMoveIn: 0, openMoveOut: 0, signed: 0, unsigned: 0 }, truncated: false };
}

export const getInspection = (id: string) => apiGet<Inspection>(`/inspections/${id}`);
export const getInspectionStays = async () => (await apiGet<InspectionStay[]>("/inspections/form-options")) ?? [];

// ---------- Residents ----------

export const getMyServices = async (): Promise<MyServices> => (await apiGet<MyServices>("/my-services")) ?? { resident: false, unitNumber: null, buildingName: null, blockedReason: null, requests: [] };
export const getMyCatalogue = async () => (await apiGet<{ resident: boolean; services: OfferedService[] }>("/my-services/catalogue")) ?? { resident: false, services: [] };
export const getMySlots = (serviceId: string, from?: string) => apiGet<Slots>(`/my-services/catalogue/${serviceId}/slots${apiQuery({ from, days: "7" })}`);
export const getMyForms = async (): Promise<MyForms> => (await apiGet<MyForms>("/my-inspections")) ?? { resident: false, forms: [] };

// ---------- Dashboard (cache() = one call per page request, shared by the widgets) ----------

type List<T> = { total: number; rows: T[] };
export type ServiceDashboard = { toApprove?: List<ServiceRequest>; today?: List<ServiceRequest>; openForms?: List<InspectionRow>; mine?: List<MyServices["requests"][number]> };
export const getServiceDashboard = cache(async () => apiGet<ServiceDashboard>("/service-dashboard"));
