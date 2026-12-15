/**
 * File: features/leasing/owner-billing/commission-status.ts
 * Purpose: The flow of an agent's commission (Step 40) — ⚠ COPY of the API's src/leasing/commissions/commission-status.ts
 *          (change both). Used only to show the buttons the API will accept. Pure (no "@/" imports) so status.test.mts can run it.
 */

export const COMMISSION_STATUSES = ["DUE", "APPROVED", "PAID", "CANCELLED"] as const;
export type CommissionStatus = (typeof COMMISSION_STATUSES)[number];

export const COMMISSION_TRANSITIONS: Record<CommissionStatus, readonly CommissionStatus[]> = {
    DUE: ["APPROVED", "CANCELLED"],
    APPROVED: ["PAID", "CANCELLED"],
    PAID: [],
    CANCELLED: [],
};

export const canMoveCommission = (from: CommissionStatus, to: CommissionStatus) => COMMISSION_TRANSITIONS[from].includes(to);

// Commission buttons: the flow + owner-billing permissions; one on an owner invoice can't be cancelled
export function commissionActions(c: { status: CommissionStatus; billed: boolean }, can: { edit: boolean; approve: boolean }) {
    return {
        approve: canMoveCommission(c.status, "APPROVED") && can.approve,
        pay: canMoveCommission(c.status, "PAID") && can.edit,
        cancel: canMoveCommission(c.status, "CANCELLED") && can.approve && !c.billed,
    };
}
