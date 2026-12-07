/**
 * File: features/maintenance/vendors/data.ts
 * Purpose: Reads vendors and the services list (WORK_ORDER categories) from the NestJS API,
 *          with the adapter API row → front-end Vendor.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { CategoryColor } from "../types";
import type { Vendor, VendorService, VendorStatus } from "./types";

// GET /vendors → one row
type ApiVendor = {
    id: string;
    vendorCode: string;
    name: string;
    contactPerson: string | null;
    phone: string;
    email: string | null;
    crNumber: string | null;
    address: string | null;
    notes: string | null;
    status: VendorStatus;
    services: { id: string; name: string; color: string }[];
    partCount: number;
    receiptCount: number;
    workOrderCount: number;
    updatedAt: string;
};

// API row → front-end Vendor (null → undefined)
function toVendor(v: ApiVendor): Vendor {
    return {
        id: v.id,
        vendorCode: v.vendorCode,
        name: v.name,
        contactPerson: v.contactPerson ?? undefined,
        phone: v.phone,
        email: v.email ?? undefined,
        crNumber: v.crNumber ?? undefined,
        address: v.address ?? undefined,
        notes: v.notes ?? undefined,
        status: v.status,
        services: v.services.map((s) => ({ ...s, color: s.color as CategoryColor })),
        partCount: v.partCount,
        receiptCount: v.receiptCount,
        workOrderCount: v.workOrderCount,
        updatedAt: v.updatedAt,
    };
}

// All vendors of the company (the page filters in the browser)
export async function getVendors(): Promise<Vendor[]> {
    const rows = (await apiGet<ApiVendor[]>("/vendors")) ?? [];
    return rows.map(toVendor);
}

// Services offered in the form (the company's work-order categories)
export async function getVendorServices(): Promise<VendorService[]> {
    const o = await apiGet<{ services: { id: string; name: string; color: string }[] }>("/vendors/form-options");
    return (o?.services ?? []).map((s) => ({ ...s, color: s.color as CategoryColor }));
}
