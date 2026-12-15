/**
 * File: features/leasing/data.ts
 * Purpose: Reads the Leasing & Contracts module from the NestJS API (Step 38b) + adapters (the API's null → undefined):
 *          form options, enquiries (+ one with viewings / offers / timeline), offers (+ one), units with leasing data,
 *          parties (+ one with its contracts), contracts (+ one with timeline and documents). The API applies the company, the module, the permissions and the data scope;
 *          ID numbers arrive masked unless the API decides otherwise.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type {
    Contract,
    ContractDetail,
    ContractKind,
    Enquiry,
    EnquiryDetail,
    EnquiryStatus,
    ExpiringFilter,
    LeasableUnit,
    LeasingFormOptions,
    Offer,
    OfferDetail,
    OfferView,
    Party,
    PartyDetail,
    UnitLeasingState,
} from "./types";

// The API sends null for empty optional fields; the UI types use undefined (any depth — rows hold small objects)
export function noNulls<T>(value: unknown): T {
    if (value === null) return undefined as T;
    if (Array.isArray(value)) return value.map((v) => noNulls(v)) as T;
    if (typeof value === "object") return Object.fromEntries(Object.entries(value as object).map(([k, v]) => [k, noNulls(v)])) as T;
    return value as T;
}

// Lists for the leasing forms (buildings, units, parties, officers, current Master Tenants, the settings' defaults)
export async function getLeasingFormOptions(): Promise<LeasingFormOptions | undefined> {
    const row = await apiGet<unknown>("/leasing/form-options");
    return row ? noNulls<LeasingFormOptions>(row) : undefined;
}

// ---------- Enquiries ----------

export async function getEnquiries(filter: { status?: EnquiryStatus[]; buildingId?: string } = {}): Promise<Enquiry[]> {
    const rows = (await apiGet<unknown[]>(`/lease-enquiries${apiQuery({ status: filter.status?.join(","), buildingId: filter.buildingId })}`)) ?? [];
    return noNulls<Enquiry[]>(rows);
}

// undefined → 404 page (missing, another company's or outside the scope)
export async function getEnquiry(id: string): Promise<EnquiryDetail | undefined> {
    const row = await apiGet<unknown>(`/lease-enquiries/${id}`);
    return row ? noNulls<EnquiryDetail>(row) : undefined;
}

// ---------- Offers ----------

export async function getOffers(filter: { view?: OfferView; enquiryId?: string } = {}): Promise<Offer[]> {
    const rows = (await apiGet<unknown[]>(`/lease-offers${apiQuery(filter)}`)) ?? [];
    return noNulls<Offer[]>(rows);
}

export async function getOffer(id: string): Promise<OfferDetail | undefined> {
    const row = await apiGet<unknown>(`/lease-offers/${id}`);
    return row ? noNulls<OfferDetail>(row) : undefined;
}

// ---------- Units ----------

export async function getLeasableUnits(filter: { buildingId?: string; state?: UnitLeasingState } = {}): Promise<LeasableUnit[]> {
    const rows = (await apiGet<unknown[]>(`/leasing/units${apiQuery(filter)}`)) ?? [];
    return noNulls<LeasableUnit[]>(rows);
}

// ---------- Parties ----------

export async function getParties(filter: { role?: "owner" | "tenant" | "agent" } = {}): Promise<Party[]> {
    const rows = (await apiGet<unknown[]>(`/lease-parties${apiQuery(filter)}`)) ?? [];
    return noNulls<Party[]>(rows);
}

export async function getParty(id: string): Promise<PartyDetail | undefined> {
    const row = await apiGet<unknown>(`/lease-parties/${id}`);
    return row ? noNulls<PartyDetail>(row) : undefined;
}

// ---------- Contracts (Step 38b-2) ----------

export async function getContracts(filter: { kind?: ContractKind; expiring?: ExpiringFilter; buildingId?: string; partyId?: string } = {}): Promise<Contract[]> {
    const rows = (await apiGet<unknown[]>(`/contracts${apiQuery(filter)}`)) ?? [];
    return noNulls<Contract[]>(rows);
}

// One contract + timeline (+ documents only with contract-documents.view — undefined otherwise)
export async function getContract(id: string): Promise<ContractDetail | undefined> {
    const row = await apiGet<unknown>(`/contracts/${id}`);
    return row ? noNulls<ContractDetail>(row) : undefined;
}
