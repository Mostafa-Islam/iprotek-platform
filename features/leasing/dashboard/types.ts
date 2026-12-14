/**
 * File: features/leasing/dashboard/types.ts
 * Purpose: ⚠ The shape of GET /leasing-dashboard (src/leasing/dashboard/leasing-dashboard.service.ts) — a missing section
 *          = the user may not see it. Expiry info comes from the API (THE expiry rule).
 */
import type { ContractKind, Expiry, UnitLeasingState } from "../types";

export type LeasingDashboard = {
    offersToApprove?: {
        count: number;
        top: { id: string; code: string; unitNumber: string; buildingName: string; prospectName: string; monthlyRent: number; askingRent: number | null; freeMonths: number; submittedAt: string | null }[];
    };
    expiring?: {
        counts: { d30: number; d60: number; d90: number; ended: number };
        top: { id: string; code: string; kind: ContractKind; place: string; buildingName: string; partyName: string; endDate: string; monthlyRent: number | null; expiry: Expiry }[];
    };
    units?: Record<UnitLeasingState, number>;
};
