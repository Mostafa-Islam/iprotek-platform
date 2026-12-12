/**
 * File: features/users/lease.ts
 * Purpose: What a lease contract's dates mean for the resident's lease (pure, tested in lease.test.mts) — used by the
 *          document form to offer "Update the resident's lease dates" (Step 34). Never decides alone: the form asks,
 *          the API applies it only with applyLease.
 *          - "none"    = nothing to offer (not a tenant, not a lease contract, a date missing or not in order)
 *          - "fill"    = the resident has no lease dates yet → the box is offered ticked
 *          - "differs" = the resident has other lease dates → the box is offered unticked (they decide)
 *          - "same"    = the dates already match → nothing to do
 *          Dates are "YYYY-MM-DD" (they compare correctly as strings).
 */

export type LeaseSuggestion = "none" | "fill" | "differs" | "same";

type LeaseInput = {
    isTenant: boolean;
    kind: string; // document kind
    issueDate?: string | null; // contract start
    expiryDate?: string | null; // contract end
    leaseStart?: string | null; // the resident's current lease
    leaseEnd?: string | null;
};

export function leaseSuggestion(d: LeaseInput): LeaseSuggestion {
    if (!d.isTenant || d.kind !== "LEASE_CONTRACT" || !d.issueDate || !d.expiryDate || d.expiryDate <= d.issueDate) return "none";
    if (!d.leaseStart && !d.leaseEnd) return "fill";
    return d.leaseStart === d.issueDate && d.leaseEnd === d.expiryDate ? "same" : "differs";
}
