/**
 * File: features/leasing/rent/cheque-status.ts
 * Purpose: The flow of a post-dated cheque (Step 39) — ⚠ COPY of the API's src/leasing/cheques/cheque-status.ts (change
 *          both). Used only to show the buttons the API will accept. Pure (no "@/" imports) so cheque-status.test.mts can run it.
 */

export const CHEQUE_STATUSES = ["RECEIVED", "DEPOSITED", "CLEARED", "BOUNCED", "REPLACED", "RETURNED_TO_TENANT", "CANCELLED"] as const;
export type ChequeStatus = (typeof CHEQUE_STATUSES)[number];

export const CHEQUE_TRANSITIONS: Record<ChequeStatus, readonly ChequeStatus[]> = {
    RECEIVED: ["DEPOSITED", "RETURNED_TO_TENANT", "CANCELLED"],
    DEPOSITED: ["CLEARED", "BOUNCED"],
    CLEARED: ["BOUNCED"],
    BOUNCED: ["REPLACED"],
    REPLACED: [],
    RETURNED_TO_TENANT: [],
    CANCELLED: [],
};

export const canMoveCheque = (from: ChequeStatus, to: ChequeStatus) => CHEQUE_TRANSITIONS[from].includes(to);

// Cheque buttons for this user now: the flow + rent.edit + the API's flags (schedule made, "return it to the tenant")
export function chequeActions(c: { status: ChequeStatus; scheduled: boolean; returnReason?: string }, canEdit: boolean) {
    const move = (to: ChequeStatus) => canEdit && canMoveCheque(c.status, to);
    return {
        deposit: move("DEPOSITED") && c.scheduled && !c.returnReason,
        clear: move("CLEARED"),
        bounce: move("BOUNCED"),
        replace: move("REPLACED"),
        return: move("RETURNED_TO_TENANT"),
        cancel: move("CANCELLED"),
    };
}
