/**
 * File: features/leasing/dashboard/types.ts
 * Purpose: ⚠ The shape of GET /leasing-dashboard (src/leasing/dashboard/leasing-dashboard.service.ts) — a missing section
 *          = the user may not see it. Expiry info comes from the API (THE expiry rule).
 */
import type { CommissionStatus } from "../owner-billing/commission-status";
import type { AgingBucket } from "../rent/types";
import type { ContractKind, Expiry, UnitLeasingState } from "../types";

// The lease a rent row belongs to (Step 39)
type LeaseRef = { contractId: string; contractCode: string; tenantName: string; unitNumber: string; buildingName: string };
export type DashboardCheque = LeaseRef & { id: string; chequeNumber: string; bankName: string; amount: number; chequeDate: string; bouncedOn: string | null };
type ChequeSection = { count: number; total: number; top: DashboardCheque[] };

// Owner invoices: drafts to issue / issued and unpaid (Step 40)
export type OwnerInvoiceSection = { count: number; total: number; top: { id: string; code: string; ownerName: string; buildingName: string; periodStart: string; periodEnd: string; balance: number }[] };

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
    // Step 39 (rent.view)
    overdueRent?: {
        count: number;
        total: number;
        buckets: { bucket: AgingBucket; count: number; total: number }[];
        top: (LeaseRef & { id: string; number: number; dueDate: string; balance: number; daysLate: number })[];
    };
    chequesToDeposit?: ChequeSection;
    bouncedCheques?: ChequeSection;
    depositsToRefund?: { count: number; total: number; top: { id: string; heldAmount: number; code: string; href: string; partyName: string; unitNumber: string }[] };
    // Step 40 (owner-billing.view)
    invoicesToIssue?: OwnerInvoiceSection;
    unpaidOwnerInvoices?: OwnerInvoiceSection;
    commissionsDue?: { count: number; total: number; top: { id: string; code: string; status: CommissionStatus; agentName: string; contractId: string; contractCode: string; amount: number }[] };
};
